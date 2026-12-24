import { callRules, clinic, pkr } from "./clinic";

/** TEXT OF THE MAIN WEBSITE. Have a dentist check the health information before you publish it. */

/** `search` is the name people look for. It is used in the page heading and in search results. */
export const treatmentPages: Record<string, { search: string; intro: string; suits: string[]; steps: [string, string][]; after: string }> = {
  checkup: {
    search: "Dental check-up and cleaning",
    intro: "A check-up finds small problems while they are still small. Cleaning removes hardened plaque that a brush cannot shift.",
    suits: ["It has been six months or more since your last visit", "Your gums bleed when you brush", "You want a second opinion"],
    steps: [["Talk", "You tell us what bothers you and about your health."], ["Look", "We check teeth, gums and bite, and take an X-ray only if it is needed."], ["Clean", "We remove hard deposits and polish the surfaces."], ["Plan", "You leave with a written list of what to do now, later, or not at all."]],
    after: "Teeth can feel sensitive for a day or two after a deep clean.",
  },
  filling: {
    search: "Tooth filling",
    intro: "A filling repairs a tooth damaged by decay or a chip. We match the material to the colour of your tooth.",
    suits: ["A tooth hurts with sweet, hot or cold food", "You can see or feel a hole", "An old filling has cracked or fallen out"],
    steps: [["Numb", "We numb the area and wait until it works."], ["Clear", "The decayed part is removed."], ["Build", "The filling is placed in layers and hardened with a light."], ["Shape", "We adjust it until your bite feels normal."]],
    after: "Wait for the numbness to go before you eat, so you do not bite your cheek.",
  },
  "root-canal": {
    search: "Root canal treatment",
    intro: "When the soft centre of a tooth is infected, a root canal cleans it out and seals it, so the tooth can stay.",
    suits: ["Deep or throbbing toothache", "Pain that lingers after hot or cold", "A pimple on the gum near one tooth"],
    steps: [["Check", "An X-ray shows the roots and the infection."], ["Numb", "The tooth is numbed before we start."], ["Clean", "We clean and shape the canals inside the roots."], ["Seal", "The canals are filled. Back teeth often need a crown afterwards."]],
    after: "Some soreness for a few days is common. Call us if pain or swelling gets worse.",
  },
  crown: {
    search: "Dental crowns and bridges",
    intro: "A crown covers a weak tooth. A bridge fills a gap by holding on to the teeth beside it.",
    suits: ["A tooth is cracked or mostly filling", "You have had a root canal on a back tooth", "One or two teeth in a row are missing"],
    steps: [["Prepare", "We shape the tooth and take a mould or scan."], ["Protect", "You wear a temporary crown while yours is made."], ["Fit", "We check colour and bite with you before fixing it."]],
    after: "Brush and floss around it as usual. The tooth underneath can still decay.",
  },
  implant: {
    search: "Dental implants",
    intro: "An implant is a small post placed in the jawbone. It holds a new tooth without touching the ones beside it.",
    suits: ["One or more teeth are missing", "A denture feels loose", "You want to leave the neighbouring teeth alone"],
    steps: [["Plan", "A scan shows how much bone there is and where nerves run."], ["Place", "The post goes in under local anaesthetic."], ["Heal", "Bone grows around it, usually over a few months."], ["Finish", "The new tooth is attached to the post."]],
    after: "Smoking and some health conditions slow healing. Tell us about both at your first visit.",
  },
  aligners: {
    search: "Braces and clear aligners",
    intro: "Braces and clear aligners move teeth slowly into better positions. Which one suits you depends on how far the teeth must move.",
    suits: ["Teeth are crowded, gapped or crossed", "Your bite feels uneven", "You are a teen or an adult. Both can be treated"],
    steps: [["Record", "Photos, X-rays and a scan show the starting point."], ["Choose", "We compare braces and aligners for your case."], ["Move", "Short regular visits keep things on track."], ["Hold", "A retainer keeps the result."]],
    after: "Teeth drift back without a retainer, so plan to wear one for the long term.",
  },
  whitening: {
    search: "Teeth whitening",
    intro: "Whitening lightens natural teeth. We check for decay and gum problems first, because gel on a sore tooth hurts.",
    suits: ["Tea, coffee or age has darkened your teeth", "Your teeth and gums are healthy", "You are 18 or older"],
    steps: [["Check", "We make sure whitening is safe for you and note your shade."], ["Protect", "Your gums are covered."], ["Whiten", "The gel is applied and removed."], ["Compare", "We check the new shade with you."]],
    after: "Sensitivity usually passes within days. Crowns, veneers and fillings do not change colour.",
  },
  kids: {
    search: "Children's dentist",
    intro: "First visits are short and friendly. The aim is a child who is happy to come back.",
    suits: ["Your child's first teeth have come through", "You see a brown or white mark on a tooth", "A tooth was knocked in a fall"],
    steps: [["Meet", "Your child sits on your lap or in the chair, whichever is easier."], ["Count", "We count the teeth and look for early decay."], ["Protect", "We may suggest fluoride varnish or sealants."], ["Show", "We show you both how to brush well."]],
    after: "If a grown-up tooth is knocked out, keep it in milk and go to a dentist straight away.",
  },
};

