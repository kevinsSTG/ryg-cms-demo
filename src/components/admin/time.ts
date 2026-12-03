// Times in the admin are shown in the business's timezone (ADR-0004), which
// also makes the server and browser render the same text.
export const BUSINESS_TIME_ZONE = "America/Los_Angeles";

const adminTime = new Intl.DateTimeFormat("en-US", {
  timeZone: BUSINESS_TIME_ZONE,
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

/** "Dec 2, 4:59 PM", in the business's timezone. */
export function formatAdminTime(date: Date | string): string {
  return adminTime.format(typeof date === "string" ? new Date(date) : date);
}
