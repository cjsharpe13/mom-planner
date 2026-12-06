# Handoff — mom planner

Revised December 6, 2026 (America/New_York).

Repo: https://github.com/cjsharpe13/mom-planner

Local-first React Native / Expo daily planner for overwhelmed moms, with an ADHD and Christian overlap. The core is a calm, time-based day timeline. She has a variable part-time schedule and a household load. She plans in focused sessions (often several days at once) and checks in quickly during the day. She is not living in the app. Concentration comes in phases, then distraction, so alarms and multi-day planning matter.

## Current goal

Get what is already built onto her iPhone 14 as a working prototype, then take her feedback. That feedback decides what is next. Do not add new product areas before she has used this.

The wife-facing prototype needs the early category feedback in it: Work and Health are their own categories. That is in this branch.

## What she can use

All of the UI is in `App.js`. Tabs: Home, Day, Calendar, History, Projects, Lists (To Do and Notes), Saved, Settings.

- Day timeline, default 6:00 AM–10:00 PM, quick durations, saved-item chips, quick-add from a project step or a to-do.
- Home: today’s open items, Review (opens History), unfinished items from earlier days, solo alarms (name and time).
- Item reminders are a flag only: none, at start, 5 minutes before, 15 minutes before. They do not fire a phone notification yet.
- Solo alarms on Home ring every day at the saved time. The phone shows a notification with sound. Expo Go has to be allowed to send notifications. Deleting an alarm cancels that ring. On the web preview they are saved and do not ring.
- Recurring items, saved starters, US holidays for 2026–2028 including Easter and Good Friday.
- Projects with steps. The “+ New project” button hides once three active projects exist. That cap is already in the prototype.
- Six overall color schemes. Category color is separate: ten pastels in `PASTEL_COLORS`.
- Plans, lists, alarms, categories, and scheme are saved on the phone (`mom-planner-v1` in AsyncStorage) and survive closing the app.
- Dates are read as local calendar days, so a day does not slip backward on US time zones.

Eight named categories, plus Other as the uncategorized fallback:

| id | name | color |
| --- | --- | --- |
| 1 | Chore | `#E8F0E8` sage |
| 2 | Downtime | `#F8E8E8` blush |
| 3 | Errand | `#E8EEF8` periwinkle |
| 4 | Commitment | `#EDE8F5` lavender |
| 5 | Faith | `#F8F0E0` cream |
| 6 | Project | `#F4C7C3` rose |
| 7 | Work | `#F0E2D0` sand |
| 8 | Health | `#D4EEEA` seafoam |

The other two pastels are lilac `#E4DCF2` and sky `#D5E6F5`. The “Work shift” starter is Work. Project steps still schedule as Project.

History still shows scheduling totals: each week card lists categories that have time, plus open time (a fixed 16-hour day). Per-day rows list every category that was scheduled. Tapping a day opens that day’s schedule. The existing lines stay: “Chores are a bit heavier this week.” and “You have a good amount of open time this week.”

A to-do’s Plan action asks Schedule or Attach to project. Schedule opens the day view with the name and a 30-minute slot already filled, and the day arrows stay available. Attach then asks which open project. The same choice is on Home and on Lists.

The calendar’s selected-day summary names that day’s holiday, any item marked Overview (★), and a project whose due date is that day, along with the hour totals.

The Overview star is saved with a new item. Earlier builds dropped it on save.

## How to open it on a phone

The project is Expo SDK 58 (`expo` 58.1.1, React Native 0.88). The App Store and Play Store copies of Expo Go are SDK 58, so the current store Expo Go is the one that opens this app. An older Expo Go left over from [expo.dev/go](https://expo.dev/go) will refuse it. Her iPhone 14 can run that Expo Go (iOS 16.4 or later).

On the computer, in this repo: `npm install`, then `npx expo start`. This update adds `expo-notifications`, so `npm install` is required before the next phone test. Phone and computer on the same Wi-Fi.

- iPhone: install Expo Go from the App Store, then scan the QR code with the Camera app.
- Android: install Expo Go from the Play Store, open Expo Go, and use Scan QR code inside that app. Use this for day-to-day iteration. `npx expo start --android` also works when the phone is attached with USB debugging, or when an emulator is running.
- If the phone and the computer are not on the same network, start with `npx expo start --tunnel` and scan that QR code instead.

The Android and web JavaScript bundles both build. The day flow was checked again in the browser at an iPhone 14 size (390 by 844). It has not been tapped through on a physical phone in this session.

## Leave until her feedback

Free and paid is a direction, not a build for this prototype. No ads, no paywall, no accounts. When a paid tier exists later, the ideas are deeper History, extra customization, contact-group sharing, stronger unfinished tools, and personalized goals. The prototype she tries is the full planner as it stands, including all eight categories.

These two sentences are examples of the kind of insight we may want later. They are not a feature to build for her first version:

- “You haven’t scheduled any Health time the past two days.”
- “There’s open time tomorrow — the project due date is coming up.”

They should stay light and generic. A later paid option can let her set her own goals, thresholds, and wording. Do not turn insights into a nagging tracker.

After she has used the prototype, the revisit list is:

1. Multi-day planning strip, starting at 3 days, plus drag-and-drop on the timeline.
2. Stronger quick capture from Day and Home.
3. Rhythm helpers. Still undefined. Do not invent a system.
4. Unfinished-item handling, once there is real usage. The Home list is enough for the prototype.
5. Basic text sharing (time and name). Contact-based sharing only as a possible paid feature.
6. On-device calendar pull and on-device calendar push as two separate options.
7. The light insight examples above, still generic unless she is on a paid personalization tier.

Parked, and not part of her prototype: energy or capacity tags, supplied prayer or Bible content, heavy end-of-day prompts, ads. Faith stays a category she fills herself.

## Notes for the next session

- Read this file before changing product behavior. Match the calm look: warm neutrals, `#3A3330` text, 16px cards.
- Her feedback outranks this revisit list.
- Eight bottom tabs are tight on an iPhone 14 width. If she finds them hard to hit, that is the first layout fix. Do not reorganize the app before she says so.
- Item reminders are still stored only. Solo alarms are delivered by the phone once notifications are allowed.
