# Current website to Android parity audit

Compared the current GitHub `main` website routes in `client/src/App.tsx` (commit `919b2a9495b2a1d7785ef608b09b7a8bb7b8016d`) against the Android routes in `mobile/app`. The local checkout is 167 commits behind its cached `origin/main`, so its website files are not the current website. The authenticated browser and a physical Android device were unavailable for visual QA.

| Current website route | Android route | Status |
| --- | --- | --- |
| Welcome (`/`) | tabs/index | Different dashboard; not ported |
| Today (`/today`) | tabs/index | Partial metrics only |
| Search (`/search`) | none | Missing |
| Backlog (`/backlog`) | none | Missing |
| Study plan (`/study-plan`) | plan | Partial: subject/chapter choice, create, lesson progress/review |
| Lesson journey (`/study-plan/lesson/:id`) | none | Missing |
| Lesson sources (`/lesson-sources`) | lesson-sources | New native CRUD route, requires device QA |
| Calendar, tasks, daily (`/calendar`) | calendar, tabs/tasks | Partial list and task CRUD; no full planner |
| Study studio (`/study-video`) | video, tabs/focus | Partial video and timer; not the current studio |
| Study library, homework, mistakes, year review | none | Missing |
| Assessments (`/assessments`) | none | Missing |
| Exams (`/exams`) | exams-flashcards | Partial: create, attempt score, archive and flashcards |
| Exam prep (`/exams/prep/:id`) | none | Missing |
| Notebooks (`/notebooks`) | notebooks | Partial native features; needs current web comparison |
| Quran (`/quran`) | none | Missing |
| Analytics (`/analytics`) | insights | Partial overview |
| Rewards (`/rewards`) | rewards | Partial catalog/purchase |
| Coins (`/coins`) | coins | New native balance and ledger route, requires device QA |
| Settings (`/settings`) | none | Missing |

The original mobile shell also has routes for habits/goals, achievements, assistant and study hub. Some of these are no longer independent website routes and need to be reconciled with the current navigation. This is not page-by-page parity yet.

Implemented locally in this pass: task editing/deletion, explicit subject/chapter selection, habit/goal editing/deletion, exam attempt entry and deck selection, lesson sources and Coins screens. The changed TSX files parse and `git diff --check` passes. Full typecheck/build cannot run because the local Expo package store is missing dependencies. Before calling the Android app complete, sync the full current source, validate each current page interaction and layout, run CI, and test an Android build on a device.