/** Promises shown on the home page. Keep only the ones your clinic really follows. */
export const standards: [string, string][] = [
  ["Clean instruments, every patient", "Tools are sterilised between patients and opened in front of you."],
  ["Numb first", "We wait until the area is numb and check with you before we begin."],
  ["X-rays only when needed", "We take one when it will change the plan, and show you what it shows."],
  ["The price in writing", "You see each option and its cost before you agree to anything."],
];

/** The parts of a tooth on the home page, and the treatment each one leads to. */
export const toothParts = [
  { id: "enamel", name: "Enamel", what: "The hard outer shell. It cannot grow back, so decay here needs care early.", sign: "White or brown marks, a chip, staining", treatment: "filling" },
  { id: "dentine", name: "Dentine", what: "The softer layer under the enamel. Decay spreads faster once it gets here.", sign: "A quick, sharp pain with cold or sweet food", treatment: "filling" },
  { id: "pulp", name: "Pulp", what: "The nerve and blood supply in the centre. An infection here does not clear up by itself.", sign: "Throbbing, or pain that stays after hot or cold", treatment: "root-canal" },
  { id: "gum", name: "Gum", what: "The seal around the tooth. Healthy gums do not bleed when you brush.", sign: "Bleeding, puffiness, bad breath", treatment: "checkup" },
  { id: "bone", name: "Bone", what: "What holds the tooth in place. It shrinks after gum disease or when a tooth is lost.", sign: "A loose tooth, or a gap where one was", treatment: "implant" },
] as const;

/** PLACEHOLDERS. Put in real names, qualifications and PMDC numbers. */
export const dentists = [
  { name: "Dentist name", role: "Lead dentist", focus: "Check-ups, fillings and treatment planning", clinic: "city" },
  { name: "Dentist name", role: "Orthodontist", focus: "Braces and clear aligners", clinic: "city" },
  { name: "Dentist name", role: "Children's dentist", focus: "First visits, sealants and gentle care", clinic: "city" },
  { name: "Dentist name", role: "Oral surgeon", focus: "Implants, wisdom teeth and extractions", clinic: "south" },
  { name: "Dentist name", role: "Restorative dentist", focus: "Root canals, crowns and bridges", clinic: "south" },
];

/** Only real reviews, with permission. The section stays hidden while this is empty. */
export const reviews: { name: string; text: string; treatment: string }[] = [];

export const myths = [
  { claim: "If it stops hurting, it has healed.", truth: "Often it is the opposite. Pain can stop because the nerve has died while the infection carries on." },
  { claim: "Bleeding gums need a rest from brushing.", truth: "Bleeding is usually a sign of plaque at the gum line. Gentle, regular brushing helps, and so does a check-up." },
  { claim: "Milk teeth do not matter because they fall out.", truth: "They hold space for adult teeth, and decay in them can hurt just as much." },
  { claim: "Scaling loosens teeth.", truth: "It removes hard deposits. A tooth that feels loose afterwards was already losing support to gum disease." },
];

