import { countries } from "./countries";

/** Rules for the patient's number and email. The booking form and the API both use these. */
type Checked = { value: string; error?: undefined } | { error: string; value?: undefined };

/** Turns Urdu and Arabic digits into 0-9 and drops everything a phone number cannot contain. */
export const phoneChars = (s: string) =>
  s.replace(/[\u06f0-\u06f9]/g, (d) => String(d.charCodeAt(0) - 0x6f0)).replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x660)).replace(/[^\d+\s()-]/g, "");

/** Exact rules for the countries patients call from most. Others only need a sensible length. */
const national: Record<string, { ok: RegExp; like: string }> = {
  "92": { ok: /^3\d{9}$/, like: "300 1234567" },
  "971": { ok: /^5\d{8}$/, like: "50 123 4567" },
  "966": { ok: /^5\d{8}$/, like: "50 123 4567" },
  "91": { ok: /^[6-9]\d{9}$/, like: "98765 43210" },
  "44": { ok: /^7\d{9}$/, like: "7700 900123" },
  "1": { ok: /^[2-9]\d{2}[2-9]\d{6}$/, like: "202 555 0123" },
};
export const phoneExample = (code: string) => national[code]?.like ?? "Your number";

/** Splits a number that already carries its country code, like +44 7700 900123. */
export function splitPhone(input: string): { code: string; rest: string } | null {
  const n = phoneChars(input).replace(/[\s()-]/g, "").replace(/^00/, "+");
  if (!n.startsWith("+")) return null;
  const code = countries.map((c) => c.code).filter((c) => n.startsWith(c, 1)).sort((a, b) => b.length - a.length)[0];
  return code ? { code, rest: n.slice(1 + code.length) } : null;
}

/** Checks a mobile number against its country. `code` is used unless the number brings its own. Returns +923001234567. */
export function checkPhone(input: string, code = "92"): Checked {
  if (!input.trim()) return { error: "Enter your mobile number. The dentist calls you on it." };
  if (/[a-z@]/i.test(input)) return { error: "Use digits only." };
  const own = splitPhone(input);
  let digits = own ? own.rest : phoneChars(input).replace(/[\s()-]/g, "");
  if (own) code = own.code;
  else if (/^(\+|00)/.test(digits)) return { error: "We do not know that country code. Choose your country from the list." };
  else if (national[code] && !national[code]!.ok.test(digits) && digits.startsWith(code)) digits = digits.slice(code.length);
  if (code !== "39") digits = digits.replace(/^0/, ""); // Italy keeps its first 0
  const rule = national[code];
  if (rule ? !rule.ok.test(digits) : !/^\d{6,12}$/.test(digits) || code.length + digits.length > 15) {
    return { error: rule ? `Enter a full mobile number for +${code}, like ${rule.like}.` : `Enter your full number for +${code}, without the country code.` };
  }
  if (/(\d)\1{6}$/.test(digits)) return { error: "This does not look like a real number. Check it and try again." };
  return { value: `+${code}${digits}` };
}

const typos: Record<string, string> = {
  "gmail.con": "gmail.com", "gmail.co": "gmail.com", "gmail.cm": "gmail.com", "gmial.com": "gmail.com", "gmai.com": "gmail.com", "gamil.com": "gmail.com", "gnail.com": "gmail.com",
  "hotmail.con": "hotmail.com", "hotmial.com": "hotmail.com", "yahoo.con": "yahoo.com", "yaho.com": "yahoo.com", "outlook.con": "outlook.com", "icloud.con": "icloud.com",
};

export function checkEmail(input: string): Checked {
  const s = input.trim(), at = s.lastIndexOf("@");
  if (!s) return { error: "Enter your email. Your confirmation is sent to it." };
  const user = s.slice(0, at), domain = s.slice(at + 1).toLowerCase();
  const ok = at > 0 && s.length <= 120 && user.length <= 64 && /^[a-z0-9_'+-]+(\.[a-z0-9_'+-]+)*$/i.test(user)
    && /^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/.test(domain);
  if (!ok) return { error: "Enter a full email, like name@example.com." };
  if (typos[domain]) return { error: `Check your email. Did you mean ${user}@${typos[domain]}?` };
  return { value: `${user}@${domain}` };
}
