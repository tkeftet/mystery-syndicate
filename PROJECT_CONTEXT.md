# Mystery Syndicate — Project Context

> App display name **Mystery Syndicate**; Android/iOS id **`com.doomedgamesstudio.mysterysyndicate`**. Repo folder is still `detective-club/` (old name). EAS slug `mobile`, EAS owner `rumbleinjungle2`.

## Overview

**Fully offline, single-player** daily detective puzzle (React Native / Expo). **Since 2.0.0 there is no backend, no account, no sign-in**: every case is generated on the device from the date, and all progress is saved on the phone (AsyncStorage). The old Node/Mongo backend, `shared/` package, auth, leaderboards, friends, agencies, events, season pass, challenges, daily-login, reports/UGC and the forced-update gate were **deleted** (Dec 2026); they remain in git history (last backend commit `59ab567`). Why: the production server went down, Play rejected the closed-test → production promotion three times, and the owner found the old "tap every card, then guess" loop not fun to play daily.

## Stack

- Expo SDK 54 (target API 36), React Native 0.81, TypeScript, **zustand v5 `persist`** + AsyncStorage, React Navigation 7 (native-stack + bottom tabs), i18next (en / fr / ar-RTL), `react-native-svg`, `expo-haptics`, `react-native-google-mobile-ads`, `expo-notifications` (local only), `@sentry/react-native`.
- Yarn workspaces: root `package.json` → `["mobile"]` only. Scripts: `yarn mobile`, `yarn type-check`. CI (`.github/workflows/ci.yml`) = mobile type-check.
- Type-check from `mobile/`: `../node_modules/.bin/tsc --noEmit -p .`. Start Expo with `node ../node_modules/expo/bin/cli start` (`npx expo` fails on a path issue on this machine). Note `CI=1` disables Metro's file watcher (no fast refresh).

## Core loop — "Catch the lie" (`mobile/src/game/`)

Each suspect has statements. The player taps a statement, then presents the evidence card that contradicts it. A correct contradiction marks it **caught** (LIE stamp, strike-through) and unlocks new statements/evidence ("new leads"). A wrong pick is a **slip**. Finally the player makes **one** accusation: **who + how** (method).

Case design (`generator.ts`, `generateCase({id, seed, kind, difficulty, crime?, settingIndex?, title?, storyText?, cliffhanger?})`):
- **Culprit** lies about where they were. Caught in two steps: `x_c1` (door log or a sighting vs. alibi + denial) → reveals `st_<sid>_rev` ("I was there but didn't do it") + `ev_lab`; then `x_c2` (fingerprints vs. the revised story).
- **Herrings** lie only to hide a secret (`x_h1`, `x_h2`); catching them yields a confirmed alibi + new leads. Weekend cases have 2 herrings in the same secret room.
- Others tell the truth; some have corroborating witnesses, a harmless **trap** belonging found at the scene (lying there for hours), or a **decoy** item suggesting the wrong method.
- Timing: crime at T; alibis T-30..T+30; secret room from T-20; culprit sighted at T-25.
- Ids: `st_<sid>_alibi/_denial/_second/_rev`, `ev_scene`, `ev_<sid>_proof/_confirm/_corrob`, `ev_doorlog`, `ev_sighting`, `ev_lab`, `ev_trap`, `ev_decoy`.
- Crimes: murder (poison/blunt/blade/cord) and theft (key/code/window/glass). Pools in `pools.ts` (32 people with Arabic names, 6 settings × 7 rooms, roles, motives, secrets, witnesses, belongings).
- **Text is trilingual by construction**: every string is `L = {en, fr, ar}` (`text.ts`: `tl()`, `make()`, `tx(value, lang)` resolves at render). Suspect statements avoid grammatical gender (first person / noun phrases); roles carry masculine/feminine forms. English quotes use curly “ ” because the font draws ASCII `"` like a closing quote.
- **Deterministic**: FNV-1a `hashString` + mulberry32 (`rng.ts`). Same date ⇒ same case on every phone.

Content (`cases.ts`): `getDailyCase(dateKey)`, `getStoryCase(arcId, chapter)`, `getCaseById` (memoized). **Difficulty by weekday**: Mon/Tue easy (3 suspects), Wed–Fri medium (4), Sat/Sun hard (5). Archive = last 14 days (playable, no streak). **Story** (`story.ts`): arc1 "The Shadow Syndicate", arc2 "The Harbor Conspiracy", 6 chapters each, difficulties `[1,1,2,2,3,3]`. Chapter N unlocks once N-1 has a result from an **earlier calendar day** (one chapter a day); arc 2 opens after arc 1 (`storyProgress.ts`).

## Visual presentation (`components/game/`)