export const guides: { slug: string; title: string; summary: string; treatment: string; parts: { h: string; p: string }[] }[] = [
  {
    slug: "toothache-at-night", title: "What to do about a toothache at night", treatment: "root-canal",
    summary: "Ways to get through to morning, and signs that you should not wait.",
    parts: [
      { h: "Ease it for now", p: "Rinse gently with warm salt water and floss around the tooth in case food is stuck. A pain reliever you normally take safely can help. Follow its label, and never place a tablet on the gum, because it can burn." },
      { h: "Sleep with your head up", p: "Lying flat raises the pressure around a sore tooth. An extra pillow often makes it easier." },
      { h: "Do not wait for morning if", p: `You have swelling that affects your breathing or swallowing, bleeding that will not stop, or a serious injury. Call ${clinic.emergencyNumber} or go to the nearest hospital.` },
      { h: "See a dentist even if it settles", p: "A toothache that goes away often comes back worse. Book a visit while the cause is still easy to treat." },
    ],
  },
  {
    slug: "wisdom-teeth", title: "Do wisdom teeth have to come out?", treatment: "checkup",
    summary: "Many can stay. Here is how a dentist decides.",
    parts: [
      { h: "When they can stay", p: "A wisdom tooth that is healthy, fully through and easy to clean does not need to be removed just because it is there." },
      { h: "When they cause trouble", p: "Teeth stuck at an angle can trap food, and lead to infection or decay in the tooth in front. Repeated pain or swelling is a reason to have them checked." },
      { h: "How we decide", p: "An exam and an X-ray show the angle of the tooth and how close it is to the nerve. Then we talk through both options with you." },
      { h: "If one comes out", p: "Expect a few days of swelling. Do not smoke or use a straw while the area heals, because both can disturb the clot." },
    ],
  },
  {
    slug: "brushing-well", title: "Brushing well in two minutes", treatment: "checkup",
    summary: "Small changes that protect teeth more than a new brush does.",
    parts: [
      { h: "Twice a day, and always at night", p: "Use a fluoride toothpaste. The brushing before bed matters most, because your mouth makes less saliva while you sleep." },
      { h: "Aim at the gum line", p: "Hold a soft brush at a slight angle and use small circles. Scrubbing hard wears the tooth and the gum." },
      { h: "Spit, do not rinse", p: "Rinsing with water washes away the fluoride that keeps working after you stop." },
      { h: "Clean between", p: "A brush does not reach between the teeth. Floss or a small brush does." },
    ],
  },
  {
    slug: "first-visit-for-children", title: "Your child's first dental visit", treatment: "kids",
    summary: "When to come, what happens, and what to say at home.",
    parts: [
      { h: "Come early", p: "Plan a visit when the first teeth appear, or by the first birthday. It is short, and it lets your child get used to the place." },
      { h: "Keep the words simple", p: "Say that the dentist will count their teeth. Leave out words like pain and needle, even to say there will not be any." },
      { h: "What we do", p: "We look, count and answer your questions about food, brushing and thumb sucking. Most first visits need nothing more." },
      { h: "At home", p: "Help with brushing until about age seven. Keep sweets and juice to mealtimes, and give only water after the night brushing." },
    ],
  },
];

export const visitSteps: [string, string][] = [
  ["Book a consultation", `Fill in one form and pick a time. ${callRules.minutes} minutes cost ${pkr(callRules.feePkr)}.`],
  ["Speak to a dentist", "We call you. You learn what it might be, how soon to come and what to ask."],
  ["Visit for an exam", "We look, take an X-ray only if needed, and explain what we see."],
  ["Get a written plan", "Each option with its price and number of visits. You decide."],
];
