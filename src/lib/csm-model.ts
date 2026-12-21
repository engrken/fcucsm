export type CsmProfile = "arta_harmonized" | "institutional_education";
export type CsmChannel = "on_site" | "online";
export type CsmSqdId = "sqd0" | "sqd1" | "sqd2" | "sqd3" | "sqd4" | "sqd5" | "sqd6" | "sqd7" | "sqd8";
export type CsmAnswer = 1 | 2 | 3 | 4 | 5 | "NA" | null;
export type CsmImportedAnswer = unknown;

export interface CsmQuestion {
  id: CsmSqdId;
  code: string;
  dimension: string;
  statement: string;
  naNote?: string;
}
export interface CsmContextChoice { value: string; label: string }
export interface CsmContextQuestion {
  id: "cc1" | "cc2" | "cc3" | "si1" | "si2" | "si3";
  code: string;
  prompt: string;
  choices: readonly CsmContextChoice[];
  dependsOn?: "cc1" | "si1";
}
export interface CsmInstrument {
  profile: CsmProfile;
  label: string;
  notice: string;
  contextTitle: string;
  contextDescription: string;
  contextQuestions: readonly CsmContextQuestion[];
  questions: readonly CsmQuestion[];
}
export type CsmResponse = Partial<Record<CsmSqdId, CsmImportedAnswer>>;
export interface CsmQuestionScore {
  id: CsmSqdId;
  valid: number;
  positive: number;
  notApplicable: number;
  invalid: number;
  unanswered: number;
  percentage: number | null;
  interpretation: string | null;
}
export interface CsmScoreSummary {
  responseCount: number;
  sqd0: CsmQuestionScore;
  dimensions: Record<Exclude<CsmSqdId, "sqd0">, CsmQuestionScore>;
  overallPercentage: number | null;
  overallInterpretation: string | null;
  overallPositive: number;
  overallValid: number;
  overallNotApplicable: number;
  overallInvalid: number;
  overallUnanswered: number;
}
export interface CsmQuestionnaireVersion {
  version: string;
  serviceRef?: string;
  profile: CsmProfile;
  channel: CsmChannel;
  wording: Record<CsmSqdId, string>;
}

export const CSM_SCALE = [
  { value: 1, label: "Strongly Disagree" },
  { value: 2, label: "Disagree" },
  { value: 3, label: "Neither Agree nor Disagree" },
  { value: 4, label: "Agree" },
  { value: 5, label: "Strongly Agree" },
  { value: "NA", label: "N/A — Not Applicable" },
] as const;

const artaOnSite: readonly CsmQuestion[] = [
  { id: "sqd0", code: "SQD0", dimension: "Overall satisfaction", statement: "I am satisfied with the service that I availed." },
  { id: "sqd1", code: "SQD1", dimension: "Responsiveness", statement: "I spent a reasonable amount of time for my transaction." },
  { id: "sqd2", code: "SQD2", dimension: "Reliability", statement: "The office followed the transaction’s requirements and steps based on the information provided." },
  { id: "sqd3", code: "SQD3", dimension: "Access and facilities", statement: "The steps (including payment) I needed to do for my transaction were easy and simple." },
  { id: "sqd4", code: "SQD4", dimension: "Communication", statement: "I easily found information about my transaction from the office or its website." },
  { id: "sqd5", code: "SQD5", dimension: "Costs", statement: "I paid a reasonable amount of fees for my transaction.", naNote: "If the service was free, mark N/A." },
  { id: "sqd6", code: "SQD6", dimension: "Integrity", statement: "I feel the office was fair to everyone, or “walang palakasan”, during my transaction." },
  { id: "sqd7", code: "SQD7", dimension: "Assurance", statement: "I was treated courteously by the staff, and (if asked for help) the staff was helpful." },
  { id: "sqd8", code: "SQD8", dimension: "Outcome", statement: "I got what I needed from the government office, or (if denied) denial of request was sufficiently explained to me." },
];

const artaOnline: readonly CsmQuestion[] = artaOnSite.map((question) => {
  if (question.id === "sqd4") return { ...question, statement: "I easily found information about my transaction from the office’s website." };
  if (question.id === "sqd6") return { ...question, statement: "I am confident my online transaction was secure." };
  if (question.id === "sqd7") return { ...question, statement: "The office's online support was available, and (if asked questions) online support was quick to respond." };
  return question;
});

