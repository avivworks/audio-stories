# Runbook

How to run the pilot and keep it healthy. Commands assume the repository root.

## Local development

1. Start a Docker engine (OrbStack, Docker Desktop or Colima), then `supabase start`.
2. Write `.env.local` from `supabase status` (see `.env.example` for every variable).
3. `npm run dev`. Without AI keys, run `AI_PROVIDERS=fixture npm run dev` to use canned stories and silent audio.
4. Local emails (invites, sign-in links) arrive in Mailpit: http://127.0.0.1:54324.

## Deploying the pilot

Not done yet: it needs the Product Owner's Vercel and Supabase accounts and approval of their costs.

1. **Supabase project.** Create one project for the pilot on a paid tier (free projects pause after a week of inactivity). Region close to Israel.
2. **Schema.** `supabase link --project-ref <ref>` then `supabase db push` applies every migration in `supabase/migrations/`.
3. **Auth settings** (dashboard → Authentication):
   - Disable public sign-ups; keep the email provider enabled.
   - Site URL = the Vercel production URL; add it to redirect URLs.
   - Paste the templates from `supabase/templates/` into the Invite and Magic Link email templates (they link to `/auth/confirm` with a token hash).
   - Configure custom SMTP for real email delivery; set the invite link lifetime (e.g. 24 hours).
4. **Vercel project.** Import the repository and set environment variables: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `JOB_RUNNER_SECRET` (a long random string), `APP_URL` (the production address; the app wakes its job runner there), `ANTHROPIC_API_KEY`, `OPENAI_API_KEY` (only if a model setting uses OpenAI), `STORY_WRITER_MODEL` and `STORY_REVIEWER_MODEL` (optional; default to Claude Opus 5.5 writing and Claude Sonnet 5.5 reviewing, see `.env.example`), `ELEVENLABS_API_KEY`, `GOOGLE_APPLICATION_CREDENTIALS` (or the credentials JSON in a secret, per Vercel's Google Cloud guidance), `NARRATION_VOICE_EN`, `NARRATION_VOICE_HE`. Never set `AI_PROVIDERS` in production.
5. **Job sweep.** In the Supabase SQL editor, store the runner's address and secret in Vault:
   ```sql
   select vault.create_secret('https://<your-app>/api/jobs/run', 'job_runner_url');
   select vault.create_secret('<JOB_RUNNER_SECRET value>', 'job_runner_secret');
   ```
   The `job-sweep` cron job (every minute) then calls the runner whenever jobs are due.
6. **Operator.** Invite yourself as operator:
   `node --env-file=.env.production.local --experimental-strip-types scripts/invite-parent.ts you@example.com --operator`

## Before recruiting families

1. Run the narration benchmark (`docs/research/narration-benchmark.md`) with children and set `NARRATION_VOICE_EN` / `NARRATION_VOICE_HE`.
2. Run `npm run eval` and check the report (`docs/EVALUATION.md`).
3. Publish at least one English baseline story (Operator → Baseline stories warns until one exists).

## Running the pilot

- **Invite a parent:** `scripts/invite-parent.ts <email>` (see above). Public sign-up is disabled.
- **Tag families:** Operator → Families. Tags are optional (existing device user; English or Hebrew cohort).
- **Metrics:** Operator → Metrics shows each demand question by cohort and device-owner tag. Download the metrics or the raw events as CSV. Report the English cohort separately (see "Pilot Market vs Product Market" in the plan).

## When something goes wrong

- **A story is stuck "Writing…" or "Recording…".** Jobs retry automatically (30 s, 60 s, 120 s…, four attempts). Inspect them:
  ```sql
  select id, kind, state, attempts, run_after, last_error from jobs where state <> 'succeeded' order by created_at desc;
  ```
  To force an immediate retry: `update jobs set run_after = now() where id = <id>;`. A job left `running` after a crash is reclaimed when its 5-minute lease expires, and gives up after its attempt limit.
- **Generation failed.** The parent sees the reason and a "Try again" button. Repeated rule or review failures usually mean the parent's inputs conflict with the rules; check the failure reasons on the version.
- **Narration failed.** The parent sees which parts failed and can retry or upload an MP3 for those parts.
- **A provider is down.** Generation and narration jobs wait and retry; nothing reaches the child unapproved or half-narrated.

- **Checking model calls.** Every writer and reviewer call logs one `llm_call` line (in the Vercel function logs) with the requested and served model, outcome (`ok`, `refused`, `truncated`, `error`), refusal category, tokens and duration. No story text is logged.

## Known limitations

- Recording uploads accept MP3 only (many phones record M4A; convert first).
- Child mode needs an internet connection; there is no offline playback (deferred to the dedicated device).
- Parent screens are English only.
- Pick-mention checks match whole option labels; English plurals and Hebrew inflections other than attached prefixes are not caught. The safety review and parent approval remain the backstop.
- A generation with one automatic regeneration makes up to four model calls in one job. Each job must finish 15 seconds before the route's 300-second limit: calls are cut off at that deadline, and when too little time is left for the automatic rewrite, the job is handed back and re-run with a fresh time budget.
- Signed audio links last one hour; the player fetches fresh ones once if a link expires mid-story.
