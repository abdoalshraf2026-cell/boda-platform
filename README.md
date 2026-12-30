# BODA SOFTWARE SOLUTIONS — learning platform

An Arabic-first e-learning platform: courses built from sections and ordered lessons, video lessons
with progress tracking, quizzes, certificates, learning paths, a projects catalogue and a community,
all run from an admin panel that works on a phone.

**Live site:** https://boda-platform.vercel.app

منصة تعليمية عربية كاملة: كورسات مقسمة أقسام ودروس مرتبة، فيديوهات، اختبارات، شهادات، مسارات تعليمية،
مشاريع، ومجتمع، مع لوحة إدارة كاملة تشتغل من الموبايل.

![Home](docs/screenshots/01-home.png)

## What it does

- **Courses** with sections and lessons that carry an explicit order, enforced by a unique constraint
  per section. Lessons can be free previews, and every course can be free or paid.
- **Video lessons.** Upload a video from the browser (with upload progress) or attach a link: an
  MP4/WebM plays in the player, a YouTube or Vimeo link renders as an embed. Playback goes through a
  route handler with HTTP range support, so seeking works and the video is not downloadable by
  someone who is not enrolled.
- **Progress that survives a refresh.** Resume position per lesson, mark complete, per-course
  percentage, and a "continue where you stopped" on the dashboard.
- **Quizzes** built by the admin with multiple-choice questions, points, a pass mark and an attempt
  limit. Grading happens on the server, and the student sees which answers were wrong.
- **Certificates.** Issued automatically when a course is complete and its quiz is passed, with a
  unique serial, a public page per certificate and a print-to-PDF A4 sheet.
- **Learning paths.** Ordered groups of courses ("start here, then this"), each with its own page and
  an admin editor, so a student always knows the next step.
- **Projects catalogue** by track, with full project pages and admin CRUD.
- **Community.** Posts, replies, reporting, and admin moderation (hide, pin, delete, resolve).
- **Points, levels, badges, leaderboard** and an achievements page, driven by lesson, course and quiz
  activity.
- **Reviews** on courses, gated to enrolled students.
- **Notifications** (bell with unread count, list, mark read) generated on certificates, new content
  and replies, respecting each student's preferences.
- **Admin panel**: students (with per-student progress, certificates and quiz results), courses,
  sections, lessons, quizzes, paths, projects, media library, reviews, paid-access requests,
  announcements, FAQ, contact messages, community moderation, and appearance/home-page settings.
- **Arabic RTL by default with an English toggle**, editable home sections and banners.

![Courses](docs/screenshots/02-courses.png)
![Course page](docs/screenshots/03-course-detail.png)
![Learning paths](docs/screenshots/04-paths.png)

## Stack

| Layer | What I used |
| --- | --- |
| Framework | Next.js 15 (App Router), React 19, TypeScript |
| Styling | Tailwind CSS 3, custom design tokens, RTL layout |
| Database | PostgreSQL with Prisma 6 (36 models) |
| Auth | My own: scrypt password hashes, random session tokens stored as SHA-256 hashes, httpOnly cookie, roles, email-verification and password-reset tokens, rate limiting |
| Storage | One storage interface with two drivers: local disk in development, Vercel Blob in production (`STORAGE_DRIVER`) |
| Images | `sharp` for resizing/optimising uploads, generated Open Graph images |
| PWA | `src/app/manifest.ts` and `public/sw.js`: installable, with an offline page |

## Run it locally

You need Node 20+ (tested on Node 22) and a PostgreSQL database (Neon, Supabase or a local one).

```bash
npm install
cp .env.example .env      # then set DATABASE_URL, ADMIN_EMAIL and ADMIN_PASSWORD
npm run db:push           # creates the tables
npm run db:seed           # admin account, categories and the starting content
npm run dev               # http://localhost:3000
```

Production: `npm run build && npm start`.

`STORAGE_DRIVER=local` writes uploads to `./storage`; set `STORAGE_DRIVER=blob` and
`BLOB_READ_WRITE_TOKEN` on Vercel. Every variable is documented in `.env.example`, and nothing in the
repo is a real secret.

### This repo is code only

Media lives in the database and in blob storage, not in git, so a fresh clone starts without the
uploaded lecture video and without most uploaded images. One lesson therefore has no video until you
upload one or attach a link in the admin panel. That is how the repo is meant to be: source code,
content seed and schema, no media payloads.

### Paid courses

A course has a price (`priceCents`, `0` means free). Payment is a wallet transfer that the student
makes outside the site and then claims on the buy page; the claim only records a request and notifies
the admins, and unlocking the course is a manual admin action. There is no payment gateway wired in,
and I would not describe it as one.

## What I built

Everything in this repo:

- The Prisma schema for the whole platform (users, profiles, sessions, courses, sections, lessons,
  videos, media, enrollments, progress, notes, favourites, quizzes and questions, certificates,
  learning paths, projects, community posts and moderation, reviews, notifications, points, access
  requests, announcements, FAQ, settings).
- Auth and access control: scrypt hashing, hashed session tokens, role checks on every admin route and
  admin API, and the rule that a student cannot stream a video or open a lesson they are not enrolled
  in.
- The storage abstraction with the local and Vercel Blob drivers, and the video streaming route with
  range support.
- The admin panel, including the per-student page that puts a student's courses, progress, last
  activity, certificates and quiz results in one place.
- Certificates: issuance on completion plus quiz pass, the serial, the public page and the printable
  A4 sheet.
- Learning paths and their ordering.
- The bilingual Arabic/English layer with RTL and the editable home page.
- The seed script and the content model behind it.

## Notes

- Arabic is the default locale; the English toggle is a cookie, not a URL prefix.
- Password recovery works through admin-issued single-use links (plus email tokens when SMTP is
  configured).
- Everything the site teaches is content I wrote for it; the platform itself is the code here.