const educationOnSite: readonly CsmQuestion[] = [
  { id: "sqd0", code: "SQD0", dimension: "Overall satisfaction", statement: "I am satisfied with the service that I availed." },
  { id: "sqd1", code: "SQD1", dimension: "Responsiveness", statement: "I spent a reasonable amount of time for my transaction with the office or unit." },
  { id: "sqd2", code: "SQD2", dimension: "Reliability", statement: "The office or unit followed the service requirements and steps based on the information provided." },
  { id: "sqd3", code: "SQD3", dimension: "Access and facilities", statement: "The steps I needed to complete the service were easy and simple." },
  { id: "sqd4", code: "SQD4", dimension: "Communication", statement: "I easily found information about the service from the office or its official channels." },
  { id: "sqd5", code: "SQD5", dimension: "Costs", statement: "I paid reasonable fees or charges for the service.", naNote: "If the service was free, select N/A." },
  { id: "sqd6", code: "SQD6", dimension: "Integrity", statement: "The office or unit handled my transaction fairly and consistently." },
  { id: "sqd7", code: "SQD7", dimension: "Assurance", statement: "Staff treated me courteously and were helpful when I asked for assistance." },
  { id: "sqd8", code: "SQD8", dimension: "Outcome", statement: "I received the service outcome I needed, or the reason for a denial or non-availability was adequately explained." },
];
const educationOnline: readonly CsmQuestion[] = educationOnSite.map((question) => {
  if (question.id === "sqd4") return { ...question, statement: "I easily found information about the service from the institution’s official website or digital channels." };
  if (question.id === "sqd6") return { ...question, statement: "I felt confident that the online service or transaction was secure." };
  if (question.id === "sqd7") return { ...question, statement: "The office or unit provided accessible online support and responded promptly to my questions." };
  return question;
});

const artaContext: readonly CsmContextQuestion[] = [
  { id: "cc1", code: "CC1", prompt: "Which of the following best describes your awareness of the Citizen’s Charter (CC)?", choices: [
    { value: "1", label: "I know what a CC is and I saw this office’s CC." },
    { value: "2", label: "I know what a CC is but I did NOT see this office’s CC." },
    { value: "3", label: "I learned of the CC only when I saw this office’s CC." },
    { value: "4", label: "I do not know what a CC is and I did not see one in this office." },
  ] },
  { id: "cc2", code: "CC2", prompt: "If aware of the CC (CC1 answers 1–3), how visible was the CC of this office?", dependsOn: "cc1", choices: [
    { value: "1", label: "Easy to see" }, { value: "2", label: "Somewhat easy to see" }, { value: "3", label: "Difficult to see" }, { value: "4", label: "Not visible at all" }, { value: "5", label: "N/A" },
  ] },
  { id: "cc3", code: "CC3", prompt: "If aware of the CC (CC1 answers 1–3), how much did it help you in your transaction?", dependsOn: "cc1", choices: [
    { value: "1", label: "Helped very much" }, { value: "2", label: "Somewhat helped" }, { value: "3", label: "Did not help" }, { value: "4", label: "N/A" },
  ] },
];
const educationContext: readonly CsmContextQuestion[] = [
  { id: "si1", code: "SI1", prompt: "Before this transaction, were you aware that the institution publishes information about its services (requirements, steps, fees, and processing time)?", choices: [
    { value: "aware-found", label: "I was aware of the information and found it." },
    { value: "aware-not-found", label: "I was aware of the information but did not find it." },
    { value: "learned-during", label: "I learned about the information during this transaction." },
    { value: "not-aware", label: "I was not aware of published service information." },
  ] },
  { id: "si2", code: "SI2", prompt: "How easy was it to find the published information about this service?", dependsOn: "si1", choices: [
    { value: "easy", label: "Very easy" }, { value: "somewhat-easy", label: "Somewhat easy" }, { value: "difficult", label: "Difficult" }, { value: "not-found", label: "Not visible or not found" }, { value: "na", label: "N/A" },
  ] },
  { id: "si3", code: "SI3", prompt: "How much did the published service information help you complete your transaction?", dependsOn: "si1", choices: [
    { value: "helped-much", label: "Helped very much" }, { value: "somewhat-helped", label: "Somewhat helped" }, { value: "did-not-help", label: "Did not help" }, { value: "na", label: "N/A" },
  ] },
];

export function getCsmInstrument(profile: CsmProfile, channel: CsmChannel): CsmInstrument {
  if (profile === "arta_harmonized") return {
    profile,
    label: "ARTA Harmonized CSM reference",
    notice: "Use only after confirming that the organization and service fall within the applicable ARTA requirements. This reference is not a declaration of compliance.",
    contextTitle: "Citizen’s Charter (CC)",
    contextDescription: "CC1–CC3 cover awareness, visibility, and helpfulness of the Citizen’s Charter.",
    contextQuestions: artaContext,
    questions: channel === "online" ? artaOnline : artaOnSite,
  };
  return {
    profile,
    label: "Institutional CSM — Education",
    notice: "A school-oriented feedback profile. It is not an ARTA compliance declaration and does not imply that a private educational institution is covered by RA 11032.",
    contextTitle: "Service Information and Standards",
    contextDescription: "SI1–SI3 are institution-defined context questions, not Citizen’s Charter questions.",
    contextQuestions: educationContext,
    questions: channel === "online" ? educationOnline : educationOnSite,
  };
}

