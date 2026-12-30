/**
 * Privacy masking for exports. Characters are replaced (not blurred), so the original
 * text is not present in the PDF or image and cannot be recovered from it.
 * Masks: ||marked text||, email addresses, and runs of 7+ digits (phone, NID, account).
 */
const BAR = '▇';
const mask = (s: string) => s.replace(/[^\s]/gu, BAR);
const D = '[0-9০-৯٠-٩۰-۹]';
const LONG_NUMBER = new RegExp(`\\+?${D}(?:[ -]?${D}){6,}`, 'gu');
const EMAIL = /[^\s@<>()]+@[^\s@<>()]+\.[^\s@<>().,]+/g;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export function redact(text: string): string {
  return text
    .replace(/\|\|([\s\S]+?)\|\|/g, (_, s: string) => mask(s))
    .replace(EMAIL, mask)
    .replace(LONG_NUMBER, (s) => (ISO_DATE.test(s) ? s : mask(s)));
}

/** Removes the || markers when masking is off. */
export const unmark = (text: string) => text.replace(/\|\|([\s\S]+?)\|\|/g, '$1');
