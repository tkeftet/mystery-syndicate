# Google Play — Store Listing (Mystery Syndicate)

Copy-paste ready. Character limits noted in [brackets].

---

## App name [max 30]
```
Mystery Syndicate
```
ASO alternative (uses a keyword): `Mystery Syndicate: Detective` (28 chars)

## Short description [max 80]
```
A new mystery every day. Catch the liar, crack the case. No sign-up, offline.
```
(77 characters)

## Full description [max 4000]
```
Every day, a new crime. Every suspect has a story. One of them is lying.

Mystery Syndicate is a daily detective puzzle. Read the suspects' statements, study the evidence, and catch the lie: tap a statement that doesn't add up, then present the clue that proves it false. Each lie you expose shakes loose new testimony and new evidence — until the real culprit has nowhere left to hide.

HOW IT PLAYS

• CATCH THE LIE — Tap a suspicious statement, present the evidence that contradicts it. Get it right and the suspect has to change their story.
• NOT EVERY LIAR IS A KILLER — Some suspects lie to hide an embarrassing secret. Expose them, clear them, and follow the new leads.
• NAME WHO AND HOW — One accusation per case. Pick the culprit and the method. Earn up to three stars.
• A NEW CASE EVERY DAY — Easy on Monday, hardest on the weekend. Everyone gets the same case on the same day.
• MISSED A DAY? — The last two weeks of cases stay open in the archive.

KEEP COMING BACK

• STREAKS — Solve today's case to grow your streak and earn bonus hints and coins.
• STORY MODE — Two multi-chapter story arcs, one new chapter a day, ending on cliffhangers.
• LEVELS & ACHIEVEMENTS — Earn XP, level up, and unlock 17 achievements.
• SHOP — Spend the coins you earn on hints, avatars and detective titles.

NO ACCOUNT, NO SIGN-UP, WORKS OFFLINE

Open the app and play. Your progress is saved on your phone. Available in English, French and Arabic.

The case is open, Detective. Who is lying?

— Free to play, supported by ads. Optional rewarded videos give a free hint or double rewards. No purchases.
```

---

## Categorization & details
- **Category:** Games → Puzzle.
- **Tags/keywords (ASO to weave in listing):** detective, mystery, crime, investigation, whodunit, puzzle, case, sleuth, clue, murder mystery, deduction, logic, liar.
- **Contains ads:** YES — AdMob **banner, interstitial, and rewarded**.
- **In-app purchases:** none (cosmetics are coin-based, coins are not sold).
- **Content rating:** complete the IARC questionnaire declaring the crime and
  murder themes (text only, no depicted violence) → Teen. Do **not** answer it as
  general audiences.
- **Privacy Policy URL:** https://tkeftet.github.io/mystery_syndicate/privacy-policy.html
  (republish it from `docs/privacy-policy.md` — the old page still describes accounts and a server).

---

## App content declarations (Play Console → Policy → App content)

These are checked at review and are where a repeat rejection usually comes from.
Version 2.0.0 is fully offline: no account, no backend, no user-generated content.

- **Target audience:** **13+ only.** Ticking any under-13 age band puts the app
  under the Families policy, which AdMob is not certified for. The ad SDK matches
  (`maxAdContentRating: T`, `tagForChildDirectedTreatment: false`).
- **Ads:** "Yes, my app contains ads".
- **Advertising ID:** declare that the app uses it (purpose: advertising/marketing,
  analytics). The AdMob SDK adds `com.google.android.gms.permission.AD_ID`.
- **Data safety** — the game itself sends nothing anywhere; everything collected
  comes from the AdMob and Sentry SDKs:
  - *Location → Approximate location* (from IP, AdMob) — collected, shared, purpose Advertising.
  - *App activity → App interactions* (AdMob) — collected, shared, Advertising / Analytics.
  - *App info and performance → Crash logs, Diagnostics* (Sentry, AdMob) — collected, App functionality / Analytics.
  - *Device or other IDs* (advertising ID, AdMob) — collected, shared, Advertising / Fraud prevention.
  - Not collected: name, email, user IDs, contacts, photos, messages, financial info.
  - "Is all data encrypted in transit?" **Yes**. "Can users request deletion?" —
    there is no account; game data is on-device and removable via Reset progress / uninstall.
  - "Is collection required or optional?" AdMob: required (ads fund the app); personalised ads are consent-gated (UMP).
- **Account creation:** "My app does not allow users to create an account" — so
  **no account deletion URL** is needed. Remove the old one if the form still has it.
- **App access:** "All functionality is available without special access" (no login).
- **User-generated content:** **No.** The detective name is stored on the device
  and never shown to other players; there are no leaderboards, friends or agencies.
- **News app / Health / Financial / Government:** No.

---

## Graphic assets — required specs

| Asset | Spec | Status |
|---|---|---|
| **App icon (hi-res)** | 512 × 512 PNG, 32-bit (with alpha) | resize from `mobile/assets/icon.png` (1024²) |
| **Feature graphic** | 1024 × 500 PNG or JPG (no alpha) | needs to be created |
| **Phone screenshots** | 2–8 images, PNG/JPG, 16:9 or 9:16, 320–3840 px per side | capture from the app |
| **Tablet screenshots** | optional | skip for launch |

### Feature graphic (the 1024×500 banner)
Create in Canva/Figma (free). Suggested layout:
- Dark background matching the app (near-black `#0D0D0F`) with an amber/gold accent (`#D4A84B`).
- Left: the app title "MYSTERY SYNDICATE" + tagline "A new case every day."
- Right: a moody detective motif (magnifying glass, case file, silhouette).
- Keep text away from the far edges (Play may crop).

### Screenshots (ready)
`docs/screenshots/1-home.png` … `7-story.png` — captured from 2.0.0 and padded to
1200×2400 (Play requires the long side to be at most twice the short side; raw
1080×2400 captures are rejected). Upload all 7 in order and **delete the old ones**.

Optional caption bar per screenshot: "A new case every day", "Catch the lie",
"Present the evidence", "Name who and how", "No sign-up — just play".

### How to capture screenshots
- Run the app on a phone (the preview build, or Expo Go), navigate to each screen, and take a device screenshot.
- Or run the Android emulator and screenshot there.
- Phone bezels/frames are optional; Play accepts raw screenshots.
