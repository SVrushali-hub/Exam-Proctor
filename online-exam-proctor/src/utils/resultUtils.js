export function getResultStatus(attempt) {
  // Disqualification has highest priority
  if (attempt.cheatingFlag) {
    return "Disqualified";
  }

  // Use saved backend result status
  if (attempt.resultStatus === "pass") {
    return "Pass";
  }

  if (attempt.resultStatus === "fail") {
    return "Fail";
  }

  // Support older automatically graded quizzes
  if (attempt.examId?.type === "quiz") {
    const score = Number(attempt.totalScore ?? 0);

    const totalMarks =
      attempt.examId.questions?.reduce(
        (sum, q) => sum + Number(q.marks || 0),
        0
      ) || 0;

    if (totalMarks > 0) {
      const percentage = (score / totalMarks) * 100;

      return percentage >= 40 ? "Pass" : "Fail";
    }
  }

  // Ungraded descriptive exams
  return "Pending";
}
export function getStatusClass(status) {
  return `status-${status.toLowerCase()}`;
}

export function getAnswerText(question, answer, examType) {
  if (
    answer === undefined ||
    answer === null ||
    answer === ""
  ) {
    return "No answer";
  }

  if (examType === "quiz") {
    return question.options?.[answer] ?? answer;
  }

  return answer;
}

export function hasSavedGrades(attempt) {
  return (
    ["pass", "fail"].includes(attempt.resultStatus) ||
    Object.keys(attempt.marksGiven || {}).length > 0
  );
}