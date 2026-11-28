# Seif Study Native Android

This client uses React Native views and an embedded Hermes JavaScript bundle.
It is not a TWA or a wrapper around the Seif Study website and does not launch Brave to display its interface.
It uses the existing production API at https://seif-study-os.vercel.app and the same private owner account.

## Cloud-only development and builds
Source branch: native-android. Workflow: Native Android.
GitHub-hosted runners install packages, type check, generate Android files, compile the signed release, and run a real Android emulator smoke test.
No tools, SDK, emulator, dependencies, or source checkout need to be installed on the owner's computer.
The existing encrypted signing backup and Actions secret are reused. Application ID com.seifstudy.os preserves in-place upgrade from the old TWA.

## Implemented native flows
- Private sign-in with SecureStore, protected routes, expiry handling and sign-out.
- Dashboard, pull-to-refresh, shared Coins and activity metrics.
- Task create/edit/delete/complete/reopen with validation and confirmations.
- Subjects, selected chapters/lessons, progress, completion and review.
- Weekly schedule, class attendance with lesson selection, planned study completion.
- Books and solved lesson tracking, homework listing, mistake review and creation.
- Exams, exam result entry, flashcard groups/create/reveal/spaced review.
- Habits/goals, notebooks and documents, calendar, analytics, rewards and achievements.
- Focus timer persisted against wall-clock time, pause/resume, local Android reminders.
- Assistant chat through the existing AI endpoint with disclosure and native text-to-speech.
- Native video/file player; third-party lesson websites can be viewed inside a dedicated content WebView, without replacing the native app shell or opening a browser.

## Verification and limits
Native type checking includes the current server API types. The checker reports the existing server-only TS2345 at routers.ts:397 without editing the website; all unexpected type errors fail the build.
Automated timer tests cover app backgrounding, paused timers and expired breaks.
The emulator smoke test installs the signed APK, checks native sign-in controls and the foreground package, rejects a WebView sign-in, and checks fatal logs.
Authenticated workflows still require owner acceptance testing; no password is packaged in the app or used by CI.
Third-party platforms can restrict embedded playback, DRM, downloads or microphone access. Native app data still requires the existing server; this does not claim full offline parity with the website.
