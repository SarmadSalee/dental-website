/** The site's public address: what .env says, else the address Vercel gave it, else this computer. */
const e = process.env;
const onVercel = e.VERCEL_ENV === "production" ? e.VERCEL_PROJECT_PRODUCTION_URL : e.VERCEL_BRANCH_URL || e.VERCEL_URL;
const local = (u: string) => /^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/.test(u);

export function address(...wanted: (string | undefined)[]) {
  // A localhost address copied from a computer's .env means nothing on Vercel.
  const set = wanted.find((u) => u && !(e.VERCEL && local(u)));
  return (set || (e.VERCEL && onVercel ? `https://${onVercel}` : "http://localhost:3001")).replace(/\/+$/, "");
}
export const isLocal = (url: string) => !e.VERCEL && local(url);
