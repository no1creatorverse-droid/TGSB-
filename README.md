# EduBridge Telangana

A React, TypeScript, Vite, Tailwind, Supabase, and Netlify foundation for the student registration and login module. This repository is new; the learning, exam, teacher, and admin workspaces have not yet been integrated.

## What is implemented

- Five-step student registration, 33 Telangana districts, course options by education category, password validation, guardian consent for minors, and a review screen.
- Supabase Auth email/password accounts, with mobile numbers mapped to a non-routable internal username. Mobile numbers are explicitly **not verified**.
- Database-generated, unique student IDs; a student-owned profile table with RLS; protected student ID, account status, verification, and sync fields.
- Private student photo uploads, constrained to JPG/PNG/WebP and 1.5 MB, with user-folder storage policies.
- Own-profile login/dashboard/update/logout and persisted Supabase sessions. Student profile changes are re-synchronized to Sheets.
- Netlify serverless registration synchronization and an idempotent Apps Script handler using the existing `Student_Registration` header names.
- Bilingual landing/login status labels, light/dark mode, responsive UI, Netlify SPA redirects, and terms/privacy pages.

No sample students, fake scores, fake auth, or false sync-success state are included.

## Before deploying

The Supabase project URL was supplied, but this session had no access to its dashboard, API keys, or live schema. **Do not run the migration on the existing project until its current `public.profiles` schema and policies have been inspected.** The migration intentionally aborts if a `profiles` table already exists rather than altering a table blindly. Adapt it additively after review, preserving existing records and policies.

1. Copy `.env.example` to `.env.local` for local development and set `VITE_SUPABASE_URL` plus the project's public anon key. These two values are browser-visible by design; RLS is the security boundary. Do not put a service-role key in any `VITE_` variable.
2. In Supabase Auth, enable password sign-in and disable email confirmation for the current mobile-only, no-OTP account design. The app maps a normalized mobile number to `91<mobile>@students.edubridge.invalid`; that is an internal login alias, not a real email address or proof of phone ownership. Sign-up cannot complete if email confirmation is on.
3. This mobile-only design cannot support secure password recovery without a verified recovery channel. The UI explains this and does not send pretend reset links. Add a verified email/mobile recovery flow before offering password resets or marking numbers verified.
4. Inspect the live database schema. If compatible, adapt and apply `supabase/migrations/202612190001_student_registration.sql` using the Supabase SQL editor or migration tooling. It creates a `profiles` table only when absent, installs RLS and private `student-photos` bucket policies, and assigns IDs on the database side.
5. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` as Netlify build environment variables. Add `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` to Netlify function runtime variables. Keep the service-role key server-only.
6. For a real student photo upload and RLS test, configure the private bucket and policies from the reviewed migration. Never change that bucket to public.

## Google Sheets setup

The application never calls the Google Sheets connector from the browser. The Netlify function derives the signed-in user from their Supabase access token, reads only that user's persisted profile, and sends the allowed registration columns to Apps Script. Passwords and access tokens are not sent to Sheets.

1. Open the existing spreadsheet and create/open an Apps Script project. Paste `google-apps-script/Code.gs`.
2. In Apps Script **Project Settings → Script Properties**, add `SPREADSHEET_ID` with `1px6x0zIz1FVZ2A8o4LnsesFVU-X42t5jeLd_zt7smb0` and `SHEETS_SHARED_SECRET` with a newly generated, high-entropy secret.
3. Deploy as a Web App, executing as the spreadsheet owner. The endpoint must be reachable by Netlify; the shared secret is checked server-side. Copy the deployment `/exec` URL.
4. Configure Netlify function variables `GOOGLE_APPS_SCRIPT_URL` and `GOOGLE_APPS_SCRIPT_SHARED_SECRET` with the deployment URL and the same secret. Do not add either as a browser `VITE_` variable.
5. The script accepts only `Student_Registration`, checks the existing expected columns, and upserts by `Student_ID`. If the tab is missing or its headers differ, the write fails rather than creating or renaming tabs. The app reports pending/failed unless Apps Script confirms a successful write.

The Apps Script web app is publicly reachable when deployed with anonymous access; protect it with a strong secret, restrict sharing of the spreadsheet, rotate the secret if exposed, and consider a Google Sheets API service-account deployment if stronger endpoint authentication is required.

## Authentication limitation

Supabase Auth supports email/password or phone/OTP flows. The requested mobile + password with no OTP and no email identity is not a native verified-phone flow. This starter uses Supabase's password auth with a reserved `.invalid` alias and never labels the phone verified. It provides account authentication but not phone ownership proof or recovery. A verified email identity or an independently secured custom auth/recovery backend is required for password reset.

## Run and build

```sh
npm install
npm run dev
npm test
npm run build
```

`npm test` exercises the server-side Sheets function's authorization, pending configuration, authenticated profile lookup, and permitted payload shape. `npm run build` type-checks and builds the SPA. Live registration, login, photo storage, Sheets sync, duplicate-mobile, and cross-student RLS tests require the project secrets and a reviewed/applied schema migration; they were not run in this session.
