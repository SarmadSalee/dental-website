# dental-website

A dental clinic website with online consultation booking. Visitors read about treatments and prices, pick a time, sign the terms on screen, pay, and get a confirmation email.

The clinic shown, "Molar House", is an example. Its name, contacts, prices, dentists and terms are placeholders to replace.

## What it does

- **Clinic website**: treatments with prices, dentists, guides, clinics and an interactive tooth diagram.
- **Booking form**: a tooth chart, a country code picker, and phone and email checks that run in the browser and on the server.
- **Calendar**: free times come from your Calendly, and a booking is added to it only after payment. Without Calendly, the site uses its own call times.
- **Terms and e-signature**: patients tick to agree, then draw or type a signature. It is stored with the exact terms they saw, and they get a signed PDF.
- **Payment**: card through Safepay, or bank transfer that the clinic confirms.
- **Emails**: the patient and the clinic each get the details, a calendar file and the signed terms.

## How a booking works

1. The patient fills in the form at `/book`.
2. They choose a time, which is held for 40 minutes.
3. They read the terms, agree and sign.
4. They pay the fee.
5. The booking is confirmed, added to Calendly, and emailed to the patient and the clinic.

## Built with

One Next.js app in TypeScript holds both the website and its API. Bookings are stored in SQLite: a file on your computer, or [Turso](https://turso.tech) online.

| Folder | What is in it |
|---|---|
| `app` | The pages, and `app/api`, where every API request arrives |
| `components`, `lib` | Parts of the pages |
| `server` | Bookings, payments, calendar and emails |
| `shared` | Clinic details, prices, terms, validation rules and fonts |

## Run it on your computer

You need [Node.js](https://nodejs.org) 22.13 or newer.

```
git clone https://github.com/SarmadSalee/dental-website.git
cd dental-website
npm install
npm run dev
```

On Windows you can double-click `start-windows.bat` instead of the last two commands.

Open http://localhost:3001 for the website and http://localhost:3001/book for the booking form.

It starts in test mode: no money is taken, and emails are saved as `.eml` files in the `outbox` folder instead of being sent.

| Command | What it does |
|---|---|
| `npm run dev` | Runs the site while you work on it |
| `npm test` | Checks the booking rules |
| `npm run build` | Checks the code and builds the site |
| `npm start` | Runs the built site |

## Make it yours

1. `shared/src/clinic.ts`: name, phone, email, addresses, hours, prices, consultation fee and call times. Set `photo` to show a real picture of the clinic in place of the drawing.
2. `shared/src/site.ts`: the text of the website. The dentists are placeholders, and `standards` should list only what the clinic really does. Reviews stay hidden until you add real ones. Have a dentist check the guides and treatment pages.
3. `shared/src/terms.ts`: sample terms. Have a lawyer review them, and change `termsVersion` when the wording changes.
4. `app/globals.css`: colours, at the top of the file.

## Settings

Copy `.env.example` to `.env`, fill in what you need, and restart the site.

| Setting | What it is for |
|---|---|
| `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN` | The online database. Needed on Vercel, empty on your computer. |
| `DEMO_MODE` | `on` lets a public test site take pretend bookings. Leave empty on the real site. |
| `CALENDLY_TOKEN`, `CALENDLY_EVENT` | Your Calendly access token and booking link. The token needs `users:read`, `event_types:read` and `scheduled_events:write`. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | Sending email |
| `CLINIC_EMAIL` | The clinic's inbox for new bookings |
| `SAFEPAY_ENV`, `SAFEPAY_PUBLIC_KEY`, `SAFEPAY_SECRET_KEY` | Card payments. Start with `sandbox`, make one full test payment, then use `production`. |
| `BANK_NAME`, `BANK_TITLE`, `BANK_IBAN` | Bank transfer |
| `PUBLIC_URL`, `MAIN_SITE_URL` | The https address of the site when it is live. Search results and share previews use it, so set it before `npm run build`. |
| `GOOGLE_SITE_VERIFICATION` | The code from Google Search Console that proves the site is yours |

## Put it on Vercel

1. On [vercel.com](https://vercel.com), choose **Add New > Project** and import this repository. Leave the build settings as they are.
2. In the project, open **Storage**, add **Turso Cloud** and connect it to the project. Pick a region near Mumbai, where `vercel.json` runs the server. This sets `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN`.
3. Under **Settings > Environment Variables**, add the settings above. To try the site first, add only `DEMO_MODE` with the value `on`.
4. Redeploy, because new settings only apply to new deployments.

Until the site has a database, email and a way to take payment, its pages work but booking says it is not open yet. The function log names what is missing.

- Vercel's free Hobby plan is for personal, non-commercial use. A clinic that takes payments needs Pro.
- Failed emails, and card payments where the patient closed the page, are picked up at the next visit to the booking API or once a day by the job in `vercel.json`. On Pro you can run it more often, such as `*/5 * * * *`.

## Or on your own server

Run `npm run build`, then `npm start`, on a server that keeps its disk. The site runs on port 3001 behind your https proxy. Bookings stay in `data/bookings.db` unless you set the Turso values.

## Search engines and sharing

Each page has its own title, description, share image and structured data, made from the files in `shared/src`. The sitemap is at `/sitemap.xml`. Example phone numbers, emails and addresses are left out of the structured data, and the dentists page is kept out of search until you replace the placeholder names.

After going live, add the site to [Google Search Console](https://search.google.com/search-console) and submit the sitemap.

## Keep patient data private

Bookings, signatures and health notes are stored in `data/bookings.db` on your computer, or in your Turso database online. Back them up and keep them private. The file, the saved emails and `.env` are listed in `.gitignore`, so never force-add them.

## Link straight to the form

`/book?treatment=implant&clinic=city#form` opens the form with those choices made. The names are the `id` values in `shared/src/clinic.ts`.
