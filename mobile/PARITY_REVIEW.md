# Native parity review
Website reference: https://seif-study-os.vercel.app
Date: 2026-11-29. Work only on native-android. Do not publish until all rows pass.
A route existing does not establish functional or visual parity.
## Acceptance gate per page
Inspect the live mobile website after login; inventory controls and states; implement native equivalents; check loading, empty, error and saved states; test on Android; record evidence before starting the next page.
## Current gate
Login: live website sign-in succeeded at 390 × 844 in cloud Chromium. Native layout/copy/font/keyboard handling updated; duplicate-submit guarded. Native typecheck passed. Android interaction verification pending.
Shared prerequisite: five website palettes, persisted selection and reactive styles across native components implemented; persistence and device tests pending.
No page is signed off yet.
## Ordered pages
1. Login — in progress
2. Welcome / and shared mobile navigation — pending
3. Today /today — pending
4. Weekly calendar /calendar — pending
5. Study studio /study-video — pending
6. Study plan /study-plan and lesson details — pending
7. Lesson sources /lesson-sources — pending
8. Search /search — pending
9. Backlog /backlog — pending
10. Study library /study-library, homework, mistakes, year review — pending
11. Assessments /assessments — pending
12. Exams /exams and exam preparation — pending
13. Notebooks /notebooks — pending
14. Quran /quran — pending
15. Analytics /analytics — pending
16. Rewards /rewards — pending
17. Coins /coins — pending
18. Settings /settings, themes, backups and update flow — pending
## Verified mismatches
The website mobile tabs are الرئيسية، النهارده، الأسبوع، المذاكرة، الإعدادات. Native tabs currently differ.
Website Welcome and Today are distinct routes; native current landing combines selected data and does not reproduce Welcome.
Tests of backend read endpoints do not count as native UI tests.
