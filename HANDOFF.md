# Handoff — mom planner

Written December 6, 2026 (America/New_York) so a new session can start from this file plus `main`.

Repo: https://github.com/cjsharpe13/mom-planner

The app is a local-first React Native / Expo daily planner for overwhelmed moms, with an ADHD and Christian overlap. The core is a calm, time-based day timeline. The person using it has a variable part-time schedule and a household load. She mostly does focused planning sessions (several days at once) and quick checks during the day. She is not living in the app. Concentration comes in phases, then distraction, so alarms and multi-day planning matter more than a dense dashboard.

All product UI lives in `App.js`. There is no persistence layer: scheduled items, projects, lists, alarms, and settings are React state and reset on reload. There is no sharing, no device calendar sync, no OS notifications, and no ads.

## What `main` already has

Bottom tabs, all rendered from `App.js`: Home, Day, Calendar, History, Projects, Lists (To Do and Notes), Saved, Settings.

- Day timeline with start/end bounds (default 6:00 AM–10:00 PM), quick durations (15–120 min), saved-item chips, and quick-add from a project segment or a to-do.
- Home: today’s open items, a Review jump to History, an unfinished-from-previous-days list (reschedule or move to To Do), and solo alarms (name + time, stored only in state).
- Item reminders are a flag only: none, at start, 5 min before, 15 min before. Nothing fires a notification.
- Recurring items (none, daily, weekly, monthly, annually), saved starters, US holidays for 2026–2028 including Easter and Good Friday.
- Projects with segments, a target date, and completion. No count limit. Sample project: “Spare room.”
- Six color schemes in `COLOR_SCHEMES`: Cream & Blush, Sage & Peach, Lavender & Cream, Peach & Sage, Powder Blue & Peach, Warm Linen & Rose. Category colors are picked from those scheme button colors (six swatches).
- History (`HistoryScreen`): a week strip of previous / current / next, hours for Chores and Open only, a per-day category breakdown, and two generic lines (“Chores are a bit heavier this week.” / “You have a good amount of open time this week.”, otherwise “Looking steady so far.”). Open time assumes a fixed 16-hour day, not the user’s day bounds.

Named categories in `DEFAULT_CATEGORIES` today (plus Other, id 0, as the uncategorized fallback):

| id | name | color |
| --- | --- | --- |
| 1 | Chore | `#E8F0E8` |
| 2 | Downtime | `#F8E8E8` |
| 3 | Errand | `#E8EEF8` |
| 4 | Commitment | `#EDE8F5` |
| 5 | Faith | `#F8F0E0` |
| 6 | Project | `#F4C7C3` |

Starter “Work shift” is still Commitment (id 4). There is no Health category.

## Decided direction (not built yet)

Keep the full daily planner free. No ads.

Free:

- Full daily planner
- 3-project limit
- Basic text sharing: time and name only
- Core color schemes
- Light, generic insight reminders (wording and thresholds are fixed)

Paid, later:

- Deeper History insights
- Extra customization
- Advanced sharing (contact groups)
- Stronger unfinished-item tools
- Personalized insight reminders: custom goals, thresholds, and wording
- Future quality-of-life items

Do not build paywalls, accounts, or contact-group sharing until a session is explicitly about paid features. Enforce the 3-project limit when projects are next touched; it is a product rule, not code.

### Categories

Eight named categories. Work and Health are their own categories, each with its own color. Other stays the uncategorized fallback and is not one of the eight.

Keep Chore, Downtime, Errand, Commitment, Faith, and Project. Add Work and Health. Move the “Work shift” starter onto Work.

Offer 10 pastel colors to choose from for category color. That palette is not chosen yet; do not reuse the six scheme button colors as if they were the palette. Scheme selection (the overall look) stays separate from category color.

### Insights / History

Keep scheduling-based insights: totals, heavier and lighter days, extensions, and open blocks. Use the person’s day bounds for open time instead of the hardcoded 16 hours.

Add light, generic reminders. These are not a tracker:

- “You haven’t scheduled any Health time the past two days.”
- “There’s open time tomorrow — the project due date is coming up.”

Start generic. Personalization is premium and stays out of the free build.

## Revisit next

In rough order of fit for how she actually uses the app:

1. Multi-day planning strip, starting at 3 days, plus drag-and-drop rearranging on the timeline.
2. Stronger quick capture from the Day and Home screens.
3. Rhythm helpers. Still fuzzy; do not invent a system. Ask before designing one.
4. Unfinished-item handling. Secondary until there is real usage data. The Home list is enough for now.
5. Basic text sharing as the default (time + name). Contact-based sharing only as a possible paid feature.
6. On-device calendar pull and on-device calendar push as two separate options.
7. The light Health and goal reminders described above (generic on free, personalized on paid).

## Parked

Leave these out:

- Energy or capacity tags
- Supplied prayer or Bible content (Faith stays a category the user fills herself)
- Heavy end-of-day prompts
- Ads

## Working notes for the next session

- Read this file before changing product behavior. `App.js` is the full app; match its calm visual tone (warm neutrals, `#3A3330` text, 16px card radius).
- State is in memory only. A persistence pass is reasonable when a feature needs data to survive reload, and it should stay on device.
- History insights and category colors are the two places the code and these decisions already disagree. Update both together so Work and Health show up in scheduling insights.
- Do not add the parked list back in while implementing a revisit item.
