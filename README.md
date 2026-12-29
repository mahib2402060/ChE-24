# ClassHub CR

A live, mobile-first **Class Representative (CR)** app built with **React, TypeScript, Tailwind CSS v4, Supabase Realtime, PWA, and Capacitor Android**.

## Features
- **Home Dashboard**: Live **Current / Next Class**, pinned/urgent notice, next CT countdown with `UPDATED` alert badge, upcoming deadlines, and active class poll.
- **Notice Arena**: Searchable, category-filtered announcements with pinning and relative timestamps.
- **Class Routine**: Day-by-day timetable (Sun–Thu + Sat) with live `Live Now` highlight, rescheduled/cancelled alerts, and course notes.
- **CT Routine & Updates**: Date-sorted Class Tests with countdown badges, `UPDATED` / `POSTPONED` highlights, syllabus, room, marks, and CR update notes.
- **Resource Arena**: Course-filterable slides, notes, PDFs, books, videos, Drive links, and starter code.
- **Assignments & Deadlines**: Due-date countdowns, submission links, and private per-device completion checkboxes.
- **Faculty & Course Directory**: Course codes, credits, teacher emails (one-tap copy / `mailto:`), phone, room, and office hours.
- **Class Polls & Quick Links**: Live anonymous voting (one vote per device) plus quick links to WhatsApp/Messenger, Drive, Classroom, and Student Portal.
- **CR Admin Panel**: Protected login to post/edit/delete every section, rename the app/batch/semester live, and change the CR password.

## CR Admin Logins (2 Separate IDs)
- **CR 1 (Primary CR):** `cr1@classhub.app` / `ClassCR1@2026!`
- **CR 2 (Co-CR):** `cr2@classhub.app` / `ClassCR2@2026!`
> Each CR can sign in inside **More → CR Admin Login**, rename their display name (`CR 1` / `CR 2` → their real name), and change their own password. Every notice, class routine slot, CT update, resource, assignment, faculty entry, poll, quick link, and class setting automatically tracks who edited it, plus a live **Recent CR Edit History** log inside CR Admin.

## Local Development
```bash
npm install
npm run dev
```

Create `.env.local` with:
```env
VITE_SUPABASE_URL=https://uscffceqrkkiqizzrlbv.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=<your-publishable-key>
```

## Getting the Android APK (No Android Studio Required)
### Option 1: Instant Install on Android (Recommended for Classmates Today)
1. Open the live Vercel URL in Chrome on Android.
2. Tap **Install ClassHub App** (or Chrome menu `⋮` → **Add to Home screen / Install app**).
3. It runs full-screen with its own icon just like a native app and receives updates instantly.

### Option 2: Download an `.apk` via GitHub Actions
1. Push this repo to GitHub.
2. In your GitHub repo → **Settings → Secrets and variables → Actions**, add:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_PUBLISHABLE_KEY`
3. Open the **Actions** tab → **Build Android APK** → download **`ClassHub-CR-debug-apk`** (`.apk` file).

### Option 3: Package an `.apk` via PWABuilder
1. Go to https://www.pwabuilder.com
2. Paste your live `.vercel.app` URL and click **Start → Package For Stores → Android** to download a signed `.apk`.
