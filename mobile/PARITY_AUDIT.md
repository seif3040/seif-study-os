# Current website to Android parity audit

Compared the current GitHub `main` website routes in `client/src/App.tsx` (commit `919b2a9495b2a1d7785ef608b09b7a8bb7b8016d`) against the Android routes in `mobile/app`. The local checkout is 167 commits behind its cached `origin/main`, so its website files are not the current website. The authenticated browser and a physical Android device were unavailable for visual QA.

| Current website route | Android route | Status |
| --- | --- | --- |
| Welcome (`/`) | tabs/index | Greeting and daily/Friday recap, quick navigation; resume and weekly planning remain |
| Today (`/today`) | today | Tasks, progress, countdown, next exam, due reviews; other current panels remain |
| Search (`/search`) | search | Subject, lesson, task, exam and chat results; deep links remain |
| Backlog (`/backlog`) | backlog | Partial: lesson list, subject filter, time budget, complete/mark; calendar free-time placement remains |
| Study plan (`/study-plan`) | plan | Partial: subject/chapter choice, create and edit, lesson progress/review/reopen, backlog marking |
| Lesson journey (`/study-plan/lesson/:id`) | lesson/[id] | Lesson status, notes, homework, related exams and chapter progress; contextual video and mistake links remain |
| Lesson sources (`/lesson-sources`) | lesson-sources | New native CRUD route, requires device QA |
| Calendar, tasks, daily (`/calendar`) | calendar, tabs/tasks | Partial list and task CRUD; no full planner |
| Study studio (`/study-video`) | video, tabs/focus | Partial video and timer; not the current studio |
| Study library, homework, mistakes, year review | study-library | Partial: books, book homework, essay mistakes, review schedule; online homework, detailed book progress and mistakes practice remain |
| Assessments (`/assessments`) | assessments | Subject/unit list, status filters, complete/backlog actions; device QA remains |
| Exams (`/exams`) | exams-flashcards | Partial: create, attempt score, archive and flashcards |
| Exam prep (`/exams/prep/:id`) | none | Missing |
| Notebooks (`/notebooks`) | notebooks | Partial native features; needs current web comparison |
| Quran (`/quran`) | none | Missing |
| Analytics (`/analytics`) | insights | Partial overview |
| Rewards (`/rewards`) | rewards | Partial catalog/purchase |
| Coins (`/coins`) | coins | New native balance and ledger route, requires device QA |
| Settings (`/settings`) | none | Missing |

The original mobile shell also has routes for habits/goals, achievements, assistant and study hub. Some of these are no longer independent website routes and need to be reconciled with the current navigation. This is not page-by-page parity yet.

Implemented locally in this pass: Welcome recap, Today overview and tasks, cross-workspace search, task editing/deletion, explicit subject/chapter selection, habit/goal editing/deletion, exam attempt entry and deck selection, lesson sources and Coins screens. The changed TSX files parse and `git diff --check` passes. Full typecheck/build cannot run locally because the Expo package store is missing dependencies; the branch adds a CI check. Before calling the native app complete, validate each current page interaction and layout, run CI, and test an Android build on a device.
