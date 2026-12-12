# CineAI Studio

An AI filmmaking SaaS starter: story planning, storyboard, character bible, image/video provider adapters, Supabase schema, and a responsive website designed for later Android packaging.

## What works in this starter

- Responsive CineAI Studio dashboard and navigation.
- AI film-plan endpoint using Gemini REST API.
- JSON schema validation for film plans.
- fal.ai asynchronous image and image-to-video job submission.
- fal.ai job status/result endpoint.
- Supabase schema with per-user row-level security policies.
- Capacitor configuration for a future Android build.
- FFmpeg concat script starter.

## What is intentionally not represented as finished

- Supabase login UI and cloud project CRUD still need to be connected.
- The current dashboard is a frontend foundation; demo project cards are illustrative, not persisted user data.
- Image/video jobs are submitted to fal.ai, but the UI does not yet poll and display completed media.
- Audio generation is not enabled. Add a licensed TTS/audio provider and implement its adapter.
- MP4 export requires downloaded/accessible source clips and a deployed or local FFmpeg worker.
- Credit reservations, payment checkout, webhook signature verification, and production moderation must be implemented before selling subscriptions.
- Provider model IDs and input schemas can change. Verify the selected fal.ai model documentation before production.

## Requirements

- Node.js 20.9+
- npm
- Supabase project (optional for current local UI; required for accounts and persistence)
- Gemini API key (required for story generation)
- fal.ai API key (required for image/video generation)

## Run on Windows

1. Install Node.js LTS from https://nodejs.org/
2. Extract this folder.
3. Open PowerShell in the extracted `cineai-studio` folder.
4. Run:

```powershell
npm install
Copy-Item .env.example .env.local
```

5. Open `.env.local` in Notepad or VS Code and add your API keys.
6. Start the app:

```powershell
npm run dev
```

7. Open http://localhost:3000

Without API keys, the dashboard still loads. Generation endpoints return a configuration error instead of pretending that generation succeeded.

## Supabase setup

1. Create a Supabase project.
2. Open SQL Editor.
3. Run `supabase/schema.sql`.
4. Copy the Project URL and anon/publishable key into `.env.local`.
5. Never expose the service-role key to the browser.

The SQL enables row-level security. Review policies and add server-side authorization checks before production.

## Gemini

Create a key in Google AI Studio: https://aistudio.google.com/app/apikey

Set:
- `GEMINI_API_KEY`
- `GEMINI_MODEL` (default: `gemini-2.5-flash`)

The director endpoint is `POST /api/director`.

Example body:

```json
{
  "prompt": "A cartographer finds a hidden city under the desert.",
  "genre": "Adventure",
  "style": "Cinematic realism",
  "language": "English",
  "shotCount": 8
}
```

## fal.ai

Create an API key at https://fal.ai/ and set `FAL_KEY`.

Set `FAL_IMAGE_MODEL` and `FAL_VIDEO_MODEL` to model IDs you have verified and are authorized to use. The default image-to-video model may require a specific image URL and input fields; check the model's current API schema.

Endpoints:
- `POST /api/generate/image`
- `POST /api/generate/video`
- `POST /api/generate/status`

Do not expose `FAL_KEY` to client-side code. Add per-user authentication, usage limits and credit checks before enabling these endpoints publicly.

## Android packaging

This project is configured for Capacitor, but the current Next.js app uses server routes. A production Android app should either:
- use a hosted web app inside Capacitor with a secure remote backend, or
- build a separate static-exportable mobile frontend that calls the hosted backend.

For the simplest first release, deploy the web app and package a mobile shell that points to the deployed app. Install Android Studio, then configure Capacitor's server URL and native permissions before building.

## Production checklist

- Add Supabase SSR authentication and middleware.
- Protect all generation endpoints with verified user sessions.
- Add per-user quotas and atomic credit reservation/refund RPCs.
- Verify provider webhooks.
- Add job polling and persistent job records.
- Store outputs in private object storage and issue signed URLs.
- Add moderation, abuse prevention, file validation and retention/deletion controls.
- Add payment provider integration and refund handling.
- Run `npm run build` and test on desktop and mobile.
- Review provider terms, commercial rights, privacy, taxes and consumer disclosures.

## Budget discipline

Start with free development tiers and use a small, prepaid API test budget. Never enable unrestricted generation for anonymous visitors. Set spending alerts and per-user limits with your AI providers.
