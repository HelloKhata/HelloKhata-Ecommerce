/**
 * Brings a Bangladeshi mobile number to the form the ERP uses (01XXXXXXXXX), so one customer
 * is not saved twice. Accepts Bangla digits, spaces, dashes and +88.
 *
 * @returns The number, or null when it is not a mobile number.
 */
export function normalizePhone(input: string): string | null {
  const digits = input
    .replace(/[০-৯]/g, (digit) => String(digit.charCodeAt(0) - 0x09e6))
    .replace(/[\s()+-]/g, "")
    .replace(/^(00)?88(?=01)/, "");
  return /^01[3-9]\d{8}$/.test(digits) ? digits : null;
}
