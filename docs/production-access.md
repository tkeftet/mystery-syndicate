# Getting production access on Google Play — Mystery Syndicate 2.0

Source of the rules: Play Console Help, "App testing requirements for new personal
developer accounts" (https://support.google.com/googleplay/android-developer/answer/14151465).

## Why the last three applications failed

Google rejects a production application with "more testing required" for two named
reasons: **fewer than 12 opted-in testers**, or **insufficient tester engagement during
the testing period**. During the last tests the backend was down, so testers who opened
the app could not load a case — engagement was effectively zero whatever the tester
count was. The listing, privacy policy and declarations also described a server,
accounts and user-generated content that no longer matched a working app.

Version 2.0.0 removes every one of those causes: it works offline from the first
launch, with no sign-in, and every feature is reachable by a reviewer.

## The rules (from Google's page)

- At least **12 testers opted in to the closed test continuously for the last 14 days**
  at the moment you apply. A tester who opts out loses their days; opting back in starts
  their 14 days again. Recruit **15–20** so a few drop-outs don't break the count.
- Testers must **install and actually use** the app. Google checks engagement, not only
  opt-ins.
- When you apply you answer three groups of questions (below). Review usually takes
  7 days or less. If rejected, keep the closed test running and apply again later.
- Google's own tips: give testers clear instructions, ask them to use as many features as
  possible, give them a feedback channel, keep a record of feedback, **ship updates to the
  closed track during the test**, and run the pre-launch report.

## Step-by-step plan

1. **Before the test starts** (one-time setup, ~1 hour)
   - [ ] Publish the new legal pages (see "Website" below). The live pages still describe
         accounts, email, MongoDB and in-app account deletion.
   - [ ] Store listing: new short + full description and the 7 new screenshots in
         `docs/screenshots/` (1200×2400, already within Play's 2:1 limit). Delete the old
         screenshots — they show leaderboards, friends and agencies that no longer exist,
         which is misleading metadata.
   - [ ] App content (Policy → App content), all from `docs/store-listing.md`:
         Privacy policy URL · Ads: yes · App access: no login needed · Account creation:
         none (remove the account-deletion requirement / URL) · Content rating: redo the
         IARC questionnaire (text references to murder/theft, no gore) · Target audience:
         13+ only · Data safety: AdMob + Sentry only · Advertising ID: yes ·
         Health apps / Financial features / Government / News: not applicable · UGC: no.
   - [ ] AdMob: make sure the AdMob app is linked to package
         `com.doomedgamesstudio.mysterysyndicate`; add your own phone as a **test device**
         and tell testers **not to click ads** (clicks from a small tester group can get
         the AdMob account flagged for invalid traffic).
   - [ ] Delete the old MongoDB Atlas database (old test accounts) or be ready to
         delete a user's data on request — the new deletion page promises 30 days.
2. **Build and upload**: `eas build -p android --profile production` (versionCode
   auto-increments remotely) → upload the AAB to the **closed testing** track → release
   notes "2.0: new offline game — catch the lie". Check the **pre-launch report** for
   crashes once it finishes.
3. **Recruit 15–20 testers** (friends, family, a Reddit/Discord testing community).
   Send each the opt-in link and the message below. Make sure each one *installs* —
   Play Console → Testing → Closed testing shows installs, not just opt-ins.
4. **Run 14+ days**. The app gives testers a reason to open it daily (new case every
   day, streak, one story chapter per day). Mid-test, ship **one or two updates** to the
   closed track that fix what testers reported — this is exactly what the questionnaire
   asks about.
5. **Collect feedback** from: Play Console → Ratings and reviews → Testing feedback,
   the in-app **Profile → Send feedback** email button, and a WhatsApp/Telegram group.
   Write each item down with the date and what you changed.
6. **Apply** (Dashboard → Apply for production) once the Console shows ≥12 testers
   opted in for 14 days. Use the draft answers below, filled with your real numbers.

### Message to send testers

> Hi! I'm testing my detective game **Mystery Syndicate** before release and Google
> needs testers to stay in the test for 14 days.
> 1. Join here: <opt-in link> and install from the Play Store.
> 2. Please open it once a day for two weeks — there's a new case every day (about
>    5 minutes). Try the Story tab, the Shop and the hints too.
> 3. Don't leave the test before the 14 days are over, and please don't click on ads.
> 4. Anything confusing, broken or boring? Tell me in Profile → Send feedback, or here.
> Thank you!

