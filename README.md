# LegalSaathi AI

A free-to-run web app that helps people in Pakistan understand legal documents (contracts, rental agreements, court notices) in simple English and simple Urdu.

> **Preliminary information only, not legal advice.** LegalSaathi AI is not a lawyer and not a substitute for a qualified Pakistani lawyer. AI output can be wrong: always compare with the original document.

## What it does

- **Upload** PDF, DOCX, JPG or PNG (max 10 MB, drag and drop). Files go to your private folder in Supabase Storage.
- **Read the text**: PDF text with `unpdf`, Word with `mammoth`, photos with a Groq vision model (OCR).
- **Analyse**: overview, parties, key clauses (original text + simple English + simple Urdu + page), risks (HIGH / MEDIUM / LOW / NEEDS REVIEW) with a question for a lawyer, obligations, dates and deadlines, questions for a lawyer. The AI's JSON is validated with `zod`; on bad output it retries once and otherwise saves nothing.
- **Show in document**: every quoted clause links to the original text, which is highlighted in yellow.
- **English / Urdu** switch with right-to-left layout and the Noto Nastaliq Urdu font.
- **Listen**: Urdu / English voice playback with the browser's built-in speech.
- **Chat with a document**: answers use only that document, quote the clause and page, and say plainly when the document does not answer.
- **General Pakistan legal assistant** with a visible disclaimer, links to official sources, and rules against inventing laws or section numbers.
- **PDF report**: a print-ready report page; click *Save as PDF* (the browser renders Urdu correctly).
- **Dashboard and history** from your real data. **Delete** removes the stored file and all database rows.
- **Sign-in** with an emailed magic link (no passwords). Row Level Security means each account only ever sees its own data.

## How it costs $0

| Part | Service | Free plan |
|---|---|---|
| Website + API | **Vercel** Hobby | Next.js app and API routes. Hobby is for personal, non-commercial use. |
| Database, file storage, sign-in | **Supabase** Free | Postgres, Storage, Auth. Free projects pause after about a week without visits; open the dashboard and click *Restore* if that happens. |
| AI | **Groq** Free (console.groq.com) | Rate-limited: about 30 requests and 8,000 tokens per minute per model, and a daily cap. No card needed. |

Groq is **not** xAI's Grok. Groq is a company that runs open models (such as OpenAI's gpt-oss and Qwen) very fast, with a free tier.

### Honest limits of the free setup

- **Speed on long documents.** The free Groq plan allows only about 8,000 tokens per minute. Documents are sent in parts of about 6,000 characters, and the app waits when Groq says "try again in N seconds". A 2-page contract takes under a minute; a 10-page one can take a few minutes. Documents over about 36,000 characters are refused with a clear message.
- **Urdu OCR is weak.** Photos are read by `qwen/qwen3.8-27b`, a general vision model. English photos are usually read well. Urdu Nastaliq script is often misread (wrong or merged letters). The app warns about this, marks quotes it cannot find word-for-word as "Check against original", and shows the extracted text so you can check it. For Urdu, a DOCX or a text PDF is far more reliable than a photo.
- **Scanned PDFs** have no text layer. The app tells the user to upload photos or screenshots of the pages instead (one page per image).
- **Urdu voice** depends on the device. Many Android phones and Microsoft Edge have an Urdu voice; some Windows/Chrome setups do not, and the app says so.
- **PDF report** opens the browser's print window (choose *Save as PDF*). This keeps Urdu shaping perfect without paying for a PDF server.
- **Sign-in emails.** Supabase's built-in email sender only allows a few emails per hour and is meant for testing. For more users, add free SMTP (for example Brevo) in Supabase → Authentication → Emails → SMTP Settings.
- **Daily limit.** Each account gets 40 AI actions per day (`DAILY_AI_LIMIT`), so one person cannot use up the shared Groq quota.

## Setup (Windows, step by step)

You need: a free GitHub account (you have one), and to install **Node.js 22 LTS** from https://nodejs.org (accept the defaults). Then open **PowerShell** and check:

```powershell
node -v   # should print v22.x or newer
npm -v
```

### 1. Get the code

```powershell
cd $HOME\Documents
git clone https://github.com/Sidra-Tul-Muntaha2401/Legal_AI.git
cd Legal_AI
npm install
```

