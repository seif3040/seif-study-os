# Current website to Android parity audit

Compared the current GitHub `main` website routes in `client/src/App.tsx` (commit `c2da1a6869d63c3027458b1d5b53cc1f26ae48d5`) against the Android routes in `mobile/app`. The local checkout is 167 commits behind its cached `origin/main`, so its website files are not the current website. The authenticated browser and a physical Android device were unavailable for visual QA.

| Current website route | Android route | Status |
| --- | --- | --- |
| Welcome (`/`) | tabs/index | Greeting and daily/Friday recap, quick navigation; Today now includes resume and weekly effort planning |
| Today (`/today`) | today | Tasks, progress, countdown, next exam, due reviews, resume card, and weekly plan; Quran, notices, prayers, assessment/year-review panels remain |
| Search (`/search`) | search | Subject, lesson, task and exam results open their corresponding native routes; chat opens the assistant |
| Backlog (`/backlog`) | backlog | Lesson list, subject filter, time budget and first available free slot scheduling around today’s weekly classes; does not distribute several lessons across the whole week |
| Study plan (`/study-plan`) | plan | Partial: subject/chapter choice, create and edit, lesson progress/review/reopen, backlog marking |
| Lesson journey (`/study-plan/lesson/:id`) | lesson/[id] | Lesson status, notes, homework, related exams and chapter progress; contextual video launch and mistake review links added |
| Lesson sources (`/lesson-sources`) | lesson-sources | New native CRUD route, requires device QA |
| Calendar, tasks, daily (`/calendar`) | calendar, tabs/tasks | Month grid, selected-day schedule, event creation, recurring weekly classes and scheduled review entries |
| Study studio (`/study-video`) | video, tabs/focus | Partial: external video sessions, session notes/history and focus timer; no unified studio or local-file playback |
| Study library, homework, mistakes, year review | study-library | Partial: books, book homework, essay mistakes, review schedule; online homework, detailed book progress and mistakes practice remain |
| Assessments (`/assessments`) | assessments | Subject/unit list, status filters, complete/backlog actions; device QA remains |
| Exams (`/exams`) | exams-flashcards | Partial: create, attempt score, archive and flashcards |
| Exam prep (`/exams/prep/:id`) | exam-prep/[id] | Readiness, linked lessons and mistake practice; open from each exam; device QA remains |
| Notebooks (`/notebooks`) | notebooks | Partial native features; needs current web comparison |
| Quran (`/quran`) | quran | Surah search/list, reciter selection and external audio playback; no in-app player or translation |
| Analytics (`/analytics`) | insights | Partial overview |
| Rewards (`/rewards`) | rewards | Partial catalog/purchase |
| Coins (`/coins`) | coins | Balance and ledger route; device QA remains |
| Settings (`/settings`) | settings | Local focus duration preference, wired to the focus timer, and sign out; does not cover website account/theme controls |


The original mobile shell also has routes for habits/goals, achievements, assistant and study hub. Some of these are no longer independent website routes and need to be reconciled with the current navigation. This is not page-by-page parity yet.

Implemented in this pass: Welcome recap, Today overview and tasks, cross-workspace search, task editing/deletion, explicit subject/chapter selection, habit/goal editing/deletion, exam attempt entry and deck selection, lesson sources and Coins screens, exam preparation, Quran audio access, focus duration settings, a fuller video-study session flow, a month-grid calendar with weekly classes/reviews, direct search deep links, contextual lesson video/mistakes navigation, backlog scheduling into today’s free slot, and Today resume/weekly-effort controls. The changed TSX files parse and `git diff --check` passes. Full typecheck/build cannot run locally because the Expo package store is missing dependencies; the branch adds a CI check. Before calling the native app complete, validate each current page interaction and layout, run CI, and test an Android build on a device.

## Follow-up porting pass

- Study studio: local video selection and in-app playback, with a focus timer and break controls on the same route. External video sessions remain separate from local media history.
- Study library: online homework creation, per-lesson book completion, and mistake answers revealed on demand before marking.
- Quran: in-app audio controls and English verse translation loaded for the chosen surah.
- Analytics and rewards: per-subject metrics, purchase history, and reward creation/visibility for admins.
- Settings: editable sign-in email, server backup creation/export/restore preview, and independent account creation for admins. Light, dark and system appearance controls now update native screen palettes.
- Notebooks: compared with current website, added notebook switching, explanation, source size checks and quiz creation.
- Android hardware QA cannot be claimed without a connected device or emulator.

- Exam comparison: native create now accepts subject, linked lessons and a scheduled date; edit can change title and date; attempt entry accepts difficulty, date and missed topics. Website also has bulk result imports. Native creation now supports weekly recurrence and during-class scheduling. Notebook quiz creation is now available in the native Notebook route. Preparation navigation exists but requires Android device QA.
