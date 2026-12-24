# CAMPUS QUEST — THE HUNT BEGINS HERE

Official Funday physical treasure hunt web application for **L J College of Computer Applications (LJCCA), Ahmedabad, Gujarat, India**.

Students scan a single common QR code on their smartphone, answer stage riddles, follow an interactive 2.5D isometric multi-floor college map, physically visit campus locations to find hidden paper chits, and submit the secret code on each chit to unlock the next stage.

---

## Architecture Overview

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, Framer Motion, Lucide Icons, React Router, TanStack Query.
- **Interactive Map**: Custom 2.5D SVG Isometric Map (`src/components/map/*`) with editable Ground Floor (`src/data/maps/groundFloor.ts`) and First Floor (`src/data/maps/firstFloor.ts`) configurations.
- **Backend**: Supabase PostgreSQL + Row Level Security (RLS) + 13 Supabase Edge Functions (`supabase/functions/*`) + Realtime safe leaderboard feed.
- **Security**:
  - Accepted question answers and hashed secret codes remain strictly server-side.
  - Player progress, stage unlocking, and elapsed times are computed atomically in PostgreSQL using server timestamps (`now()`).
  - Rate limiting (`attempt_logs`) prevents brute-forcing answers or chit codes.
  - Admin routes require a valid Supabase Auth JWT verified against `public.admin_users`.

---

## 1. Local Development Setup

```bash
npm install
cp .env.example .env
```

Fill in `.env`:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
VITE_APP_URL=https://your-production-domain.vercel.app
```

Start the Vite dev server:

```bash
npm run dev
```

---

## 2. Supabase Backend Setup

1. Create a new Supabase project at [supabase.com](https://supabase.com).
2. Link the project or open **SQL Editor** and run:
   - `supabase/migrations/20261223000000_campus_quest_schema.sql`
   - *(Optional dummy seed data for local testing)* `supabase/seed.sql` (also wired in `supabase/config.toml` for `npx supabase db reset`) — remember to click **Reset Event Data** in `/admin/settings` and replace dummy questions & codes before the real event!

   **Dummy Test Answers & Chit Codes (`supabase/seed.sql`)**:
   - Stage 1: Answer `library` → Chit Code `TEST-LIB-101`
   - Stage 2: Answer `ignou office` → Chit Code `TEST-IGN-202`
   - Stage 3: Answer `lab 18` → Chit Code `TEST-L18-303`
   - Stage 4: Answer `class 17` → Chit Code `TEST-C17-404`
3. Set the Edge Function secret pepper (recommended):
   ```bash
   npx supabase secrets set CODE_HASH_PEPPER="your-long-random-secret-pepper"
   ```
4. Deploy all Edge Functions:
   ```bash
   npx supabase functions deploy register-player
   npx supabase functions deploy get-game-state
   npx supabase functions deploy submit-answer
   npx supabase functions deploy verify-clue
   npx supabase functions deploy complete-hunt
   npx supabase functions deploy get-leaderboard
   npx supabase functions deploy admin-manage-students
   npx supabase functions deploy admin-manage-questions
   npx supabase functions deploy admin-manage-checkpoints
   npx supabase functions deploy admin-manage-stages
   npx supabase functions deploy admin-get-analytics
   npx supabase functions deploy admin-manage-settings
   npx supabase functions deploy admin-get-activity-logs
   ```

---

## 3. Provisioning Your Admin Account (No Public Sign-Up)

1. In the **Supabase Dashboard → Authentication → Users**, click **Add User** (Create new user) with your organizer email and strong password. Copy the created user's **UUID** (`auth.users.id`).
2. Open **Supabase SQL Editor** and insert that user into `public.admin_users`:
   ```sql
   INSERT INTO public.admin_users (auth_user_id, email, display_name, role)
   VALUES (
     'PASTE-AUTH-USER-UUID-HERE',
     'organizer@ljcca.edu.in',
     'LJCCA Event Lead',
     'super_admin'
   );
   ```
3. Sign in at `/admin/login`.

---

## 4. Customizing Campus Maps

- **Ground Floor** (`src/data/maps/groundFloor.ts`): Pre-configured with Library, Large Open Space, IGNOU Office, Central Staircase, the two consecutive 90-degree turns, Second Staircase, and Inner Corridor (`Lab 18`, `Lab 19`, `Staff Room`, `Class 15`, `Class 16`, `Class 17`).
- **First Floor** (`src/data/maps/firstFloor.ts`): Editable placeholder zones aligned directly above the Ground Floor staircases. Update room coordinates and names in `src/data/maps/firstFloor.ts` when finalized.

---

## 5. Deploying Frontend to Vercel

1. Push this repository to GitHub/GitLab.
2. Import the project in Vercel (`Framework Preset: Vite`).
3. Add environment variables in Vercel Project Settings:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_APP_URL` (your production `https://...vercel.app` URL)
4. Deploy. `vercel.json` handles SPA client-side routing automatically.
5. Open `/admin/settings` on your deployed production site to download the printable **Common Event QR Code (SVG)**.

---

## 6. Funday Event Readiness Checklist (Manual Verification)

- [ ] **QR Code**: Scan printed QR code with an Android and iOS phone and confirm it opens the production `VITE_APP_URL`.
- [ ] **Student Registration**: Register two test players simultaneously on two phones and confirm independent progress.
- [ ] **Stage Flow**: Answer Stage 1 correctly → confirm map reveals the checkpoint → verify wrong chit code is rejected → enter real chit code → confirm Stage 2 unlocks.
- [ ] **Refresh Safety**: Refresh the browser mid-stage and reopen the URL; verify session & stage progress restore cleanly.
- [ ] **Map Verification**: Test Floor Switcher (Ground ↔ First Floor), zoom, pan, and room labels on mobile.
- [ ] **Leaderboard**: Complete the hunt with a test account and verify rank & server-recorded elapsed time appear on `/leaderboard`.
- [ ] **Admin Reset**: Before event start, clear test players via `/admin/settings` → **Reset Event Data** (phrase: `RESET CAMPUS QUEST`).
- [ ] **Backup Plan**: Keep extra printed paper chits taped securely at each checkpoint and a printed master sheet of codes at the organizer desk.
