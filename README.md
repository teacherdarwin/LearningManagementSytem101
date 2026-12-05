# MMSU VLE — static build (HTML + CSS + JSON)

A no-build, no-server copy of the MMSU Virtual Learning Environment
(<https://mvle4.mmsu.edu.ph/my/>). Everything is plain files:

```
index.html            the whole app shell
assets/styles.css     all styling (hand-written, no framework)
assets/app-store.js   data layer: reads data/db.json, saves to localStorage
assets/app.js         hash router and every screen
assets/mmsu-logo.png  MMSU logo
data/db.json          the database (users, courses, activities, grades…)
.nojekyll             tells GitHub Pages to serve the files as-is
```

There is nothing to install, compile or configure. Upload the contents of this
folder to a repository and it runs on GitHub Pages.

## Publish on GitHub Pages

1. Create an empty repository on github.com (for example `mmsu-vle`).
2. Upload the **contents of this folder** (not the folder itself) — drag them
   into **Add file → Upload files**, then commit.
3. Repository **Settings → Pages** → *Source*: **Deploy from a branch**,
   *Branch*: **main**, *Folder*: **/ (root)** → **Save**.
4. Wait a minute; the site appears at `https://<your-username>.github.io/mmsu-vle/`.

If you upload the parent repository instead, the site already sits in `docs/`,
so choose *Folder*: **/docs** in step 3.

## Preview locally

Browsers block `fetch()` of a local JSON file over `file://`, so serve the
folder over HTTP:

```bash
cd docs
python3 -m http.server 8000     # then open http://localhost:8000
```

## Demo accounts — password `mmsu2026`

| Role | Username | Notes |
| --- | --- | --- |
| Student | `2021-00123` | Juan Dela Cruz, enrolled in CS 101, IT 210, GE 105 |
| Student | `2021-00456` | Ana Reyes |
| Teacher | `jomar.aquino` | CS 101, IT 210 (editing teacher) |
| Teacher | `lorna.bautista` | GE 105, ED 201 |
| Administrator | `admin` | Maria Santos — full site administration |

Enrolment keys: `CS101`, `IT210`, `GE105`, `ED201`.

## What works

- Login, logout, lost-password request, cookies notice, data-retention summary.
- Dashboard with course overview, progress bars, timeline and announcements.
- Course catalogue with search, self-enrolment by key, categories.
- Course home with sections, activities, **Turn editing on** (add topics, add
  activities, hide/show, reorder, delete), participants, gradebook, settings.
- Assignments: submit online text, resubmit, teacher grading with feedback and
  notifications.
- Quizzes: timed attempt (limit comes from the activity JSON), instant marking
  of multiple choice, true/false and short answers, attempt review and scores.
- Forums: announcements and discussions, start a thread, reply, post counts.
- Pages and URL resources, completion tracking.
- Gradebook: student report per course, grader report for teachers with inline
  score entry, and the MMSU transmutation table (1.00–5.00).
- Calendar (month grid + upcoming list, add events), messages between course
  participants, notifications, profile editing, password change.
- Site administration: overview statistics, users (add / role / suspend / reset
  password / delete), courses and categories, enrolments, site settings, logs.
- Help, support, privacy and 404 pages.

## How the "database" works

`data/db.json` holds 18 arrays: `users`, `categories`, `courses`,
`enrollments`, `sections`, `activities`, `submissions`, `quiz_questions`,
`quiz_attempts`, `forum_discussions`, `forum_posts`, `grades`, `events`,
`messages`, `notifications`, `completion`, `logs`, `settings`.

- Read once at start-up, then kept in memory.
- Every change is written to `localStorage` under `mmsu-vle:db:v1`, so
  submissions, posts, grades and messages survive a reload.
- **Reset demo data** (Profile or Site administration) or clearing browser
  storage restores the original JSON.
- You can edit `db.json` directly with any text editor and commit the change.

JSON columns (`activities.config`, `quiz_questions.options` / `answer`,
`quiz_attempts.answers`) are stored as strings and parsed on read, matching the
hosted version of this project.

## Limitations of a static copy

- **No real authentication.** Passwords in `db.json` are plain text and checked
  in the browser. Never put real accounts or personal data in this repository.
- **No shared state.** Two visitors each have their own localStorage copy; a
  submission by one student is not visible to the teacher on another device.
- **No file uploads.** Assignments save the file name and the online text only.
- **No email.** Password resets write a notification instead of sending mail.
- **The quiz timer is client-side** and can be bypassed by editing the JSON.

For real multi-user data, use the Next.js version in the parent repository with
Google Sheets or a Postgres database.
