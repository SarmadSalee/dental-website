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

Next.js, React and TypeScript for the site. Node.js, Express and SQLite for the API.

| Folder | What is in it |
|---|---|
| `site` | The website and booking pages |
| `api` | Bookings, payments, calendar and emails |
| `shared` | Clinic details, prices, terms and validation rules used by both |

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

It starts in test mode: no money is taken, and emails are saved as `.eml` files in `api/outbox` instead of being sent.

| Command | What it does |
|---|---|
| `npm run dev` | Runs the site and API while you work on them |
| `npm test` | Checks the booking rules |
| `npm run build` | Checks the code and builds the site |
| `npm start` | Runs the built site and API |

## Make it yours

1. `shared/src/clinic.ts`: name, phone, email, addresses, hours, prices, consultation fee and call times. Set `photo` to show a real picture of the clinic in place of the drawing.
2. `shared/src/site.ts`: the text of the website. The dentists are placeholders, and `standards` should list only what the clinic really does. Reviews stay hidden until you add real ones. Have a dentist check the guides and treatment pages.
3. `shared/src/terms.ts`: sample terms. Have a lawyer review them, and change `termsVersion` when the wording changes.
4. `site/app/globals.css`: colours, at the top of the file.

## Settings

Copy `.env.example` to `.env`, fill in what you need, and restart the site.

| Setting | What it is for |
|---|---|
| `CALENDLY_TOKEN`, `CALENDLY_EVENT` | Your Calendly access token and booking link. The token needs `users:read`, `event_types:read` and `scheduled_events:write`. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | Sending email |
| `CLINIC_EMAIL` | The clinic's inbox for new bookings |
| `SAFEPAY_ENV`, `SAFEPAY_PUBLIC_KEY`, `SAFEPAY_SECRET_KEY` | Card payments. Start with `sandbox`, make one full test payment, then use `production`. |
| `BANK_NAME`, `BANK_TITLE`, `BANK_IBAN` | Bank transfer |
| `PUBLIC_URL`, `MAIN_SITE_URL` | The https address of the site when it is live. Search results and share previews use it, so set it before `npm run build`. |
| `GOOGLE_SITE_VERIFICATION` | The code from Google Search Console that proves the site is yours |

## Put it online

The site needs a server that keeps its disk, such as a VPS, because bookings are stored in a file. Run `npm run build`, then `npm start`. The website runs on port 3001 behind your https proxy, and the API listens only on the same machine.

On a public address, test payments are off, and the API refuses to start without email and a way to take payment.

## Search engines and sharing

Each page has its own title, description, share image and structured data, made from the files in `shared/src`. The sitemap is at `/sitemap.xml`. Example phone numbers, emails and addresses are left out of the structured data, and the dentists page is kept out of search until you replace the placeholder names.

After going live, add the site to [Google Search Console](https://search.google.com/search-console) and submit the sitemap.

## Keep patient data private

Bookings, signatures and health notes are stored in `api/data/bookings.db`. Back that file up and keep it private. It, the saved emails and `.env` are listed in `.gitignore`, so never force-add them.

## Link straight to the form

`/book?treatment=implant&clinic=city#form` opens the form with those choices made. The names are the `id` values in `shared/src/clinic.ts`.
