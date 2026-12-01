# Native parity review
Website reference: https://seif-study-os.vercel.app
Date: 2026-11-29. Work only on native-android. Do not publish until all rows pass.
A route existing does not establish functional or visual parity.
## Acceptance gate per page
Inspect the live mobile website after login; inventory controls and states; implement native equivalents; check loading, empty, error and saved states; test on Android; record evidence before starting the next page.
## Current gate
Login: live website sign-in succeeded at 390 × 844 in cloud Chromium. Native layout/copy/font/keyboard handling updated; duplicate-submit guarded. Native typecheck passed. Android emulator launch/render smoke passed in run 46284265370 (no WebView, logo present, no fatal JS error). Component tests cover empty/duplicate submission, successful route transition and retry after failure. Real Android sign-in, restart session persistence and sign-out passed in run 46677608080 (2026-12-01).
Shared prerequisite: five website palettes, persisted selection and reactive styles across native components implemented; component tests cover all palettes, input-state preservation, remount persistence, invalid preferences, storage failure and contrast.
No full authenticated page flow is signed off yet. Latest work: Welcome uses dashboard.welcome, Cairo-day rollover, Friday recap, resume entry, scheduled quick start, weekly goals and Friday next-week prompts. Five primary destinations match the observed account. Custom navigation preferences and shared global prompts are not yet migrated.
## Ordered pages
1. Login — Android sign-in/restart/sign-out verified; failure/retry/duplicate-submit component tests passed
2. Welcome / and shared mobile navigation — implemented; component tests passed, Android visual/interaction gate pending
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
The website mobile tabs are الرئيسية، النهارده، الأسبوع، المذاكرة، الإعدادات. Native primary tabs now match this observed account; preference-driven customization remains pending.
Website Welcome and Today are distinct routes; native landing now uses Welcome and keeps the prior dashboard under Today, which still needs its own parity audit.
Tests of backend read endpoints do not count as native UI tests.

## Cloud validation for Welcome change
16 Jest component/domain tests passed; native typecheck passed (existing server-only routers.ts:397 diagnostic unchanged). Component tests mock network; they do not establish end-to-end coverage. Android build and emulator for this commit pending.

## Weekly panel parity (2026-11-30)
Replaced always-expanded achievements with accessible disclosure controls; added goal progress bars, Saturday picked-session actions, selected suggestion locking and goal dialog with explicit kind/subject/task/count selection and Save. Failed requests preserve draft selections. 21 component/domain tests passed in cloud; native typecheck passed with unchanged server-only diagnostic. Login screenshot from Android run 46284265370 visually inspected: logo, Arabic font and form fit the Pixel 6 viewport. Authenticated Android page interaction and visual comparison are still pending; do not publish as complete.

## Authenticated Android evidence (2026-11-30 evening)
Run 46496787184, artifact 15413719066, tested APK from build 46438947643:
- Real sign-in reached the native Welcome screen; inspected 01-home-authenticated.png, including actual account data and no WebView.
- Restart retained sign-in and graphite theme, observed in 02-home-after-restart.png.
- The run failed at sign-out: the test did not reach the confirmation button after its bounded scroll. Do not report the complete scenario as passed.
- Theme screenshots were captured too soon after taps; next QA explicitly waits for the radio checked state.
- Visual comparison to the live website at 390x844 found missing recap icons, wrong analytics button treatment, dark greeting on dark palettes and reversed bottom navigation.
- Native-only fixes add the icons and outlined action, white hero text, compact hero text metrics and RTL bottom navigation. 27 component/domain tests passed in cloud, including dark-theme greeting regression.
- Next QA waits for the Android build of its exact commit rather than a hard-coded older APK. Full Welcome gate remains open: global header controls and preference-driven navigation are still missing.

## 2026-12-01 device follow-up
Exact-commit build 46498548286 passed compile, native tests, bundle and Android smoke. Authenticated run 46498548397 reached Welcome, selected all five theme radios and retained the session and graphite theme after restart. Inspected 02-home-after-restart.png from artifact 15419100790: white greeting and recap icons are fixed. Scenario still failed finding sign-out below the long Settings content. The attempted RTL tabBarStyle did not reverse tab items in the screenshot.
Follow-up native fixes: explicit Arabic bottom-tab order, accessible tab labels/state/events, keyboard hiding; move account sign-out before theme/backups/price lists; remove implementation wording from Settings. QA returns to the top account actions before sign-out. 30 cloud component/domain tests passed; native typecheck passed with the unchanged server-only diagnostic. Next exact-commit Android build and authenticated scenario must pass before sign-off. Global header controls and preference-driven navigation remain pending.

## 2026-12-01 successful account scenario
Exact-commit build 46677608074 and authenticated Android run 46677608080 passed. Artifact 15505287007 result.json confirms authenticatedHome, nativeHome, five theme selections, sessionSurvivedRestart and signedOut. Inspected 01-home-authenticated.png: Arabic tab sequence is now right-to-left and selected Home is highlighted; recap icons and outline analytics action are present. Temporary exchange branch was removed (verified 404).
Native study inbox now records the Cairo morning brief once daily, shows unread messages, persists read state, handles failed saves and links messages to Today. Storage and UI tests cover concurrent deduplication, history limit, per-owner isolation, corrupt data, retry and interaction. Build 46678958902 passed, but Android inbox run 46678958597 stopped before login; failure-ui.json in artifact 15505697404 shows a system Pixel Launcher ANR. This does not establish inbox E2E success.
Matched duration formatting to the website, including fractional minutes and hours rounded to one decimal. 38 cloud component/domain tests passed. No APK has been published as full parity. Welcome still needs preference-driven navigation, global daily prompts and offline controls before acceptance.

## Native global prompts
Ported homework migration review (subject-by-subject answers, explicit save, retained choices on failure) and daily sleep prompt (24h clock validation, overnight duration, explicit save or defer, day rollover). These run after authentication and preserve the website's review-before-sleep priority. QA defers sleep without fabricating personal data and stops if homework migration requires unknown user answers. 45 cloud component/domain tests passed, native typecheck passed with the existing server-only diagnostic. Daily study suggestion prompt, offline controls and preference-driven navigation remain pending. Android verification of the newest prompts and inbox is required before acceptance.
