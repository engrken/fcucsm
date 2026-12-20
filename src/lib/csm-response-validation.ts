import type {
  CsmChannel,
  CsmContextQuestion,
  CsmInstrument,
  CsmProfile,
  CsmSqdId,
} from "./csm-model.ts";

export type CsmSubmissionRating = 1 | 2 | 3 | 4 | 5 | "NA";

export interface CsmTrustedSubmissionContext {
  /** Resolved by the server from the redeemed invitation, never from the body. */
  organizationId: string;
  serviceId: string;
  questionnaireVersionId: string;
  profile: CsmProfile;
  channel: CsmChannel;
  instrument: CsmInstrument;
  /** Organization-approved broad categories. An empty list disables this field. */
  allowedClientTypes: readonly string[];
  /** Current calendar date in the organization's configured timezone. */
  today: string;
}

export interface CsmValidatedResponseSubmission {
  organizationId: string;
  serviceId: string;
  questionnaireVersionId: string;
  profile: CsmProfile;
  channel: CsmChannel;
  transactionDate: string;
  clientType: string | null;
  contextAnswers: Record<string, string>;
  answers: Record<CsmSqdId, CsmSubmissionRating>;
  comment: string | null;
}

export interface CsmSubmissionError {
  field: string;
  code:
    | "invalid_object"
    | "unexpected_field"
    | "required"
    | "invalid_value"
    | "invalid_date"
    | "future_transaction"
    | "multiple_marks"
    | "unexpected_answer"
    | "skip_logic_mismatch"
    | "too_long"
    | "invalid_trusted_context";
}

export type CsmSubmissionValidation =
  | { ok: true; value: CsmValidatedResponseSubmission }
  | { ok: false; errors: CsmSubmissionError[] };

const REQUIRED_SQD_IDS: readonly CsmSqdId[] = [
  "sqd0",
  "sqd1",
  "sqd2",
  "sqd3",
  "sqd4",
  "sqd5",
  "sqd6",
  "sqd7",
  "sqd8",
];

const BODY_FIELDS = new Set([
  "transactionDate",
  "clientType",
  "contextAnswers",
  "answers",
  "comment",
]);

const INVALID_SELECTION = Symbol("invalid-selection");

