/** On your own server or computer: say what is switched on, and look for unfinished work every minute. Vercel uses vercel.json instead. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.VERCEL || process.env.NEXT_PHASE === "phase-production-build") return;
  const { start } = await import("./server/start");
  start();
}
