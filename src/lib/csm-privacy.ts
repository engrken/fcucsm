/** Five records is a configurable engineering safeguard, not a statutory threshold. */
export const CSM_MINIMUM_REPORT_GROUP_SIZE = 5;
export function shouldSuppressCsmReport(responseCount: number, minimumGroupSize = CSM_MINIMUM_REPORT_GROUP_SIZE): boolean {
  if (!Number.isSafeInteger(responseCount) || responseCount < 0) return true;
  if (!Number.isSafeInteger(minimumGroupSize) || minimumGroupSize < 2) return true;
  return responseCount > 0 && responseCount < minimumGroupSize;
}