export function nextCsmVersion(latest: string | null): string {
  if (latest === null) return "1.0";
  const match = /^(\d+)\.(\d+)$/.exec(latest);
  if (!match) throw new Error("Invalid CSM version.");
  const major = Number(match[1]);
  const minor = Number(match[2]);
  if (!Number.isSafeInteger(major) || !Number.isSafeInteger(minor) || major < 1 || minor < 0 || String(major) !== match[1] || String(minor) !== match[2] || minor === Number.MAX_SAFE_INTEGER) {
    throw new Error("CSM version is outside the supported range.");
  }
  return major + "." + (minor + 1);
}

export function validateCsmInstrument(profile: CsmProfile, channel: CsmChannel, wording: Partial<Record<CsmSqdId, string>>): string[] {
  const errors: string[] = [];
  const seen = new Set<string>();
  for (const question of getCsmInstrument(profile, channel).questions) {
    const text = (wording[question.id] ?? question.statement).trim();
    if (text.length < 8) errors.push(question.code + " needs at least 8 characters.");
    if (text.length > 300) errors.push(question.code + " cannot exceed 300 characters.");
    const key = text.toLowerCase().replace(/\s+/g, " ");
    if (key && seen.has(key)) errors.push(question.code + " duplicates another SQD statement.");
    if (key) seen.add(key);
  }
  return errors;
}

export function interpretCsmPercentage(value: number | null): string | null {
  if (value === null || !Number.isFinite(value) || value < 0 || value > 100) return null;
  if (value < 60) return "Poor";
  if (value < 80) return "Fair";
  if (value < 95) return "Satisfactory";
  return "Outstanding";
}

type Normalized = "NA" | "UNANSWERED" | "INVALID" | { rating: 1 | 2 | 3 | 4 | 5 };
function normalizeAnswer(value: unknown): Normalized {
  if (value === null || value === undefined || value === "") return "UNANSWERED";
  if (Array.isArray(value)) {
    if (value.length === 0) return "UNANSWERED";
    if (value.length > 1) return "INVALID";
    return normalizeAnswer(value[0]);
  }
  if (value === "NA") return "NA";
  if (value === 1 || value === 2 || value === 3 || value === 4 || value === 5) return { rating: value };
  return "INVALID";
}

function questionScore(responses: readonly CsmResponse[], id: CsmSqdId): CsmQuestionScore {
  let valid = 0;
  let positive = 0;
  let notApplicable = 0;
  let invalid = 0;
  let unanswered = 0;
  for (const response of responses) {
    const value = normalizeAnswer(response[id]);
    if (value === "NA") notApplicable += 1;
    else if (value === "INVALID") invalid += 1;
    else if (value === "UNANSWERED") unanswered += 1;
    else {
      valid += 1;
      if (value.rating === 4 || value.rating === 5) positive += 1;
    }
  }
  const percentage = valid > 0 ? (positive / valid) * 100 : null;
  return { id, valid, positive, notApplicable, invalid, unanswered, percentage, interpretation: interpretCsmPercentage(percentage) };
}

/**
 * ARTA MC 2023-05: per-SQD scores use Agree + Strongly Agree.
 * The overall score pools responses across SQD1–SQD8; SQD0 is separate.
 * Multiple marks are invalid, N/A is excluded, and unanswered marks are tracked.
 */
export function calculateCsmScores(responses: readonly CsmResponse[]): CsmScoreSummary {
  const sqd0 = questionScore(responses, "sqd0");
  const ids: Exclude<CsmSqdId, "sqd0">[] = ["sqd1", "sqd2", "sqd3", "sqd4", "sqd5", "sqd6", "sqd7", "sqd8"];
  const dimensions = Object.fromEntries(ids.map((id) => [id, questionScore(responses, id)])) as CsmScoreSummary["dimensions"];
  const scores = ids.map((id) => dimensions[id]);
  const overallValid = scores.reduce((total, item) => total + item.valid, 0);
  const overallPositive = scores.reduce((total, item) => total + item.positive, 0);
  const overallNotApplicable = scores.reduce((total, item) => total + item.notApplicable, 0);
  const overallInvalid = scores.reduce((total, item) => total + item.invalid, 0);
  const overallUnanswered = scores.reduce((total, item) => total + item.unanswered, 0);
  const overallPercentage = overallValid > 0 ? overallPositive / overallValid * 100 : null;
  return {
    responseCount: responses.length,
    sqd0,
    dimensions,
    overallPercentage,
    overallInterpretation: interpretCsmPercentage(overallPercentage),
    overallPositive,
    overallValid,
    overallNotApplicable,
    overallInvalid,
    overallUnanswered,
  };
}

export function calculateCsmResponseRate(transactions: number, responses: number): number | null {
  if (!Number.isSafeInteger(transactions) || !Number.isSafeInteger(responses) || transactions <= 0 || responses < 0 || responses > transactions) return null;
  return responses / transactions * 100;
}