(No Git? Install it from https://git-scm.com, or on GitHub click *Code → Download ZIP*, unzip it and `cd` into the folder.)

### 2. Create the free Supabase project

1. Go to https://supabase.com, sign up (GitHub sign-in is easiest), and click **New project**. Pick a name, a strong database password (save it somewhere), and the region closest to Pakistan (for example *Mumbai* or *Singapore*). Wait about 2 minutes.
2. Left menu → **SQL Editor** → **New query**. Open `supabase/migrations/0001_init.sql` from this project in Notepad, copy everything, paste it in, and click **Run**. You should see "Success. No rows returned". This creates the tables, the security rules and the private `documents` storage bucket.
3. Left menu → **Project Settings** → **API Keys**: copy the **Publishable key** (starts with `sb_publishable_`). Then **Project Settings** → **Data API** (or the project's *Connect* button): copy the **Project URL** (`https://xxxx.supabase.co`).
4. Left menu → **Authentication** → **URL Configuration**:
   - **Site URL**: `http://localhost:3000` for now (change it to your Vercel address in step 6).
   - **Redirect URLs**: add `http://localhost:3000/**`.

Never use the `service_role` / secret key in this app. It is not needed.

### 3. Get a free Groq API key

1. Go to https://console.groq.com and sign up (no card needed).
2. Open https://console.groq.com/keys → **Create API Key** → copy it (starts with `gsk_`). You can only see it once.
3. Optional: check https://console.groq.com/docs/models. The defaults are `openai/gpt-oss-120b` (text) and `qwen/qwen3.8-27b` (photos). If Groq retires one, set `TEXT_MODEL` / `VISION_MODEL` to a current model.

### 4. Put the keys in `.env.local`

```powershell
Copy-Item .env.example .env.local
notepad .env.local
```

Fill in `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` and `GROQ_API_KEY`, then save. `.env.local` is ignored by Git, so your keys are never uploaded.

### 5. Run it on your computer

```powershell
npm run dev
```

Open http://localhost:3000 → **Open app** → enter your email → click the link in the email (open it in the same browser) → you are in. Try the files in the `samples` folder (all fictional):

- `employment-contract-en.pdf`, `rental-agreement-en.docx`: English
- `service-agreement-ur.docx`, `rental-agreement-ur.pdf`: Urdu
- `court-notice-ur.png`, `contract-ur.png`: Urdu photos (OCR)
- `scanned-notice-no-text.pdf`: shows the "scanned PDF" message

Stop the server with `Ctrl + C`.

### 6. Deploy for free on Vercel

1. Go to https://vercel.com and **sign up with GitHub** (choose the Hobby plan).
2. **Add New… → Project** → import `Legal_AI` (if it is not listed, click *Adjust GitHub App Permissions* and allow the repository).
3. Before clicking Deploy, open **Environment Variables** and add the same values as your `.env.local` (at least `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `GROQ_API_KEY`). Click **Deploy**.
4. Copy your site address (for example `https://legal-ai-xyz.vercel.app`). In Supabase → **Authentication → URL Configuration**, set **Site URL** to it and add `https://legal-ai-xyz.vercel.app/**` to **Redirect URLs** (keep the localhost one for local testing).
5. Open the site and sign in. Every `git push` to `main` redeploys automatically.

If you change an environment variable in Vercel, redeploy (Deployments → … → Redeploy) for it to take effect.

## Troubleshooting

| You see | Fix |
|---|---|
| "Sign-in is not set up yet" / "Supabase is not configured" | Supabase URL or key missing in `.env.local` (restart `npm run dev`) or in Vercel (redeploy). |
| "…make sure you ran supabase/migrations/0001_init.sql" | Run the SQL file in Supabase SQL Editor (step 2.2). Running it twice is safe. |
| Sign-in link opens localhost on your phone, or says invalid | Fix Site URL / Redirect URLs (step 2.4 / 6.4), request a new link and open it in the same browser. |
| "Too many emails were requested" | Supabase's test email sender limit. Wait, or set up free SMTP (see limits above). |
| "AI key missing" (top bar) | `GROQ_API_KEY` not set. |
| "Groq did not accept the model…" | Set `TEXT_MODEL` / `VISION_MODEL` to a model from console.groq.com/docs/models. |
| "The free Groq AI limit was reached…" | Wait a minute (per-minute limit) or until tomorrow (daily limit). |
| "This document is too long for the free plan" | Upload only the important pages, or raise `MAX_CHUNKS` (slower, may hit Vercel's 5-minute limit). |
| Supabase project "paused" | Supabase dashboard → your project → **Restore project**. |

## For developers

```powershell
npm run dev        # development server
npm test           # unit tests (Groq is mocked, no keys or network needed)
npm run lint
npm run typecheck
npm run build
```

Code map:

- `app/(app)/…` pages, `app/(print)/analysis/[id]/report` printable report, `app/login`, `app/auth/*` magic-link callback and sign-out.
- `app/api/…` route handlers (all run as the signed-in user, so Row Level Security applies).
- `lib/server/groq.ts` the only code that talks to Groq (retries, 429 handling, JSON repair, OCR).
- `lib/server/prompts.ts` all AI instructions. `lib/schemas.ts` zod schemas for every AI answer and request body.
- `lib/server/{documents,analysis,chat}.ts` business logic. `lib/server/extract.ts` PDF/DOCX reading and file-type checks.
- `proxy.ts` refreshes the session and sends signed-out visitors to `/login`.
- `supabase/migrations/0001_init.sql` tables, RLS policies, daily-limit function, private bucket.

Uploads go straight from the browser to Supabase Storage (`<user id>/<random>.<ext>`), then `POST /api/documents` reads the file. This avoids Vercel's 4.5 MB request-body limit.

## Licence notes

Noto Nastaliq Urdu font: SIL Open Font License (`public/fonts/OFL-LICENSE.txt`). Sample documents are fictional.