function isRecord(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== "object" || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function isDateOnly(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const timestamp = Date.parse(value + "T00:00:00.000Z");
  return Number.isFinite(timestamp) && new Date(timestamp).toISOString().slice(0, 10) === value;
}

function addError(errors: CsmSubmissionError[], field: string, code: CsmSubmissionError["code"]): void {
  errors.push({ field, code });
}

function hasUnexpectedKeys(record: Record<string, unknown>, allowed: ReadonlySet<string>): boolean {
  return Object.keys(record).some((key) => !allowed.has(key));
}

/**
 * Accepts a scalar or a one-element array from form encoders. More than one
 * submitted mark is always rejected; it is never silently reduced to one.
 */
function readSingleSelection(
  value: unknown,
  field: string,
  errors: CsmSubmissionError[],
): unknown | typeof INVALID_SELECTION {
  if (Array.isArray(value)) {
    if (value.length > 1) {
      addError(errors, field, "multiple_marks");
      return INVALID_SELECTION;
    }
    if (value.length === 0) {
      addError(errors, field, "required");
      return INVALID_SELECTION;
    }
    value = value[0];
  }

  if (value === undefined || value === null || value === "") {
    addError(errors, field, "required");
    return INVALID_SELECTION;
  }

  return value;
}

function isValidTrustedContext(context: CsmTrustedSubmissionContext): boolean {
  if (
    !context ||
    typeof context.organizationId !== "string" ||
    context.organizationId.trim().length === 0 ||
    typeof context.serviceId !== "string" ||
    context.serviceId.trim().length === 0 ||
    typeof context.questionnaireVersionId !== "string" ||
    context.questionnaireVersionId.trim().length === 0 ||
    (context.profile !== "arta_harmonized" && context.profile !== "institutional_education") ||
    (context.channel !== "on_site" && context.channel !== "online") ||
    !isDateOnly(context.today) ||
    !context.instrument ||
    context.instrument.profile !== context.profile ||
    !Array.isArray(context.instrument.questions) ||
    !Array.isArray(context.instrument.contextQuestions) ||
    !Array.isArray(context.allowedClientTypes)
  ) {
    return false;
  }

  const questionIds = context.instrument.questions.map((question) => question.id);
  if (
    questionIds.length !== REQUIRED_SQD_IDS.length ||
    new Set(questionIds).size !== REQUIRED_SQD_IDS.length ||
    REQUIRED_SQD_IDS.some((id) => !questionIds.includes(id))
  ) {
    return false;
  }

  const contextQuestions = context.instrument.contextQuestions as readonly CsmContextQuestion[];
  const contextIds = contextQuestions.map((question) => question.id);
  if (new Set(contextIds).size !== contextIds.length) return false;

  for (const question of contextQuestions) {
    if (
      !question ||
      typeof question.id !== "string" ||
      !Array.isArray(question.choices) ||
      question.choices.length === 0 ||
      question.choices.some((choice) => !choice || typeof choice.value !== "string")
    ) {
      return false;
    }
    const values = question.choices.map((choice) => choice.value);
    if (new Set(values).size !== values.length) return false;
  }

  return context.allowedClientTypes.every((value) => typeof value === "string" && value.trim().length > 0) &&
    new Set(context.allowedClientTypes).size === context.allowedClientTypes.length;
}

/**
 * Strictly validates the public respondent payload against context already
 * resolved by a trusted server-side invitation.
 *
 * The request body deliberately excludes tenant, service, profile, channel,
 * and questionnaire-version identifiers. Those values are copied only from
 * trusted context. This function performs no persistence and does not redeem
 * invitations; production must combine redemption and response insertion in
 * one atomic database transaction.
 */
export function validateCsmResponseSubmission(
  input: unknown,
  trusted: CsmTrustedSubmissionContext,
): CsmSubmissionValidation {
  if (!isValidTrustedContext(trusted)) {
    return { ok: false, errors: [{ field: "context", code: "invalid_trusted_context" }] };
  }

  if (!isRecord(input)) {
    return { ok: false, errors: [{ field: "input", code: "invalid_object" }] };
  }

  const errors: CsmSubmissionError[] = [];
  if (hasUnexpectedKeys(input, BODY_FIELDS)) addError(errors, "input", "unexpected_field");

  let transactionDate = "";
  if (!isDateOnly(input.transactionDate)) {
    addError(errors, "transactionDate", input.transactionDate ? "invalid_date" : "required");
  } else if (input.transactionDate > trusted.today) {
    addError(errors, "transactionDate", "future_transaction");
  } else {
    transactionDate = input.transactionDate;
  }

  let clientType: string | null = null;
  if (input.clientType !== undefined && input.clientType !== null && input.clientType !== "") {
    if (typeof input.clientType !== "string" || !trusted.allowedClientTypes.includes(input.clientType.trim())) {
      addError(errors, "clientType", "invalid_value");
    } else {
      clientType = input.clientType.trim();
    }
  }

  const contextAnswers: Record<string, string> = {};
  if (!isRecord(input.contextAnswers)) {
    addError(errors, "contextAnswers", "required");
  } else {
    const allowedContextIds = new Set(trusted.instrument.contextQuestions.map((question) => question.id));
    if (hasUnexpectedKeys(input.contextAnswers, allowedContextIds)) {
      addError(errors, "contextAnswers", "unexpected_answer");
    }

    for (const question of trusted.instrument.contextQuestions) {
      const field = "contextAnswers." + question.id;
      const selected = readSingleSelection(input.contextAnswers[question.id], field, errors);
      if (selected === INVALID_SELECTION) continue;
      if (
        typeof selected !== "string" ||
        !question.choices.some((choice) => choice.value === selected)
      ) {
        addError(errors, field, "invalid_value");
        continue;
      }
      contextAnswers[question.id] = selected;
    }
  }

  // Preserve the instrument's explicit skip logic. If a respondent indicates
  // no awareness, the dependent items must be submitted as their fixed N/A.
  const forcedContextAnswers =
    trusted.profile === "arta_harmonized" && contextAnswers.cc1 === "4"
      ? { cc2: "5", cc3: "4" }
      : trusted.profile === "institutional_education" && contextAnswers.si1 === "not-aware"
        ? { si2: "na", si3: "na" }
        : {};

  for (const [id, expected] of Object.entries(forcedContextAnswers)) {
    if (contextAnswers[id] !== undefined && contextAnswers[id] !== expected) {
      addError(errors, "contextAnswers." + id, "skip_logic_mismatch");
    }
  }

  const answers: Partial<Record<CsmSqdId, CsmSubmissionRating>> = {};
  if (!isRecord(input.answers)) {
    addError(errors, "answers", "required");
  } else {
    const allowedAnswerIds = new Set(REQUIRED_SQD_IDS);
    if (hasUnexpectedKeys(input.answers, allowedAnswerIds)) {
      addError(errors, "answers", "unexpected_answer");
    }

    for (const id of REQUIRED_SQD_IDS) {
      const field = "answers." + id;
      const selected = readSingleSelection(input.answers[id], field, errors);
      if (selected === INVALID_SELECTION) continue;
      if (
        selected !== 1 &&
        selected !== 2 &&
        selected !== 3 &&
        selected !== 4 &&
        selected !== 5 &&
        selected !== "NA"
      ) {
        addError(errors, field, "invalid_value");
        continue;
      }
      answers[id] = selected;
    }
  }

  let comment: string | null = null;
  if (input.comment !== undefined && input.comment !== null && input.comment !== "") {
    if (typeof input.comment !== "string") {
      addError(errors, "comment", "invalid_value");
    } else if (input.comment.length > 500) {
      addError(errors, "comment", "too_long");
    } else {
      const trimmed = input.comment.trim();
      comment = trimmed.length > 0 ? trimmed : null;
    }
  }

  if (errors.length > 0) return { ok: false, errors };

  return {
    ok: true,
    value: {
      organizationId: trusted.organizationId,
      serviceId: trusted.serviceId,
      questionnaireVersionId: trusted.questionnaireVersionId,
      profile: trusted.profile,
      channel: trusted.channel,
      transactionDate,
      clientType,
      contextAnswers,
      answers: answers as Record<CsmSqdId, CsmSubmissionRating>,
      comment,
    },
  };
}