Cases are drawn, not just listed — the owner's feedback was that text alone won't pull players in. Everything is drawn in code (`react-native-svg`), so no image assets and still offline.
- **Portraits** (`Portrait.tsx`): every suspect gets a face built from layers (skin, hair style by `Suspect.gender`, outfit, brows, mouth, glasses, mustache/beard, earrings, fedora), picked by `createRng("portrait:" + name.en)` so a person always looks the same. `mood`: `calm` / `nervous` (wide eyes, raised brows, wavy mouth, sweat drop — shown once caught lying) / `cleared`. `square` draws without the round frame (used inside photos). Used via `SuspectBadge` in suspect cards, the present/accuse sheets, the caught scene and the result mugshot.
- **Interrogation as chat** (`CaseCards.tsx`): statements are speech bubbles. Newly unlocked statements show a typing indicator for 1.4 s first (paused while a popup/sheet is open; each statement types once per session via the module-level `typedOnce` set). Caught lies get a `LieStamp`.
- **Caught scene** (`CaughtModal` in `CaseModals.tsx`): replaces the old text popup — the suspect's portrait goes nervous, the presented statement gets a big LIE stamp that slams down (spring scale 3.2→1 + heavy haptic), the portrait shakes, then the reveal and new leads fade in.
- **Verdict**: the result modal shows the accused's portrait with an animated GUILTY (green) / INNOCENT (red) stamp; success/error haptic on accuse.
- **Evidence as objects**: `Evidence.visual` (set by the generator) picks the look — `report` police paper, `photo` Polaroid with the subject's portrait (from `ev_<sid>_proof`) and an orange timestamp, `phone` phone-screen notification, `lock` thermal access-log receipt with barcode, `lab` forensic card with an SVG fingerprint and MATCH stamp, `witness`/`note` yellow notepad in handwriting-style italic, `object` evidence bag. Labels under i18n `evidenceVisual.*`.
- **Haptics** (`services/haptics.ts`, `expo-haptics`): tap on statement/evidence, heavy impact on a stamp, success/error on verdict and wrong presentation; all errors swallowed.

## Progression (`catalog.ts`, `player.store.ts`)

- **Scoring**: wrong suspect ⇒ failed (40 XP, 5 coins). Correct suspect starts at 3★ and loses 1 each for: wrong method, any hint used, 3+ slips, not all lies caught (min 1★). XP = (100 + 50·★ + 20·caught) × mult; coins = (10 + 15·★) × mult; mult 1 / 1.25 / 1.5 by difficulty. A rewarded video can double one case's rewards.
- **Levels**: total XP for level L = `300·(L²−1)`. Level-up gives `L×25` coins; every 5th level doubles that and adds +1 hint.
- **Streak**: only today's daily counts (win or lose). Shown broken after a missed day (`liveStreak`). Rewards at 3 (1 hint), 7 (100 coins + 1 hint), then every 7 (100 coins).
- **Hints** flag one uncaught lie (`nextCatchable`). Start with 3; free hint via rewarded video; packs in the shop.
- **Shop**: hints 60/150/220; avatars 100–1200 (`avatar_legend` needs L10); titles 150–1600 (`title_phantom` needs L15). Names/descriptions via i18n `shop.items.<id>`.
- **Achievements**: 17 in `ACHIEVEMENTS`, checked on accuse, with coin rewards.
- **Store**: `usePlayer`, persist key `mystery-syndicate.player.v1`, version 1 (bump it and add `migrate` if the state shape changes). Starts with 100 coins / 3 hints. Actions: `present`, `takeHint`, `addHints`, `accuse` (returns `{result, levelUp?, streak?, achievements}`), `doubleRewards`, `buy`, `equip`, `setName`, `completeOnboarding`, `markRemindersAsked`, `resetAll`. `usePlayerHydrated()` gates the first render in `App.tsx`.

## Screens / navigation

- Root stack (`navigation/index.tsx`): `Onboarding {replay?}` (initial when not `onboarded`), `Tabs`, `Case {caseId}`, `Achievements`. Tabs: Home / Story / Shop / Profile, with `AdBanner` above the tab bar.
- **Onboarding**: 3 slides, language picker on slide 1, detective name on the last; finishing resets the stack to `[Tabs, Case(today)]`.
- **Home**: greeting, coins + hints chips, streak + 7-day dots, today's case hero (countdown once solved), story card, 14-day archive.
- **Case**: header + hint button, strip (lies caught / slips / difficulty), collapsible briefing, Suspects/Evidence tabs, Accuse / View result. Popups for caught / wrong / hint / reminder opt-in. Components in `components/game/CaseCards.tsx` + `CaseModals.tsx` (`PresentModal`, `AccuseModal`, `ResultModal`). On Done: interstitial, then back.
- **Story**, **Shop** (free-hint video, buy confirm, equip), **Profile** (editable name, level bar, stats, achievements, language, daily reminder switch, ad privacy, privacy/terms links, how to play, **reset progress**, version), **Achievements**.

## Services

