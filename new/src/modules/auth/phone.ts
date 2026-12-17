export function digitsPhone(value: string) {
  return value.replace(/\D/g, "");
}

export function localPhoneDigits(value: string) {
  const digits = digitsPhone(value);
  const hasCountryPrefix = value.trim().startsWith("+");

  if (hasCountryPrefix && digits.startsWith("998")) return digits.slice(3, 12);
  if (!hasCountryPrefix && digits.length >= 12 && digits.startsWith("998")) return digits.slice(3, 12);
  return digits.slice(0, 9);
}

export function formatLocalPhone(value: string) {
  const local = localPhoneDigits(value);
  const parts = [local.slice(0, 2), local.slice(2, 5), local.slice(5, 7), local.slice(7, 9)].filter(Boolean);
  return parts.join(" ");
}

/** +998 XX XXX XX XX */
export function maskPhoneInput(value: string) {
  const local = formatLocalPhone(value);
  return local ? `+998 ${local}` : "+998";
}

export function formatPhone(value: string) {
  const local = localPhoneDigits(value);
  if (!local) return "";
  return maskPhoneInput(local);
}

export function phonesMatch(a: string, b: string) {
  const left = digitsPhone(a);
  const right = digitsPhone(b);
  if (!left || !right) return false;
  return formatPhone(a) === formatPhone(b) || left === right;
}

export function looksLikeEmail(value: string) {
  return value.includes("@");
}

export function isValidPhone(value: string) {
  const digits = digitsPhone(formatPhone(value));
  return digits.length === 12 && digits.startsWith("998");
}
