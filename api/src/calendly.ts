import { callRules } from "@clinic/shared";
import type { Booking } from "./db";
import { env } from "./env";

/** Talks to the clinic's own Calendly account. Free times come from it, and paid bookings are added to it. */
interface Question { name: string; type: string; position: number; enabled: boolean; required: boolean; answer_choices?: string[] }
interface Place { kind: string; location?: string | null }
interface EventType { uri: string; name: string; slug: string | null; scheduling_url: string; duration: number; locations?: Place[] | null; custom_questions?: Question[] }

export class CalendlyError extends Error { constructor(public status: number, message: string) { super(message); } }

async function ask<T>(path: string, body?: unknown): Promise<T> {
  const res = await fetch(env.calendly!.api + path, {
    method: body ? "POST" : "GET", signal: AbortSignal.timeout(12_000),
    headers: { Authorization: `Bearer ${env.calendly!.token}`, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  }).catch((e) => { throw new CalendlyError(0, `no answer (${e.message})`); });
  const data = (await res.json().catch(() => null)) as any;
  if (!res.ok || !data) throw new CalendlyError(res.status, `${res.status} ${data?.message ?? data?.title ?? "no details"}`);
  return data;
}

let known: { user: string; type: EventType; at: number } | null = null;
/** Finds the event type patients book. Looked up again every ten minutes, so changes in Calendly are picked up. */
export async function eventType() {
  if (known && known.at > Date.now() - 600_000) return known;
  const user = (await ask<{ resource: { uri: string } }>("/users/me")).resource.uri;
  const all = (await ask<{ collection: EventType[] }>(`/event_types?${new URLSearchParams({ user, active: "true", count: "100" })}`)).collection;
  const want = env.calendly!.event.replace(/[?#].*$/, "").replace(/\/+$/, "").toLowerCase();
  const type = want ? all.find((t) => t.scheduling_url.toLowerCase() === want || t.slug?.toLowerCase() === want) : all.length === 1 ? all[0] : undefined;
  if (!type) throw new CalendlyError(400, `set CALENDLY_EVENT in .env to one of: ${all.map((t) => t.scheduling_url).join(", ") || "(this account has no active event types)"}`);
  return (known = { user, type, at: Date.now() });
}

let times: { list: string[]; at: number } | null = null;
/** Start times still open in Calendly, in UTC. */
export async function openTimes(fresh = false): Promise<string[]> {
  if (!fresh && times && times.at > Date.now() - 20_000) return times.list;
  const { type } = await eventType();
  const start = Date.now() + 60_000;
  const q = new URLSearchParams({ event_type: type.uri, start_time: new Date(start).toISOString(), end_time: new Date(start + callRules.daysAhead * 86_400_000).toISOString() });
  const { collection } = await ask<{ collection: { status: string; start_time: string }[] }>(`/event_type_available_times?${q}`);
  times = { list: collection.filter((t) => t.status === "available").map((t) => t.start_time), at: Date.now() };
  return times.list;
}

/** Adds a paid booking to Calendly and returns the event's address. */
export async function addToCalendly(b: Booking): Promise<string> {
  const { user, type } = await eventType();
  const start = new Date(b.slot!);
  // An earlier try may have worked even though its answer never reached us.
  if (b.calendly_tries > 0) {
    const q = new URLSearchParams({ user, invitee_email: b.email, status: "active", min_start_time: start.toISOString(), max_start_time: new Date(start.getTime() + 60_000).toISOString() });
    const found = (await ask<{ collection: { uri: string; start_time: string }[] }>(`/scheduled_events?${q}`)).collection.find((e) => Date.parse(e.start_time) === start.getTime());
    if (found) return found.uri;
  }
  const places = type.locations ?? [];
  const place = places.find((p) => p.kind === "outbound_call") ?? places[0];
  const detail = place && (["outbound_call", "ask_invitee"].includes(place.kind) ? b.phone : ["physical", "custom"].includes(place.kind) ? place.location ?? undefined : undefined);
  // Health details stay in our own records and emails. Calendly gets only what is needed to call.
  const summary = `Booking ${b.ref}. ${b.call_method === "whatsapp" ? "WhatsApp" : "Phone"} call to ${b.phone}. Fee paid.`;
  const questions = (type.custom_questions ?? []).filter((q) => q.enabled).sort((x, y) => x.position - y.position);
  const text = questions.find((q) => q.type === "text") ?? questions.find((q) => q.type === "string" && !q.required);
  const answers = questions.flatMap((q) => {
    const answer = q.type === "phone_number" ? b.phone : q === text ? summary : !q.required ? "" : q.answer_choices?.length ? q.answer_choices[0]! : summary;
    return answer ? [{ question: q.name, answer, position: q.position }] : [];
  });
  const [first, ...rest] = b.name.split(" ");
  const r = await ask<{ resource: { event: string } }>("/invitees", {
    event_type: type.uri, start_time: start.toISOString(),
    invitee: { name: b.name, first_name: first, ...(rest.length ? { last_name: rest.join(" ") } : {}), email: b.email, timezone: callRules.timeZone },
    ...(place ? { location: { kind: place.kind, ...(detail ? { location: detail } : {}) } } : {}),
    ...(answers.length ? { questions_and_answers: answers } : {}),
  });
  times = null;
  return r.resource.event;
}
