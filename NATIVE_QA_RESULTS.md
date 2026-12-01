# Native Android review — 2026-12-01

Production website and main branch were not modified. Implementation is on native-android.

## Verified Android account and inbox scenario
Source: a91334571ccf9cbf2a364202eaf960aafddfdfe2
Build: https://github.com/seif3040/seif-study-os/actions/runs/46681386594 — success
Authenticated Android: https://github.com/seif3040/seif-study-os/actions/runs/46681386507 — success
Evidence artifact: 15507516506 (authenticated-native-screens).

result.json confirms authenticatedHome, nativeHome (no WebView), themeSelections=5, sessionSurvivedRestart, signedOut, arabicTabOrder and studyInboxOpened. Inspected 03-study-inbox.png: Cairo morning brief, unread indicator and readable modal fit the phone. The run did not encounter a sleep prompt (sleepPromptDismissed=false); do not claim its conditional UI was exercised on that account. Sleep and homework review behavior are covered by component tests with mocked requests.

Earlier successful account run: 46677608080 (artifact 15505287007). Earlier inbox attempt 46678958597 failed at a system Pixel Launcher ANR before login; it was not a successful inbox test.

## Latest daily plan change
Automatic daily study proposal follows the website's eligibility and answered-day rules, after review/sleep and outside Friday. The explicit daily-plan screen reuses the form. Count, budget, reserve, subject, replacements and expected schedule are sent on explicit approval; skip is explicit. Failed requests preserve drafts, numeric limits are enforced and duplicate/racing mutations are locked.
53 component/domain tests pass in cloud. Native typecheck passes with the existing unrelated server/routers.ts:397 TS2345 diagnostic unchanged.
Read-only live check on 2026-12-01: there is backlog, last daily prompt is 2026-11-30, and current eligibility returns zero suggestions. QA must not invent personal choices if this changes.

## Remaining acceptance work
Welcome is not signed off as complete. Navigation preferences, offline controls and full conditional device coverage remain. Today and the remaining pages in mobile/PARITY_REVIEW.md still require their page-by-page audit. No APK is published as complete parity.
