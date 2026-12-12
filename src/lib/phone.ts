import { z } from "zod";

/**
 * Indian mobile numbers. The forms show "+91" in front, so customers type only the 10 digits;
 * a number pasted with +91, 91 or a leading 0 is trimmed to those 10 digits. Numbers are always
 * saved as the 10 digits.
 */

/** The 10-digit number from whatever was typed or pasted, without cutting off extra digits. */
export function localDigits(value: string) {
  const digits = value.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) return digits.slice(1);
  return digits;
}

/** For the input as it's typed: digits only, at most 10 (after trimming a pasted +91 or 0). */
export function typedMobile(value: string) {
  return localDigits(value).slice(0, 10);
}

export const mobileSchema = z
  .string()
  .transform(localDigits)
  .superRefine((digits, context) => {
    if (digits.length !== 10) context.addIssue({ code: "custom", message: digits.length ? `Enter the 10-digit mobile number (this has ${digits.length}).` : "Enter your 10-digit mobile number." });
    else if (!/^[6-9]/.test(digits)) context.addIssue({ code: "custom", message: "Indian mobile numbers start with 6, 7, 8 or 9." });
  });

/** "+91 98765 43210", for showing a saved number. */
export function formatMobile(digits: string) {
  const local = localDigits(digits);
  return local.length === 10 ? `+91 ${local.slice(0, 5)} ${local.slice(5)}` : digits;
}
