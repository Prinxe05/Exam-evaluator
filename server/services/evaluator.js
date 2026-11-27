const Groq = require('groq-sdk');

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

// Model name comes from .env (GROQ_MODEL), with a free-tier friendly default
const MODEL = process.env.GROQ_MODEL || 'openai/gpt-oss-20b';

function getGrade(percentage) {
  if (percentage >= 90) return 'A';
  if (percentage >= 75) return 'B';
  if (percentage >= 60) return 'C';
  if (percentage >= 45) return 'D';
  return 'F';
}

/**
 * Evaluate a single MCQ answer (no AI needed, rule-based).
 */
function evaluateMCQ(question, studentAnswer) {
  const correctIndex = question.correctOption;
  const correctText = question.options[correctIndex];
  const isCorrect =
    studentAnswer.trim().toLowerCase() === correctText.trim().toLowerCase() ||
    studentAnswer.trim() === String(correctIndex);

  const score = isCorrect ? question.maxScore : 0;
  const percentage = (score / question.maxScore) * 100;

  return {
    score,
    maxScore: question.maxScore,
    grade: getGrade(percentage),
    isCorrect,
    feedback: isCorrect
      ? `Correct! The answer is "${correctText}".`
      : `Incorrect. The correct answer is "${correctText}".`,
    strengths: isCorrect ? ['Correctly identified the right option'] : [],
    improvements: isCorrect ? [] : [`Review the concept related to: "${question.questionText}"`],
  };
}

/**
 * Use Groq AI to evaluate short/essay/code answers.
 */
async function evaluateWithAI(question, studentAnswer) {
  const typeLabel = {
    short_text: 'short answer',
    long_essay: 'long essay',
    code: `${question.language || 'code'} programming answer`,
  }[question.type] || 'answer';

  const prompt = `Evaluate this student ${typeLabel}.

Question: ${question.questionText}
${question.modelAnswer ? `Model/Expected Answer: ${question.modelAnswer}` : ''}
Max Score: ${question.maxScore}
Student's Answer:
${studentAnswer}

Return ONLY a valid JSON object with exactly these fields (no markdown, no extra text):
{
  "score": <number 0-${question.maxScore}>,
  "feedback": "<2-3 sentence overall feedback>",
  "strengths": ["<strength 1>", "<strength 2>"],
  "improvements": ["<area to improve 1>", "<area to improve 2>"]
}

Scoring guidance:
- For code: check correctness, efficiency, readability, edge cases
- For essay: check content accuracy, structure, depth, clarity
- For short text: check factual accuracy and completeness
- Be fair but rigorous. Score 0 for completely wrong, full marks only for excellent answers.`;

  const response = await groq.chat.completions.create({
    model: MODEL,
    messages: [
      {
        role: 'system',
        content:
          'You are an expert academic evaluator. Always respond with valid JSON only — no markdown, no extra text.',
      },
      { role: 'user', content: prompt },
    ],
    temperature: 0.3,
    max_tokens: 2000, // higher limit: GPT OSS models spend tokens on reasoning first
  });

  // Pull the JSON object out of the reply, even if the model adds extra text or markdown
  const text = (response.choices[0].message.content || '').trim();
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) {
    throw new Error('AI returned no JSON: ' + text.slice(0, 100));
  }
  const parsed = JSON.parse(match[0]);

  const score = Math.min(Math.max(Number(parsed.score) || 0, 0), question.maxScore);
  const percentage = (score / question.maxScore) * 100;

  return {
    score,
    maxScore: question.maxScore,
    grade: getGrade(percentage),
    feedback: parsed.feedback || '',
    strengths: Array.isArray(parsed.strengths) ? parsed.strengths : [],
    improvements: Array.isArray(parsed.improvements) ? parsed.improvements : [],
    isCorrect: score === question.maxScore,
  };
}

/**
 * Generate an overall summary after all answers are evaluated.
 */
async function generateOverallFeedback(examTitle, answers, percentage) {
  const summary = answers
    .map((a, i) => `Q${i + 1} (${a.type}): Score ${a.score}/${a.maxScore} — ${a.feedback}`)
    .join('\n');

  const response = await groq.chat.completions.create({
    model: MODEL,
    messages: [
      {
        role: 'user',
        content: `A student completed the exam "${examTitle}" and scored ${percentage.toFixed(1)}%.

Per-question summary:
${summary}

Write a 2-3 sentence motivating and constructive overall performance summary.
Be encouraging but honest. Do not use bullet points — plain text only.`,
      },
    ],
    temperature: 0.5,
    max_tokens: 1000, // higher limit: GPT OSS models spend tokens on reasoning first
  });

  return (response.choices[0].message.content || '').trim();
}

/**
 * Main evaluation function — called from the submission route.
 */
async function evaluateSubmission(exam, rawAnswers) {
  const evaluatedAnswers = [];

  for (const raw of rawAnswers) {
    const question = exam.questions.id(raw.questionId);
    if (!question) continue;

    let result;
    if (question.type === 'mcq') {
      result = evaluateMCQ(question, raw.studentAnswer);
    } else {
      result = await evaluateWithAI(question, raw.studentAnswer);
    }

    evaluatedAnswers.push({
      questionId: question._id,
      questionText: question.questionText,
      type: question.type,
      studentAnswer: raw.studentAnswer,
      ...result,
    });
  }

  const totalScore = evaluatedAnswers.reduce((s, a) => s + a.score, 0);
  const maxTotalScore = evaluatedAnswers.reduce((s, a) => s + a.maxScore, 0);
  const percentage = maxTotalScore > 0 ? (totalScore / maxTotalScore) * 100 : 0;
  const overallGrade = getGrade(percentage);
  const overallFeedback = await generateOverallFeedback(exam.title, evaluatedAnswers, percentage);

  return {
    answers: evaluatedAnswers,
    totalScore,
    maxTotalScore,
    percentage,
    overallGrade,
    overallFeedback,
    status: 'evaluated',
  };
}

module.exports = { evaluateSubmission };