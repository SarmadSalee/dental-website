import { callRules as r, type SlotDay } from "@clinic/shared";
import { openTimes } from "./calendly";
import { takenSlots } from "./db";
import { env } from "./env";

const toMin = (t: string) => { const [h, m] = t.split(":").map(Number); return h! * 60 + m!; };
const pad = (n: number) => String(n).padStart(2, "0");
const offsetMs = (() => {
  const [, sign, h, m] = /([+-])(\d\d):(\d\d)/.exec(r.utcOffset)!;
  return (sign === "-" ? -1 : 1) * (Number(h) * 60 + Number(m)) * 60_000;
})();

/** Calendly's open times, without the ones someone here is still paying for. */
async function calendlyDays(exceptRef: string, fresh: boolean): Promise<SlotDay[]> {
  const list = await openTimes(fresh), taken = await takenSlots(exceptRef), days = new Map<string, SlotDay>();
  for (const t of [...list].sort()) {
    const iso = new Date(Date.parse(t) + offsetMs).toISOString().slice(0, 19) + r.utcOffset, date = iso.slice(0, 10);
    if (!days.has(date)) days.set(date, { date, slots: [] });
    days.get(date)!.slots.push({ iso, free: !taken.has(iso) });
  }
  return [...days.values()];
}

export async function openDays(exceptRef = "", fresh = false): Promise<SlotDay[]> {
  if (env.calendly) return calendlyDays(exceptRef, fresh);
  const now = Date.now();
  const taken = await takenSlots(exceptRef);
  const days: SlotDay[] = [];
  for (let i = 0; i <= r.daysAhead; i++) {
    const local = new Date(now + offsetMs + i * 86_400_000);
    if (r.closedDays.includes(local.getUTCDay())) continue;
    const date = local.toISOString().slice(0, 10);
    const slots: SlotDay["slots"] = [];
    for (let m = toMin(r.firstSlot); m <= toMin(r.lastSlot); m += r.everyMinutes) {
      const iso = `${date}T${pad(Math.floor(m / 60))}:${pad(m % 60)}:00${r.utcOffset}`;
      if (Date.parse(iso) < now + r.noticeHours * 3_600_000) continue;
      slots.push({ iso, free: !taken.has(iso) });
    }
    if (slots.length) days.push({ date, slots });
  }
  return days;
}

export const isFree = async (iso: string, exceptRef: string) =>
  (await openDays(exceptRef, true)).some((d) => d.slots.some((s) => s.iso === iso && s.free));
