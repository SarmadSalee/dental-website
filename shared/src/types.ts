export type Step = "time" | "terms" | "payment" | "waiting" | "confirmed" | "released";

/** What the browser is allowed to see about a booking. */
export interface BookingView {
  ref: string;
  step: Step;
  name: string;
  email: string;
  phone: string;
  treatment: string;
  location: string;
  teeth: number[];
  notes: string;
  slot: string | null;
  callMethod: "phone" | "whatsapp" | null;
  termsAccepted: boolean;
  signed: boolean;
  feePkr: number;
  paymentMethod: "test" | "card" | "transfer" | null;
  transferRef: string | null;
  payment: {
    test: boolean;
    card: boolean;
    transfer: { bank: string; title: string; iban: string } | null;
  };
}

export interface SlotDay { date: string; slots: { iso: string; free: boolean }[] }

export const formatSlot = (iso: string, timeZone: string) => {
  const d = new Date(iso);
  const day = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone }).format(d);
  return `${day}, ${formatTime(iso, timeZone)}`;
};
export const formatTime = (iso: string, timeZone: string) =>
  new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", hour12: true, timeZone })
    .format(new Date(iso)).replace(/\u202f/g, " ").replace("AM", "am").replace("PM", "pm");
