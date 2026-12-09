# Scanqivo Web — Download & Admin Portal

Companion web portal for **Scanqivo**:
- **`/`** — Public Android APK Download Page (automatically resolves the latest `.apk` asset from GitHub Releases and renders a scannable QR code).
- **`/login`** — Sign in with a Scanqivo account:
  - Normal users see only their name on the portal.
  - Admin accounts (`isAdmin: true` in Firestore `users/{uid}`) unlock `/admin`.
- **`/admin`** — Protected User Management Console backed by Next.js server API routes (`firebase-admin` + Supabase `service_role`):
  - Add, edit, approve/decline Stock Manager access, set product limits (fixed cap or unlimited), suspend/reactivate, and permanently eliminate accounts (Firebase Auth + recursive Firestore purge + Supabase Storage folder cleanup).

## Local Setup

1. Copy `.env.example` to `.env.local` and fill in your credentials:
   - `NEXT_PUBLIC_FIREBASE_*` (same Firebase Web config as Scanqivo mobile `.env`)
   - `FIREBASE_SERVICE_ACCOUNT_PATH=./scanqivo-firebase-adminsdk-....json` *(or `FIREBASE_SERVICE_ACCOUNT_KEY=` with single-line/base64 JSON from **Firebase Console → Project Settings → Service Accounts → Generate new private key**)*
   - `SUPABASE_URL` & `SUPABASE_SERVICE_ROLE_KEY` (from **Supabase Dashboard → Project Settings → API** for image cleanup on Eliminate)
2. Ensure your admin user document (`users/{your_uid}`) in Firestore has `isAdmin: true` (boolean).
3. Start the dev server:
   ```bash
   npm install
   npm run dev
   ```