- **Ads** (`services/ads.ts`): UMP consent → `setRequestConfiguration({ maxAdContentRating: "T", tagForChildDirectedTreatment: false, tagForUnderAgeOfConsent: false })` (must match the Play "13+" target audience) → init. Banner above the tab bar (not on the Case screen); interstitial after a finished case (at most one per 4 min, never blocks); rewarded `showRewardedAd(placement): Promise<boolean>` granted **on the device** (no SSV, since there is no server). Live Android units under publisher `ca-app-pub-4852018051700634`; Google test units in `__DEV__`. **iOS unit ids and `iosAppId` are still Google test values**: fill them in before any iOS release. All lazy-required, so ads no-op in Expo Go.
- **Notifications** (`services/notifications.ts`): one **local** daily reminder at 18:00 (`DAILY` trigger, channel `default`): `enableReminders` / `disableReminders` / `refreshReminders`. Offered once after the first finished case. No push tokens, no FCM; `google-services.json` was removed. Small icon = `assets/notification-icon.png` (96×96 white-on-transparent fedora; Android uses only the alpha channel, so never point it at the colour logo).
- **Monitoring**: Sentry (`services/monitoring.ts`, DSN in `app.json` `extra.sentryDsn`) + `ErrorBoundary`. **Analytics** (`services/analytics.ts`) is a no-op sink until `setAnalyticsSink` is wired, so nothing is sent.

## i18n / RTL

- `i18n/index.ts`: `initI18n()` (stored choice → device locale → en), `setAppLanguage()` (switching to/from Arabic → `forceRTL` + reload; in Expo Go the themed `RestartNotice` shows instead, rendered declaratively so it appears in the newly chosen language). Typed keys via `i18next.d.ts`; `locales/en|fr|ar.json` in exact parity (238 keys). `useLang()` gives the content language for `tx()`.
- `Icon` auto-mirrors directional icons in RTL. The gate is `isRtlActive()` (it also checks the selected language, because `I18nManager.isRTL` was seen reading false on an already mirrored layout). Use logical `start`/`end` styles.

## Design system

Dark theme, gold accent `#D4A84B` (`theme/colors.ts`), DMSerifDisplay titles, sans body, SpaceMono labels. Functional icons only via `components/ui/Icon.tsx` (semantic keys → Ionicons/MCI). `AppPopup` replaces `Alert.alert` (3+ buttons stack vertically with `flex: 0`). Number chips: `allowFontScaling={false}`, no `numberOfLines`.

## Google Play

- Version 2.0.0 (`app.json` + `mobile/package.json`). `android.blockedPermissions` strips SYSTEM_ALERT_WINDOW and READ/WRITE_EXTERNAL_STORAGE; AD_ID stays (AdMob).
- Personal developer account ⇒ production access needs a closed test with **≥12 testers opted in for 14 continuous days** with real engagement, then the production-access questionnaire.
- Declarations for the offline app (no account, no UGC, Data safety = AdMob + Sentry only) are in `docs/store-listing.md`. **`docs/production-access.md`** is the full plan: why the three applications failed, Google's rules, tester message, draft questionnaire answers and the pre-submit checklist.
- Legal pages: edit `docs/privacy-policy.md`, `terms-of-service.md`, `account-deletion.md`, then copy them as-is into the **separate** GitHub Pages repo `tkeftet/mystery_syndicate` (underscore; Jekyll renders the .md, front matter included) — served at `https://tkeftet.github.io/mystery_syndicate/*.html`. That repo also holds `app-ads.txt`. Updated for the offline app on 2026-12-11. Note: the local folder `mobile-games/docs_for_apps` points at the app repo `mystery-syndicate` (hyphen), not the Pages repo — don't push from it.
- Store screenshots: `docs/screenshots/1-home.png … 7-story.png`, padded to 1200×2400 because Play rejects images whose long side is more than twice the short side (raw 1080×2400 captures fail).
- Feedback channel for testers: Profile → **Send feedback** (mailto `SUPPORT_EMAIL` in `constants/links.ts`, subject includes the app version).
- Verified: target SDK 36; merged permissions are INTERNET, ACCESS_NETWORK_STATE, WAKE_LOCK, AD_ID, VIBRATE, POST_NOTIFICATIONS, RECEIVE_BOOT_COMPLETED only; cold start and full case play work in airplane mode.
- Story chapters: `storyText` is the arc narrative; the generator appends a bridge sentence ("Tonight the trail picks up {setting}: {valuable} has just vanished / {victim} has been found dead.") so the chapter text always matches its generated case.

## Testing

No test runner in the repo. During the 2.0 rewrite, ad-hoc scripts (generator: 742 cases checked for reachability, culprit and text completeness; store: 31 rule checks) were compiled with sucrase in a scratch folder. After a generator change, re-check by generating many dates × 3 languages and asserting every contradiction is reachable and every `L` field is non-empty in each language.
