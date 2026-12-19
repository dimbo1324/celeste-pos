/** Phone numbers in the international (E.164) form: a plus, the country code, the number. */

/** The fewest and the most digits a real number in E.164 has, the country code included. */
export const MIN_E164_DIGITS = 8;
export const MAX_E164_DIGITS = 15;

/** The digits of a number as typed, without spaces, brackets, dots or dashes. */
export const phoneDigits = (phone: string): string => phone.replace(/\D/g, "");

/** True when a number has as many digits as a real one can. */
export const plausibleDigits = (digits: string): boolean =>
  digits.length >= MIN_E164_DIGITS && digits.length <= MAX_E164_DIGITS;