## Draft questionnaire answers (fill in the real numbers — do not submit invented feedback)

**Part 1 — About your closed test**

- *How easy was it to recruit testers?* — pick honestly.
- *Tester engagement*: "N testers installed version 2.0.x and played over 14 days. The
  game has one new case per day, a story chapter per day and a daily streak; testers
  played on average X days. All features were used: daily cases, the case archive, story
  chapters, hints (including the rewarded-video free hint), the shop and cosmetics,
  achievements, language switching (EN/FR/AR) and the daily reminder. Usage matched what
  we expect in production: short daily sessions of about 5 minutes. Difference observed:
  <e.g. most testers played in the evening; several replayed archive cases on the
  weekend>."
- *Feedback summary and how it was collected*: "Collected through Google Play testing
  feedback, an in-app 'Send feedback' email button and a tester group chat. Main points:
  <1–4 real items, e.g. 'the first case was hard to understand' / 'wanted to know which
  card to present' / 'Arabic text layout issue on X'>."

**Part 2 — About your game**

- *Target audience*: "Adults and teens 13+ who like puzzle, detective and mystery games —
  people who play short daily puzzle games (word games, logic puzzles) on a coffee break.
  English, French and Arabic speakers."
- *What makes the game unique*: "A new murder or theft mystery every day, generated on
  the device, where you solve the case by catching lies: tap a suspect's statement and
  present the clue that contradicts it. Each lie you expose changes the suspect's story
  and unlocks new evidence. Some suspects lie only to hide a harmless secret, so not every
  liar is the culprit. Works offline, no account, in three languages including Arabic."
- *Estimated installs in the first year*: pick a realistic range.

**Part 3 — Production readiness**

- *Changes made from the closed test*: "<list each real change with the version that
  shipped it, e.g. 2.0.1: clearer first-case tip; 2.0.2: fixed X>."
- *How you determined it is ready*: "Testers played daily for 14+ days without crashes
  (Play pre-launch report and Sentry show no crashes in the last builds), every feature
  works offline without an account, all reported issues were fixed in closed-track
  updates, and the store listing, privacy policy and Data safety form match the app."

## Website (legal pages)

Done on 2026-12-11: the pages at `https://tkeftet.github.io/mystery_syndicate/` (repo
`tkeftet/mystery_syndicate`, Jekyll) now carry the offline-app versions of the three
`docs/*.md` files, plus `app-ads.txt`. After editing a `.md` here, copy it to that repo
unchanged; Jekyll renders it.

Optional but recommended for ad revenue: AdMob verifies an `app-ads.txt` file at the root
of the developer website listed on Play. For a GitHub Pages user site that is
`https://tkeftet.github.io/app-ads.txt` (repository `tkeftet.github.io`), containing the
line AdMob shows under Apps → app-ads.txt.

## App checks already done (version 2.0.0)

- Target SDK 36 (React Native 0.81 default) — meets the Aug 31, 2026 requirement.
- Permissions after manifest merge: INTERNET, ACCESS_NETWORK_STATE, WAKE_LOCK, AD_ID
  (AdMob), VIBRATE (haptics), POST_NOTIFICATIONS + RECEIVE_BOOT_COMPLETED (local daily
  reminder). No exact-alarm, location, storage, contacts or overlay permissions
  (SYSTEM_ALERT_WINDOW and storage are explicitly blocked).
- No login, no account, no server calls for gameplay; works in airplane mode.
- Ads: banner only above the tab bar (never over game content), interstitial only after a
  finished case and at most once per 4 minutes, rewarded videos only when the player taps
  them; UMP consent + "Ad privacy choices" in Profile; max ad rating T, not child-directed.
- Privacy policy and terms linked in Profile; feedback button in Profile.
- versionCode is managed remotely by EAS with auto-increment, so it stays above earlier
  uploads.
