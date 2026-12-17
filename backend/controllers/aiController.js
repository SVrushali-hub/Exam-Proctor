const { GoogleGenerativeAI } = require("@google/generative-ai");
const Class = require("../models/Class");

exports.generatePaper = async (req, res) => {
  try {
    if (req.user.role !== "teacher") {
      return res.status(403).json({
        message: "Only teachers can generate examinations"
      });
    }

    const {
      subject,
      topic,
      difficulty,
      count,
      type,
      classCode,
      marks
    } = req.body;

    if (
      typeof subject !== "string" ||
      !subject.trim() ||
      typeof topic !== "string" ||
      !topic.trim() ||
      typeof classCode !== "string" ||
      !classCode.trim()
    ) {
      return res.status(400).json({
        message: "Subject, topic and classroom are required"
      });
    }

    if (!["quiz", "descriptive"].includes(type)) {
      return res.status(400).json({
        message: "Invalid examination type"
      });
    }

    if (!["easy", "medium", "hard"].includes(difficulty)) {
      return res.status(400).json({
        message: "Invalid difficulty"
      });
    }

    const questionCount = Number(count);

    if (
      !Number.isInteger(questionCount) ||
      questionCount < 1 ||
      questionCount > 30
    ) {
      return res.status(400).json({
        message: "Number of questions must be between 1 and 30"
      });
    }

    if (
      !Array.isArray(marks) ||
      marks.length !== questionCount ||
      marks.some(
        (mark) =>
          typeof mark !== "number" ||
          !Number.isFinite(mark) ||
          mark <= 0 ||
          mark > 100
      )
    ) {
      return res.status(400).json({
        message: "Assign valid marks to every question"
      });
    }

    // Verify classroom ownership
    const classroom = await Class.findOne({
      code: classCode,
      teacher: req.user.id
    });

    if (!classroom) {
      return res.status(403).json({
        message: "You are not authorized to generate this exam"
      });
    }

    if (!process.env.GEMINI_API_KEY) {
      return res.status(503).json({
        message: "AI service is not configured"
      });
    }

    const genAI = new GoogleGenerativeAI(
      process.env.GEMINI_API_KEY
    );

    const model = genAI.getGenerativeModel({
      model: "gemini-3.5-flash-lite",
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 8192,
        responseMimeType: "application/json"
      }
    });

    const marksDistribution = marks
      .map(
        (mark, index) =>
          `Question ${index + 1}: ${mark} marks`
      )
      .join("\n");

    const format =
      type === "quiz"
        ? `[
          {
            "question": "Question text",
            "options": ["A", "B", "C", "D"],
            "correctAnswer": 0
          }
        ]`
        : `[
          {
            "question": "Question text"
          }
        ]`;

    const prompt = `
Generate an academic examination question paper.

Subject: ${subject}
Topic: ${topic}
Difficulty: ${difficulty}
Examination type: ${type}
Number of questions: ${questionCount}

MARKS DISTRIBUTION:
${marksDistribution}

RULES:
1. Generate exactly ${questionCount} questions.
2. Follow the assigned marks distribution in order.
3. Match question depth and expected answer length
   to the marks assigned.
4. Low-mark descriptive questions should require
   short answers.
5. High-mark descriptive questions should require
   detailed explanations, analysis or applications.
6. Avoid duplicate questions.
7. Stay relevant to the subject and topic.
8. For quiz questions, provide exactly four options
   and one correct answer.
9. correctAnswer must be a zero-based integer
   between 0 and 3.
10. Return only a valid JSON array.
11. Do not include explanations or model answers.

JSON FORMAT:
${format}
`;

    const result = await model.generateContent({
      contents: [
        {
          role: "user",
          parts: [{ text: prompt }]
        }
      ]
    });

    const generated = JSON.parse(
      result.response.text()
    );

    if (
      !Array.isArray(generated) ||
      generated.length !== questionCount
    ) {
      return res.status(502).json({
        message: "AI returned an incorrect number of questions. Please regenerate."
      });
    }

    // Validate AI output and enforce teacher-assigned marks
    const questions = generated.map((q, index) => {
      if (
        !q ||
        typeof q.question !== "string" ||
        !q.question.trim()
      ) {
        throw new Error("Invalid AI question");
      }

      if (type === "quiz") {
        if (
          !Array.isArray(q.options) ||
          q.options.length !== 4 ||
          q.options.some(
            (option) =>
              typeof option !== "string" ||
              !option.trim()
          ) ||
          new Set(
            q.options.map((option) =>
              option.trim().toLowerCase()
            )
          ).size !== 4 ||
          !Number.isInteger(q.correctAnswer) ||
          q.correctAnswer < 0 ||
          q.correctAnswer > 3
        ) {
          throw new Error("Invalid AI quiz options");
        }

        return {
          question: q.question.trim(),
          options: q.options.map((option) => option.trim()),
          correctAnswer: q.correctAnswer,
          marks: marks[index]
        };
      }

      return {
        question: q.question.trim(),
        options: [],
        correctAnswer: null,
        marks: marks[index]
      };
    });

    // Return draft only — do not save to MongoDB
    return res.json({
      message: "Questions generated successfully",
      questions,
      totalMarks: marks.reduce(
        (sum, mark) => sum + mark,
        0
      )
    });

  } catch (error) {
    console.error(
      "AI GENERATION ERROR:",
      error.status || error.name
    );

    if (error.status === 429) {
      return res.status(429).json({
        message: "AI usage limit reached. Please try again later."
      });
    }

    return res.status(502).json({
      message: "Unable to generate questions. Please try again."
    });
  }
};