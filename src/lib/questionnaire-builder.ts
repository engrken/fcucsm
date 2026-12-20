export type QuestionnaireQuestionType = "rating" | "single_choice" | "text";

export interface QuestionnaireQuestion {
  id: number;
  prompt: string;
  type: QuestionnaireQuestionType;
  required: boolean;
}

export interface QuestionnaireVersion {
  version: string;
  questions: QuestionnaireQuestion[];
}

const supportedQuestionTypes: readonly QuestionnaireQuestionType[] = [
  "rating",
  "single_choice",
  "text",
];

export function validateQuestionnaire(questions: readonly QuestionnaireQuestion[]): string[] {
  const errors: string[] = [];
  if (!Array.isArray(questions)) return ["Question list is invalid."];
  if (questions.length === 0) errors.push("Add at least one question before requesting review.");
  if (questions.length > 30) errors.push("A questionnaire may contain no more than 30 questions.");
  const seenIds = new Set<number>();
  const seenPrompts = new Set<string>();

  questions.forEach((question, index) => {
    const position = "Question " + (index + 1);
    if (!question || typeof question !== "object") {
      errors.push(position + " is invalid.");
      return;
    }
    if (!Number.isSafeInteger(question.id) || question.id <= 0 || seenIds.has(question.id)) {
      errors.push(position + " must have a unique positive identifier.");
    } else {
      seenIds.add(question.id);
    }
    if (typeof question.prompt !== "string") {
      errors.push(position + " must have text wording.");
    } else {
      const prompt = question.prompt.trim();
      if (prompt.length < 3) errors.push(position + " must contain at least 3 characters.");
      if (prompt.length > 240) errors.push(position + " must not exceed 240 characters.");
      const normalizedPrompt = prompt.toLowerCase().replace(/\s+/g, " ");
      if (normalizedPrompt && seenPrompts.has(normalizedPrompt)) {
        errors.push(position + " duplicates another question.");
      } else if (normalizedPrompt) {
        seenPrompts.add(normalizedPrompt);
      }
    }
    if (!supportedQuestionTypes.includes(question.type)) {
      errors.push(position + " has an unsupported answer type.");
    }
    if (typeof question.required !== "boolean") {
      errors.push(position + " must specify whether a response is required.");
    }
  });
  return errors;
}

export function nextQuestionnaireVersion(latestPublishedVersion: string | null): string {
  if (latestPublishedVersion === null) return "1.0";
  const match = /^(\d+)\.(\d+)$/.exec(latestPublishedVersion);
  if (!match) throw new Error("Latest published questionnaire version is invalid.");
  const major = Number(match[1]);
  const minor = Number(match[2]);
  if (
    String(major) !== match[1] ||
    String(minor) !== match[2] ||
    !Number.isSafeInteger(major) ||
    !Number.isSafeInteger(minor) ||
    major < 1 ||
    minor < 0 ||
    minor >= Number.MAX_SAFE_INTEGER
  ) {
    throw new Error("Latest published questionnaire version is outside the supported range.");
  }
  return String(major) + "." + String(minor + 1);
}

export function moveQuestion<T extends { id: number }>(
  questions: readonly T[],
  questionId: number,
  direction: -1 | 1,
): T[] {
  const currentIndex = questions.findIndex((question) => question.id === questionId);
  const nextIndex = currentIndex + direction;
  if (currentIndex < 0 || nextIndex < 0 || nextIndex >= questions.length) return [...questions];
  const reordered = [...questions];
  [reordered[currentIndex], reordered[nextIndex]] = [reordered[nextIndex], reordered[currentIndex]];
  return reordered;
}
