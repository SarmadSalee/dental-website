/**
 * EVERYTHING ABOUT THE CLINIC LIVES HERE.
 * Name, contacts, opening hours, prices and questions are examples:
 * replace them with the real clinic's details before going live.
 */
export const clinic = {
  name: "Molar House",
  /** The main website address. Links and emails use it. Set MAIN_SITE_URL in .env when it is live. */
  mainSite: { label: "Main website", url: process.env.MAIN_SITE_URL || "http://localhost:3001" },
  /** A wide photo of your clinic for the main website, such as "/clinic.jpg" placed in site/public. Empty shows a drawing. */
  photo: "",
  phone: "+92 300 0000000",
  whatsapp: "923000000000",
  email: "hello@example.com",
  hoursText: "Monday to Saturday, 9 am to 7 pm",
  /** The same hours for search engines. Change both together. */
  hours: { days: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], opens: "09:00", closes: "19:00" },
  /** City emergency number shown in the urgent-care notice. */
  emergencyNumber: "1122",
  locations: [
    { id: "city", name: "City clinic", city: "Islamabad", address: "Street address, Islamabad" },
    { id: "south", name: "South clinic", city: "Rawalpindi", address: "Street address, Rawalpindi" },
  ],
} as const;

/** Rules for the call slots patients can pick. */
export const callRules = {
  feePkr: 1500,
  minutes: 15,
  /** Clinic's fixed UTC offset. Pakistan has no daylight saving. */
  utcOffset: "+05:00",
  timeZone: "Asia/Karachi",
  firstSlot: "10:00",
  lastSlot: "18:30",
  everyMinutes: 30,
  /** 0 = Sunday ... 6 = Saturday */
  closedDays: [0] as number[],
  daysAhead: 14,
  /** Nobody can book a call sooner than this. */
  noticeHours: 2,
  /** How long a time is held while someone finishes the steps. */
  holdMinutes: 40,
};

export const treatments = [
  { id: "checkup", name: "Check-up and cleaning", detail: "Full exam, scaling and polish.", visits: "1 visit", from: 6000 },
  { id: "filling", name: "Filling", detail: "Tooth-coloured repair for decay or a chip.", visits: "1 visit", from: 7000 },
  { id: "root-canal", name: "Root canal", detail: "Clears infection and keeps the tooth.", visits: "1 to 3 visits", from: 20000 },
  { id: "crown", name: "Crown or bridge", detail: "Covers a weak tooth or closes a gap.", visits: "2 visits", from: 25000 },
  { id: "implant", name: "Implant", detail: "A fixed replacement for a missing tooth.", visits: "3 or more visits", from: 150000 },
  { id: "aligners", name: "Braces or aligners", detail: "Straightens teeth, for teens and adults.", visits: "Monthly visits", from: 120000 },
  { id: "whitening", name: "Whitening", detail: "Lightens stains after a health check.", visits: "1 visit", from: 30000 },
  { id: "kids", name: "Child's visit", detail: "Gentle check-ups for children.", visits: "1 visit", from: 4000 },
] as const;

export const otherTreatment = { id: "unsure", name: "Not sure yet" } as const;

export const treatmentIds = [...treatments.map((t) => t.id), otherTreatment.id] as string[];
export const treatmentName = (id: string) =>
  treatments.find((t) => t.id === id)?.name ?? otherTreatment.name;

export const faqs = [
  { q: "Who will call me?", a: "A dentist from the clinic, at the time you pick, on the number you give us." },
  { q: "What does the consultation fee cover?", a: `Rs ${callRules.feePkr.toLocaleString("en-PK")} covers a ${callRules.minutes}-minute consultation and a written next step. Treatment is priced separately, after an exam.` },
  { q: "Can the dentist diagnose me by phone?", a: "No. The consultation helps you understand your options and how soon you should be seen. A diagnosis needs an exam in the chair, and sometimes an X-ray." },
  { q: "Can I move my consultation?", a: "Yes. Tell us at least 24 hours before and we will move it or refund you in full." },
  { q: "Can I book for my child?", a: "Yes. Fill in the form with your own name and number, and tell us about your child in the notes. A parent or guardian signs the terms." },
];

/** Address of the booking form, with the treatment and clinic already chosen. */
export const bookingLink = (pick: { treatment?: string; clinic?: string } = {}) => {
  const q = new URLSearchParams(Object.entries(pick).filter(([, v]) => v) as [string, string][]).toString();
  return `/book${q ? `?${q}` : ""}#form`;
};

export const pkr = (n: number) => `Rs ${n.toLocaleString("en-PK")}`;
