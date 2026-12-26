# TIME BOXING FOR KIDS
## FINAL PRODUCT & TECHNICAL SPECIFICATION

Version: 1.0 (implementation: Phase 1)
Status: Approved for Development
Platform: Static Web Application
Deployment: GitHub Pages
Language: Indonesian
Target: Children and Parents

---

# 1. PRODUCT VISION

Build a very simple family time-boxing application.

The application allows parents and children to see, organize, and coordinate their daily activities in one shared visual timeline.

The application must be easy enough for children to operate independently.

Three fundamental principles:

1. SIMPLE: No complicated menus, forms, or workflows.
2. VISUAL: Activities are represented by colorful draggable time blocks.
3. SHARED: All family members can see each other's schedules and identify conflicts.

Do not turn this application into a project management system.

# 2. APPROVED DESIGN DECISIONS

These decisions are final and must be followed.

## 2.1 Calendar Layout: LAYERS

Use ONE shared vertical timeline.

Do NOT create permanent columns for each family member.

All activities appear on the same timeline, with profile colors and visual identifiers.

When events overlap in time, automatically arrange them horizontally into temporary side-by-side lanes so that they remain visible.

These lanes are only a visual arrangement mechanism, NOT separate profile columns.

Example:

08:00–09:00
- Blue block: Child 1 — School preparation
- Green block: Child 2 — Reading
- Orange block: Father — Work

All three blocks appear in the same shared calendar area.

When a profile is hidden, its events are hidden from the calendar but remain stored.

When a profile is shown again, its events return.

Shared events must appear only ONCE.

Example:
"Reading Quran Together"

Participants:
- Father
- Child 1

Represent this as one event block with both profile identifiers.

## 2.2 Prayer Calculation: KEMENAG

Use Kemenag/SIHAT as the reference standard.

The application must calculate prayer times locally.

Do not depend on a paid API or a server-side service.

Prayer calculation parameters must be documented and verified against official Kemenag references.

Do not claim that the calculation is an MUI method.

## 2.3 Data Storage: MANUAL TRANSFER

Use LocalStorage.

Provide:

- Export family data to JSON.
- Import family data from JSON.
- Full backup and restore.

No automatic cloud synchronization.

No login.

No user accounts.

No online database.

The same JSON backup can be transferred between phones, tablets, and computers manually.

Importing a backup must show a confirmation before replacing existing data.

The application must warn users that browser storage is local to each device.

# 3. FAMILY PROFILES

Support an arbitrary number of family members.

Default example:

- Father
- Mother
- Child 1
- Child 2
- Child 3

Profile properties:

- id
- name
- emoji
- color
- visible
- createdAt

Features:

- Create profile.
- Edit profile.
- Delete profile with confirmation.
- Show/hide individual profiles.
- Show all profiles.
- Hide all profiles.

Profile visibility is a display preference, not a deletion mechanism.

Profile colors must remain visually distinguishable.

# 4. MAIN INTERFACE

Use a clean and playful interface.

Main navigation:

- Day
- Week
- Month
- Profiles
- Settings

Main calendar header:

- Current date
- Previous date
- Next date
- Today button
- View selector
- Zoom controls

Profile selector:

Display colored profile chips.

Clicking a chip toggles its visibility.

Keep the profile selector accessible without opening another page.

# 5. DAILY TIMELINE

The daily timeline is the primary application interface.

Requirements:

- Vertical time axis.
- One shared calendar canvas.
- Color-coded activity blocks.
- Automatic horizontal positioning for overlapping events.
- Current-time indicator.
- Prayer-time markers.
- Vertical scrolling.
- Adjustable visible time range.

Default visible time range can be configured.

Use a 24-hour time format.

Allow users to navigate to previous and future dates.

## Overlapping layout algorithm

Implement an interval-based layout algorithm.

For every visible event:

1. Determine its start and end.
2. Identify other events that overlap.
3. Group overlapping events into visual clusters.
4. Assign horizontal lanes.
5. Calculate block width and horizontal position.
6. Recalculate positions when events are created, moved, resized, hidden, or deleted.

Use the minimum number of lanes necessary.

Do not confuse visual lane assignment with family profile ownership.

A shared event remains a single event even when it has multiple participants.

# 6. TIME BLOCK INTERACTIONS

This is the highest-priority feature.

Use direct manipulation.

## CREATE

Click or tap an empty timeline area.
Immediately create a temporary event block.

Do not open a modal.

Defaults:

- Title: New Activity
- Duration: 30 minutes
- Snap interval: 10 minutes

Allow the user to resize or move the temporary block immediately.

## MOVE

Drag the center of an event block.

Movement changes its start and end while preserving duration.

## RESIZE

Provide top and bottom resize handles.

Top handle: changes event start.

Bottom handle: changes event end.

## SNAP

Default interval: 10 minutes.
Minimum duration: 10 minutes.
Default duration: 30 minutes.

## EDIT

Click the title or edit icon.

Open a lightweight editor.

Fields:

- Activity title.
- Participating profiles.
- Optional notes.

Save and Delete actions.

Avoid unnecessary fields.

## TOUCHSCREEN

Use Pointer Events API.

Support Android Chrome, tablets, mouse, and stylus.

Use large touch targets, preferably at least 44px.

Prevent accidental page scrolling during active calendar gestures.

While a block is being dragged (moved or resized) and the finger comes within
the edge zone of the timeline frame, the frame itself auto-scrolls slowly in
the direction of the drag, without releasing the block: the block keeps
following the finger plus the scrolled distance. The scroll direction follows
the current drag direction (dragging down near the top edge does not scroll
upward); reversing the finger back out of the direction stops the scroll.

Normal page scrolling must remain available outside the interaction area.

Provide visual feedback while dragging and resizing.

Dragging must not accidentally trigger the edit action.

# 7. CONFLICT DETECTION

Detect conflicts based on shared participants.

An event conflicts with another event when:

- Their time intervals overlap.
- They share at least one profile ID.
- They are not the same event.

Different family members can have simultaneous activities without conflict.

Shared events must not conflict with themselves.

Conflict warnings should be visual and non-blocking.

Do not automatically reject or delete overlapping events.

Recalculate conflicts whenever events change.

# 8. CALENDAR NAVIGATION

## DAILY

Detailed time-blocking interface.

## WEEKLY

Show seven days.
Display activity indicators and allow selection of any day.
Clicking a day opens its daily view.

## MONTHLY

Show:

- Date.
- Event count or indicators.
- Profile colors.
- Special-day indicators.

Clicking a date opens its daily view.

Allow users to create custom special days and holidays.

Do not require an external calendar API.

# 9. ZOOM AND TIME RANGE

Provide simple zoom controls.

Zoom changes the visible time scale, not the actual event duration.

Support:

- Full-day view.
- Morning.
- Afternoon.
- Evening.
- Custom visible time range.

Maintain 10-minute snapping regardless of zoom.

Ensure event blocks remain sufficiently large for touch interaction.

# 10. PRAYER TIMES

Implement a separate prayer calculation module.

Required times:

- Subuh
- Sunrise
- Zuhur
- Asar
- Magrib
- Isya

## Location

Allow manual selection of location.

Store:

- Location name.
- Latitude.
- Longitude.
- Timezone.
- Elevation when available.

Support WIB, WITA, and WIT.

Default location should be configurable by the user.

Do not require GPS permission.

## Calculation

Use verified Kemenag/SIHAT calculation references.

Document the exact calculation parameters.

Support configurable parameters where applicable:

- Fajr angle.
- Isha angle.
- Asr shadow factor.
- Elevation correction.
- Ihtiyati adjustment.
- Timezone.

Do not invent parameter values.
Do not hardcode prayer times for one city.
Calculate for the selected date and location.
Use a reliable JavaScript calculation library or a properly tested local implementation.

The application must work without internet after its initial deployment, except for obtaining future software updates.

## Prayer timeline

Prayer markers extend across the shared timeline.
They are special system-generated markers.
They cannot be dragged, resized, or deleted as normal events.
They may be hidden or shown.
Users can create ordinary activities around prayer times.
Allow a configurable visual preparation period before prayer if needed.

Official reference: https://sihat.kemenag.go.id/

If official data is available for comparison, use it to validate calculated results.
Do not claim verified accuracy without testing.

# 11. THEMES

Create four themes:

1. Sky & Mint
2. Candy
3. Lavender
4. Nature

Use CSS variables.
Themes should be colorful, playful, readable, and calm.
Avoid excessive animations and decorative elements.

# 12. DATA MODEL

Family profile: id, name, emoji, color, visible, createdAt.

Event: id, title, start, end, profileIds, note, createdAt, updatedAt.

Special day: id, title, category, startDate, endDate, note, updatedAt (0.9.0 range model; legacy id/date/title/type entries are normalised into it — see §22.21).

Settings: activeTheme, currentView, selectedDate, visibleTimeRange, snapInterval, location, prayerSettings.

Use a consistent local datetime representation.
Avoid accidental timezone conversion when serializing and restoring calendar events.
Use unique IDs.
Implement a data schema version.

# 13. LOCAL STORAGE AND JSON

Use LocalStorage.
Automatically save changes after every successful operation.

Implement:

- Export complete family data.
- Import complete family data.
- Validate imported JSON.
- Confirm before replacing current data.
- Reset application with confirmation.

Use a documented JSON schema.

Export must include profiles, events, special days, and relevant settings.
Do not include temporary UI state.
Import must reject malformed or unsupported data.
Never silently overwrite data.

Display a clear warning:

"Data tersimpan di browser perangkat ini. Untuk memindahkan data ke perangkat lain, gunakan Ekspor dan Impor JSON."

# 14. RESPONSIVE DESIGN

Primary devices:

- Android phones.
- Android tablets.
- Desktop browsers.

Prioritize mobile-first design.
Ensure that the shared timeline remains usable on narrow screens.
Do not make event blocks too narrow or too small to touch.
Horizontal lane overflow must be handled gracefully.
Test on Android Chrome.

# 15. PROJECT STRUCTURE

time-boxing-for-kids/

  index.html
  manifest.webmanifest      # PWA manifest (start_url/scope ./, 4 ikon PNG)
  sw.js                     # service worker (precache app shell, network-first)
  README.md
  SPEC.md

  css/
    main.css
    themes.css
    calendar.css
    responsive.css

  js/
    app.js
    pwa.js                  # registrasi SW + kartu "Pasang aplikasi"
    state.js
    storage.js
    profiles.js
    calendar.js
    time-blocks.js
    drag-resize.js
    layout-engine.js
    conflicts.js
    prayer-times.js
    prayer-settings.js
    navigation.js
    themes.js
    export-import.js

  lib/
    prayer-calculation/

  data/
    cities.json             # 514 kab/kota (dimuat lazily, ikut cache app shell)

  assets/
    favicon.svg
    icons/                  # icon-192/512.png, icon-maskable-192/512.png,
                            # apple-touch-icon.png, sumber SVG

The structure may be adjusted if necessary, but maintain clear module separation.

# 16. DEVELOPMENT PHASES

Build incrementally.

## PHASE 1 — FOUNDATION

- Application shell.
- Family profiles.
- Show/hide profiles.
- Shared timeline layout.
- Themes.
- LocalStorage.

## PHASE 2 — TIME BLOCKING

- Create events.
- Move events.
- Resize events.
- Edit events.
- Delete events.
- 10-minute snapping.
- Touchscreen support.

## PHASE 3 — LAYOUT AND CONFLICTS

- Overlap detection.
- Dynamic horizontal lane assignment.
- Shared events.
- Conflict warnings.
- Profile visibility recalculation.

## PHASE 4 — CALENDAR NAVIGATION

- Daily view.
- Weekly view.
- Monthly view.
- Date navigation.
- Zoom and visible time ranges.
- Special days.

## PHASE 5 — PRAYER TIMES

- Location settings.
- Local calculation.
- Kemenag parameter verification.
- Prayer timeline markers.
- Test against official references.

## PHASE 6 — DATA MANAGEMENT

- JSON export.
- JSON import.
- Validation.
- Backup and restore.
- Data migration.

## PHASE 7 — FINALIZATION

- Responsive optimization.
- Android testing.
- Performance testing.
- Installable PWA (manifest, icons, service worker, offline app shell, install UI).
- README documentation.
- GitHub Pages deployment.

Do not proceed to the next phase until the current phase passes its acceptance tests.

# 17. ACCEPTANCE TESTS

1. Five or more family profiles can be created.
2. Profiles can be independently shown and hidden.
3. All visible profiles share one timeline.
4. Simultaneous events are automatically arranged into visible lanes.
5. One shared event can belong to multiple profiles.
6. Shared events are never duplicated.
7. Events can be created without opening a modal.
8. Events can be moved by dragging.
9. Events can be resized from both ends.
10. Movement snaps to 10-minute intervals.
11. Conflicts are detected based on shared participants.
12. Hiding a profile does not delete its events.
13. Daily, weekly, and monthly views work.
14. Prayer times update when location or date changes.
15. Prayer markers cannot be accidentally moved.
16. Themes can be changed.
17. Data survives browser refresh.
18. JSON export and import work correctly.
19. Application works on Android Chrome.
20. Application deploys successfully to GitHub Pages.
21. No backend, login, or online database is required (phase 6 adds optional
    account-less sync via a short Kode Sinkron; all other features remain local).
22. The app is installable as a PWA and, after the first successful visit, its
    app shell opens offline from cache while family data stays in LocalStorage.

# 18. GITHUB DEPLOYMENT

Repository name: time-boxing-for-kids
Application title: Time Boxing for Kids
Use GitHub Pages.
Ensure all asset and module paths work when deployed under a GitHub repository subpath.
Do not assume the application is hosted at the domain root.
Document deployment instructions in README.md.

# 19. CODING AGENT WORKFLOW

Before coding: inspect the project directory, read the specification, create an implementation plan, identify risks, create SPEC.md, start Phase 1.
During coding: keep it simple, avoid unnecessary dependencies, do not add unrequested features, test every phase, document decisions, never fake prayer results, never report untested features as complete.
After each phase provide: features implemented, files created/modified, tests performed, results, remaining issues.
At the end provide: complete README.md, final SPEC.md, deployment instructions, testing report.

# 20. CRITICAL DEVELOPMENT NOTES & WORKFLOW

## 20.1 LAYERED EVENT LAYOUT ALGORITHM
No event may be completely hidden behind another event. Overlapping blocks remain visible and selectable. Dynamic lane assignment. Recalculate on create, move, resize, delete, hide. Shared events stay a single event. Use the minimum number of lanes. Works on narrow screens. Test 2, 3 and 5 simultaneous activities.

## 20.2 ANDROID TOUCHSCREEN TESTING
Drag and resize must be tested on actual Android touchscreen devices, not only desktop emulation. Test create, move, resize both ends, scroll, profile switching, edit/delete, and accidental-click prevention. Use Pointer Events API. Do not declare drag-and-resize complete before touchscreen testing.

## 20.3 PRAYER TIME CALCULATION VERIFICATION
Document every parameter, identify the authoritative Kemenag/SIHAT reference, verify against official schedules, test multiple dates/locations, document discrepancies. Never invent parameters. Never claim official accuracy without verification. If official reference data is unavailable, document the limitation.

# 21. DEVELOPMENT WORKFLOW — IMPORTANT

Do not build the entire application in one coding session. Build incrementally.
FIRST TASK: PHASE 1 ONLY.

**Final instruction: Do not implement Phase 2 or later until explicitly instructed by the user.**

---

# 22. IMPLEMENTATION NOTES — PHASE 1

These notes document the decisions taken for the Phase 1 build. They are part of the specification for the implementation.

## 22.1 Scope of this build

Implemented: application shell and navigation, family profile CRUD, per-profile visibility, show all / hide all, one shared vertical day timeline, profile-coloured event blocks (shared events rendered once with all participants), current-time indicator, reading of existing events from storage, four themes, LocalStorage persistence with automatic save, a temporary full-screen Focus mode for the calendar, **Phase 2 direct manipulation (create, move, resize, edit, delete events with 10-minute snapping and Pointer Events touch support)**, **Phase 3 overlap lanes plus participant conflict warnings**, and the **compact single-row chrome described in §22.13**.

Explicitly deferred (per Section 21): week/month views, special days, zoom and time-range presets (Phase 4); prayer times (Phase 5); JSON export/import and reset (Phase 6). Placeholders are labelled in the UI instead of pretending to work.

## 22.2 Module structure (Phase 1 + 2 + 3)

- `js/app.js` — bootstrap, delegated UI events, dialogs, toasts, cross-module wiring.
- `js/state.js` — single in-memory store, save-after-mutation, subscribe/notify.
- `js/storage.js` — LocalStorage read/write, defaults, seed data, schema version, normalization.
- `js/profiles.js` — profile chip bar and Profiles page rendering.
- `js/calendar.js` — shared day timeline rendering, now indicator.
- `js/layout-engine.js` — day bounds, interval cluster lane assignment (Phase 3), block model with lane/laneCount/leftPercent/widthPercent and per-block conflicts.
- `js/conflicts.js` — conflict detection: overlapping intervals plus at least one shared participant (SPEC §7).
- `js/navigation.js` — date arithmetic, date label, view switching.
- `js/themes.js` — theme registry and application.
- `js/ui.js` — small helpers: toast, confirm dialog, escape-safe HTML.
- `js/utils.js` — date/time/colour helpers (no timezone conversion).
- `js/event-editor.js` — lightweight editor dialog for one activity (title, participants, notes). Times edited on timeline, not here.
- `js/event-interactions.js` - pointer-based gestures for day timeline: create on empty tap, hold-and-drag to move, handles to resize, tap to edit. Uses Pointer Events; `touch-action: pan-y pinch-zoom` on blocks so a swipe still scrolls.

Files reserved for later phases are not created yet, so no dead code ships.

## 22.3 Datetime representation

All event times are stored as **local wall-clock strings without a timezone**: `YYYY-MM-DDTHH:mm`.

Dates are stored as `YYYY-MM-DD`. No `Date.parse()` of stored values is used; strings are split and reconstructed with `new Date(y, m-1, d, hh, mm)`. This prevents UTC shifting when a backup moves between devices or timezones. 24-hour format everywhere. Phase 1 renders single-day events; an end time equal to `00:00` is clamped to the end of the day for display.

## 22.4 LocalStorage schema

Key: `timeboxing-kids:data`

```json
{
  "schemaVersion": 1,
  "profiles": [
    { "id": "prof_...", "name": "Ayah", "emoji": "👨", "color": "#2F80ED", "visible": true, "createdAt": "2026-11-18T08:00:00.000Z" }
  ],
  "events": [
    { "id": "evt_...", "title": "Sarapan bersama", "start": "2026-11-18T07:00", "end": "2026-11-18T08:00", "profileIds": ["prof_a", "prof_b"], "note": "", "createdAt": "...", "updatedAt": "..." }
  ],
  "specialDays": [
    { "id": "special_...", "title": "Libur sekolah semester ganjil", "category": "school", "startDate": "2026-12-25", "endDate": "2027-01-05", "note": "", "updatedAt": "..." }
  ],
  "settings": {
    "activeTheme": "sky-mint",
    "currentView": "day",
    "selectedDate": "2026-11-18",
    "visibleTimeRange": { "start": "00:00", "end": "24:00", "preset": "full" },
    "snapInterval": 10,
    "location": { "name": "", "latitude": null, "longitude": null, "timezone": "Asia/Jakarta", "elevation": null },
    "prayerSettings": { "method": "kemenag", "fajrAngle": null, "ishaAngle": null, "asrShadowFactor": null, "elevationCorrection": true, "ihtiyatiMinutes": 0, "showMarkers": true, "preparationMinutes": 0 }
  }
}
```

`createdAt`/`updatedAt` audit timestamps use ISO 8601 UTC because they are metadata, never used for calendar placement. Prayer settings are present as placeholders with `null` values: **no parameter has been invented and no prayer time is calculated in Phase 1.**

`specialDays` holds manual special days (0.9.0, §22.21): `startDate`/`endDate` are inclusive `YYYY-MM-DD` keys, with `endDate === startDate` meaning one day; `category` is one of `national`, `collective`, `religious`, `school`, `birthday`, `other`; `title` is capped at 60 characters and `note` at 200. `normalizeData` also accepts legacy `{ id, date, title, type }` records and converts them (`date` → `startDate` = `endDate`; `type` `holiday`/`birthday`/`special` → `national`/`birthday`/`other`). An invalid date drops the entry and an `endDate` earlier than `startDate` is clamped to `startDate`.

On first run the store is seeded with five profiles (Ayah, Ibu, Anak 1–3) and seven sample activities for the current day, including one shared activity with multiple participants. Seed data is written only when the key is absent. Seed profiles and events carry explicit `id`/content definitions in `storage.js` (`SEED_PROFILE_DEFS`, `SEED_EVENT_DEFS`); `isUntouchedSeedProfile`/`isUntouchedSeedEvent` recognise a sample that was never edited (exact default fields, `visible: true` for profiles, and `updatedAt === createdAt`, tolerating legacy profiles without `updatedAt`), and `stripUntouchedSeed(data)` returns a copy without those untouched samples. Sync join uses this helper so starter samples never overwrite or leak into an existing sync room; editing any field (or a timestamp changing) makes the entity real user data. If the stored JSON cannot be parsed, the raw text is copied to `timeboxing-kids:data:corrupt-backup` before a fresh store is created, so nothing is silently destroyed.

## 22.5 Shared timeline rules (Phase 1)

- One canvas, no permanent per-profile columns.
- An event is drawn once, no matter how many profiles participate.
- A visible event is drawn when at least one participant profile is visible.
- An event with no participants (possible after deleting a profile) stays visible as a neutral block.
- Hiding all profiles hides all participant events and leaves data untouched.
- Overlaps are arranged into temporary horizontal lanes by the Phase 3 algorithm in §22.12; lanes are never profile columns.

## 22.6 Theming

CSS custom properties on `[data-theme]` in `css/themes.css`. Themes: `sky-mint`, `candy`, `lavender`, `nature`. Theme choice is stored in settings and applied before first paint by a small inline bootstrap in `index.html` to avoid a flash.

## 22.7 Focus mode (layout enhancement)

A "Mode fokus" item in the profile bar's `⋯` menu (see §22.13) toggles a temporary full-screen layout: the app header, calendar toolbar, profile bar, footer and timeline legend are hidden, and the timeline card grows to fill `100dvh` with page scrolling disabled. A compact bar at the top keeps date navigation (‹ ›), "Hari ini", and "Keluar fokus"; `Esc` also exits.

Decision: Focus mode is **temporary UI state**, held in memory only. It is deliberately not written to `settings`, not included in the LocalStorage schema, and not exported. A reload starts unfocused, and switching to the Profiles or Settings page exits Focus mode automatically. Only the calendar views (Day, and later Week/Month) can be focused.

## 22.8 Viewport-locked shell (footer always visible)

The app is a single viewport-height column: `.app` is `height: 100dvh` with `overflow: hidden`, so the document itself never scrolls. The footer sits in normal flow at the bottom of that column instead of being `position: fixed`, so it can never cover timeline content and is always on screen at any browser zoom level.

- `.app-main` is the only scrolling region for the Profiles and Settings pages.
- The day timeline fills the leftover height: `.view`, `.calendar-stage` and `.timeline-card` grow (`flex: 1 1 auto`), and `.timeline-scroll` is `flex: 1` with no pixel `max-height`; scrolling happens inside the timeline card only.
- `.timeline-card` keeps a `min-height` (240 px, 190 px on very short screens). If the chrome cannot fit — very high browser zoom or a short landscape window — `.app-main` scrolls the page area while the footer stays pinned at the bottom of the screen.
- Short viewports (`max-height: 700px / 640px / 560px / 480px`) compress the chrome: brand mark and subtitle shrink, gaps tighten, the profile bar becomes one horizontally scrolling row, the date label stops wrapping, and the hour height drops.
- The toast sits `58px` above the bottom so it clears the footer.

## 22.9 Timeline geometry (hour lines, labels, blocks)

One coordinate system for the whole day: the canvas is exactly 24 × `--hour-height` tall with no top or bottom padding. `.event-layer` covers that same box, so block `top`/`height` percentages map 1:1 to minutes and blocks land exactly between their hour lines.

- Hour labels are `position: absolute` at `top: calc(var(--hour-height) * hour)` inside the gutter; they scroll with the canvas and always sit on their own line, never piling up.
- The grid background starts at `background-position: 0 0`, so the 00:00 line is the very top of the canvas. A finer minor grid (solid lines at 62% opacity of the grid-line color) runs between the hour rules on both `.timeline` and `.week-col-track`; its step follows the measured hour height, so the lines stay at least ~10 px apart: 30-minute steps under 40 px, 15-minute at 40–59 px, 10-minute at 60–119 px, 5-minute at 120 px+ (synced in `syncGridDetail()` inside `js/zoom-gesture.js`, called by `refreshBlockDetail()` after zoom/render/resize). The active step is exposed as `data-grid-step` on the grid element. In Day the 30-minute dashed line from `.hour-row::after` is kept in addition.
- No `padding-bottom` on `.timeline`: the canvas ends at 24:00. The last label (23:00) stays reachable because the 23:00–24:00 row still scrolls into view.
- Tap-to-create uses `canvas.getBoundingClientRect().height` (exactly 24 hours), so a tap lands on the minute it points at.

## 22.10 Phase 2 — Time Blocking (direct manipulation)

**New modules:**
- `js/event-editor.js` — lightweight editor dialog (title, participants, notes). Times are NOT edited here; they are manipulated directly on the timeline.
- `js/event-interactions.js` — all pointer-based gestures for the day timeline.

**Interaction model (SPEC.md §6):**
- Tap/click empty area on the time canvas → creates a 30-minute block at the snapped time (10-min interval from settings, default 10). Minimum duration 10 min.
- Drag middle of a block → move (preserves duration). Snaps to interval.
- Drag top/bottom resize handle → change start or end. Snaps to interval, enforces 10-min minimum.
- Tap a block or its pencil button → opens event editor dialog (title, participants checkboxes, notes). Save/Delete actions live here. Opening the dialog focuses the dialog container itself (`tabindex="-1"`, no outline), never the title input or notes textarea, so mobile browsers do not raise the soft keyboard until the user taps a field; the title is not auto-selected. Validation on save with an empty title still focuses the title input.
- All gestures use **Pointer Events** (mouse, touch, pen, stylus). `touch-action: pan-y pinch-zoom` on `.event-block` and `.event-resize`, so a vertical swipe over a block still scrolls the timeline and page pinch-zoom stays available.
- During gesture: block gets `is-gesturing` class (shadow, z-index), resize strips thicken (and edit button hides), live time and duration labels update.
- Click suppression: `suppressClickUntil` (500 ms) is set only after a **real** move/resize (or after a swipe is recognised), so a plain tap or mouse click still opens the editor.

**Implementation details:**
- Snap interval read from `settings.snapInterval` (candidates 5, 10, 15, 30; default 10) via `snapMinutes()` in `utils.js`.
- New block ID via `uid('evt')`; times stored as local wall-clock strings `YYYY-MM-DDTHH:mm` (no timezone).
- Updates go through `state.update()` → immediate LocalStorage persist → subscribers re-render.
- Editor dialog (`#eventDialog`) uses the existing confirm/toast infrastructure from `ui.js`.
- Editor avoids the on-screen keyboard: the viewport meta includes `interactive-widget=resizes-content` (Android Chrome shrinks the layout viewport), and while the dialog is open `js/event-editor.js` tracks `window.visualViewport` (`resize`, `scroll`), window `resize`, and `focusin` (sync immediately and after 350 ms for the keyboard animation). It exposes the visible height and center as `--event-dialog-height` / `--event-dialog-center` on the dialog; CSS positions `.event-dialog` fixed with `top: var(--event-dialog-center)`, `translateY(-50%)`, and `max-height: min(100dvh - 32px, var(--event-dialog-height) - 32px)` (same max-height on `.dialog-body`, which scrolls internally). The center is `visualViewport.offsetTop + height / 2`, so an overlay keyboard and a panned visual viewport (iOS-style) are both handled; the focused field is scrolled into view inside the form. Tracking is detached on dialog `close` (ignored if the dialog was immediately reopened). No change to the initial dialog focus behavior above.
- No modal for creation — the block appears instantly and is editable in place.

**UI affordances added:**
- Resize strips (`.event-resize-start`, `.event-resize-end`) are always visible as small faded pills (20×2 px, opacity 0.3) centered on the top/bottom edges. A strip only enlarges and strengthens when it is the one being resized (34×6 px, opacity 0.85); moving the block with a different part of the block leaves the strips at their idle size, and the resting look never changes with hover. Only the handle hit area (48×12 px around that pill) starts a resize, so holding anywhere else on the block moves it; touch still needs the 380 ms hold before resizing.
- Edit button (`.event-edit`, pencil icon) top-right of each block.
- Duration label inside each block: `.event-duration-inline` after the time range for blocks ≥ 60 min, `.event-duration-chip` beside the title for compact blocks (< 60 min, where the time line is hidden). Format: `30 mnt`, `1 j`, `1 j 30 mnt`.
- Legend hint: "Ketuk area kosong untuk menambah · tahan blok untuk memindah".
- Empty-day notice changed to prompt creation: "Ketuk area kosong di timeline untuk membuat kegiatan 30 menit."

## 22.11 Gesture arbitration (swipe vs. hold)

The first Phase 2 build started a drag as soon as the finger moved 12 px, so scrolling the timeline by swiping over a block moved the block instead. The revised model separates the two intents:

| Pointer | Down | Move before hold completes | Hold completes (380 ms) | Move after hold | Release |
| --- | --- | --- | --- | --- | --- |
| Touch / pen | starts a 380 ms timer, no visual change | > 10 px travel → **swipe**: timer cancelled, native scroll takes over, click suppressed 400 ms | `is-gesturing` armed (+10 ms vibration), `touchmove` made non-passive and cancelled | block follows the finger vertically, snapped to the interval | saves once, then suppresses the click 500 ms |
| Mouse | armed immediately | — | — | same as above | same as above |

Implementation notes:
- `LONG_PRESS_TOLERANCE_PX = 10` (a swipe) and `LONG_PRESS_DELAY_MS = 380` (a hold) in `js/event-interactions.js`; `DRAG_THRESHOLD_PX = 8` is the dead zone after the hold so the block does not jump on the first snapped step.
- The drag anchors at the activation point and only then applies `deltaY`, so the first move event cannot shift the block.
- A fast flick that arrives as one coalesced move is handled on `pointerup`: the pending delta is applied before saving.
- While a drag is active, `window` gets a non-passive `touchmove` listener that calls `preventDefault()`, so the page cannot scroll under the finger.
- A native scroll makes the browser fire `pointercancel`; the preview is reset and nothing is saved.
- Pointer listeners live on `window` (filtered by `pointerId`) so the finger may leave the block; pointer capture is requested only once the hold completes, and is best-effort.
- `navigator.vibrate(10)` gives a haptic cue when the hold completes (Android); failures are ignored.
- Auto-scroll during an active move/resize: `startGesture()` looks up the enclosing `#timelineScroll` frame and keeps a `requestAnimationFrame` loop (stopped in `cleanup()`). Once movement passes `DRAG_THRESHOLD_PX` (`moved = true`) the scroller position is recorded as `scrollBase` and the loop starts. On each frame it reads the frame rect, computes the hot zone as `clamp(height * 0.14, 44, 88)` px from the top/bottom edge, and only scrolls when the drag direction (`moveDir`, the sign of recent vertical finger travel, flipped after 3 px of travel the other way) points toward that edge: upward inside the top zone or downward inside the bottom zone. Scroll speed grows from 48 px/s at the inner edge of the zone to 240 px/s at or past the frame edge (`minSpeed + (maxSpeed - minSpeed) * depth^2`), scaled by frame delta time capped at 50 ms, so it stays slow and controlled. Each frame that changes `scrollTop` recomputes the preview from `(lastPointerY - anchorY + (scrollTop - scrollBase)) / pixelsPerMinute`, keeping the block tied to the content under the finger and snapping to the interval as usual; the live time label, save on release and pointer-cancel restore path are unchanged. Dragging in the middle of the frame or inside the hot zone in the opposite direction never scrolls, and the loop stops on release, cancel or abandonment.

## 22.12 Phase 3 — overlap lanes and conflicts

**Lane algorithm (`js/layout-engine.js`)**

1. Visible events are sorted by start, then by longer duration, then by id.
2. Clusters: a new cluster starts when an event begins at or after the latest end in the current cluster, so clusters never overlap.
3. Inside a cluster each event takes the first lane whose last event ended at or before its start; if none is free, a new lane is added. First-fit by start time uses the minimum number of lanes for interval graphs.
4. Every block in a cluster shares the same `laneCount`; `leftPercent = lane / laneCount * 100` and `widthPercent = 100 / laneCount`. Blocks are inset 3 px per side, giving 6 px between lanes.
5. Recalculation is automatic: every state change re-renders the day, so create, move, resize, delete and profile show/hide all rebuild lanes.

**Conflicts (`js/conflicts.js`)**

- Overlap is strict (`start < otherEnd && otherStart < end`), so back-to-back events do not conflict.
- A conflict also needs at least one shared profile id; neutral blocks without participants never conflict.
- A shared event never conflicts with itself, and each pair is reported once per event.
- Detection runs on visible blocks only, so hiding a profile also removes its conflicts.
- Output is visual and non-blocking: dashed amber border plus a ⚠ marker (which replaces the pencil), a `title`/`aria-label` naming the conflicting event and shared participants, a day-level notice ("N jadwal bentrok"), and a legend entry. Nothing is rejected or deleted.

**Narrow screens**

- `data-lanes` is rendered on each block. On viewports ≤ 720 px a 2-lane block drops avatars, inline duration, note icon, and (when compact) the duration chip and ⚠, keeping the time and a two-line title.
- 3+ lanes switch to a single row (title + duration) and hide the pencil; 4+ lanes also hide the duration.
- Five lanes at 390 px give ≈47 px per block — above the 44 px touch minimum — and long titles clamp to two lines.

## 22.13 Compact chrome above the canvas

The panels above the timeline are intentionally compressed so the canvas keeps most of the viewport; the footer stays in normal flow.

- **Header** is one row on every width: 36 px brand mark on phones, tagline hidden below 860 px, mobile padding reduced to 6 px (≈55 px tall at 390 px).
- **Toolbar** is one row on phones: previous/next, the date headline, a **calendar icon whose centre shows today's date**, and a native `<select>` (`Hari ▾`). Tapping the icon returns to today; it always shows today even while browsing another date, and refreshes at midnight from the 30-second clock. The headline renders three ways from the same data — long (`Rabu, 18 November 2026`), short (`Rab, 18 Nov`) ≤ 620 px and tiny (`18 Nov`) ≤ 300 px — switched purely with CSS, so no resize listener exists. From 621 px up the original segmented Hari/Minggu/Bulan switch is shown instead of the select.
- **Profile bar** is one row: the chip strip is the only horizontally scrolling part and the `⋯` trigger stays pinned. `Tampilkan semua profil`, `Sembunyikan semua profil`, `Hari ini` and `Mode fokus` live in that `<details>` menu. The menu closes when an item is used, when the tap lands outside it, or when focus mode hides the bar.
- **Conflict notice** collapses to one compact row (`⚠ 2 jadwal bentrok · Anak 1, Anak 2 ›`). Tapping it toggles every conflicting pair inline; the state is transient and resets on the next render.
- **Floating notices**: day notices (empty day, hidden profiles, hidden events) and the conflict notice render in `.notice-layer`, absolutely positioned over the top of the timeline card with `backdrop-filter: blur(8px) saturate(170%)` and a white gradient that averages ≈18% opacity (≈82% transparent; the amber conflict variant averages ≈39%). They no longer take layout height, so the canvas keeps its full height. Each has a 44 px close button; dismissing hides that notice for the selected date until the page reloads, and the layer keeps `pointer-events: none` so taps pass through to the timeline.
- **Narrow fallbacks**: ≤ 300 px hides the today icon (the `⋯` menu keeps a "Hari ini" entry, so the shortcut is never lost); ≤ 250 px wraps the view picker onto its own row.
- Notices no longer consume vertical space, so an empty day keeps the same canvas height as a day with events.

**Date icon**

- No icon library ships a live date: Material Symbols `event` is a calendar with a fixed "17", and every `calendar-date` glyph in Iconify (Tabler, Lucide, Fluent, Solar, …) uses a dot or a generic mark. The glyph therefore follows the Lucide/Tabler calendar outline (MIT) and the day number is rendered as an SVG `<text>` node, keeping the app dependency-free and theme-aware.
- The number is written by `renderTodayIcon()` in `js/app.js` from `todayKey()` and refreshed with the existing 30-second clock, so a tab left open across midnight stays correct. `aria-label`/`title` name the full date (`Kembali ke hari ini, Kamis, 19 November 2026`).
- One- and two-digit days share the same font size; the number sits below the header band so it never collides with the binder rings.

## 22.14 Phase 5 — prayer markers (first pass)

- `js/prayer-times.js` calculates times locally with no network and no city table:
  solar declination and the equation of time (NOAA approximation) feed the hour-angle
  formula for each altitude. Kemenag criteria are the defaults when a saved parameter
  is missing: Fajr −20°, Isha −18°, Asr shadow ratio 1 (Shafi'i), ihtiyati 2 minutes.
  Legacy stored `ihtiyatiMinutes: 0` is migrated to 2. A location without
  coordinates (`latitude`/`longitude` null or undefined) returns `null`, so no
  prayer markers or bands are drawn until a city is chosen.
- Validation: Bandar Lampung (−5.3833, 105.2667, WIB) vs. the published Kemenag-style
  schedule for 2026-11-01 / 23 / 30 — Subuh, Dzuhur, Ashar, Maghrib and Isya are all
  within 1 minute.
- Location picker: the 15 hand-checked presets remain as "Populer" shortcuts, plus
  a lazily fetched `data/cities.json` containing all **514 regencies/cities** with
  coordinates and IANA timezone (≈35 KB raw, ≈10 KB gzipped). `js/city-data.js`
  fetches it only when Settings opens, applies the page's `?v=` asset version,
  and provides word-based search (name + province) capped at 30 results. The
  source is `emsifa/api-wilayah-indonesia` (MIT, derived from Kepmendagri/BIG);
  elevations are normalised to 0 because applying them shifted the Bandar Lampung
  Maghrib reference by 2–3 minutes.
- The picker also offers **Gunakan lokasi saya** (`navigator.geolocation`): the GPS
  coordinate is stored with id `gps`, and the nearest dataset city supplies its
  timezone. Denied permission falls back to a toast and manual selection. Only the
  chosen city (id, name, coordinates, timezone) is written to localStorage.
- Settings → **Jadwal shalat** has an in-app city picker (`<details>` + option buttons,
  never the Android system `<select>`), a five-row preview for the selected date, and
  a `Garis shalat tampil` toggle backed by `settings.prayerSettings.showMarkers`.
- Day view renders `.prayer-layer` / Week renders `.week-prayer-layer` with one
  `.prayer-line` per prayer at `top: (minutes / 1440) * 100%`. The layer floats **above** event blocks and the
  now-line (`z-index: 8`; dragged blocks and callouts still win). Each line is a
  2 px dashed rule at ≈28% opacity, and the pill label is centred on that line —
  horizontally at the canvas midpoint and vertically straddling it — with a
  translucent (`≈68%`) blurred background so any text it must cross stays faintly
  readable. `positionPrayerLabels()` in `js/zoom-gesture.js` re-measures the real
  text extents (via a DOM `Range`, not the full-width block) that share each
  balloon's vertical band and slides the balloon to the nearest clear spot —
  usually just past the title's right edge — keeping a 6 px gap. It only accepts
  an overlap when no free gap exists, and re-runs on zoom, resize and re-render.
  The markers are `aria-hidden`, never draggable/resizable. There is no
  "Waktu shalat" legend item in Day view and no dashed-line explanation in Week
  view; the colored prayer pills already identify the lines.
- Current-time indicator: Day renders `.now-line` inside `.event-layer` and Week
  renders `.week-now` inside today's `.week-col-track`, both positioned by
  `nowPlacement()` as a fraction of the day including seconds and fractional
  seconds. The Day line's `.now-label` shows `HH:mm:ss`. `refreshNowIndicator`
  (called on focus, visibility change, and a 1 s `startClock` tick aligned to the
  next second while visible)
  updates the existing Day line's `top` and `.now-label` in place, inserts the
  line if missing for today, removes it on other dates, and moves `.week-now`
  markers in Week view without re-rendering the calendar. The timeline legend
  intentionally has no items for the current-time line/red dot, prayer times,
  or shared activities, because their markers and labels already identify them;
  it keeps only the conflict warning (when present), the gesture hint, the zoom
  reset button, and the visible-activity count.
- Scope note: markers render in **Day and Week**. Week shows one set of lines
  across all seven columns, calculated for the selected date, with compact
  name-only balloons (full `name · HH:mm` in the title tooltip) that use the same
  dynamic text-avoidance as Day. Month view has no prayer lines. Each
  prayer renders a 25-minute band: two boundary rules (1 px dashed, 16% primary
  opacity) at −5 min and +20 min around the prayer, with the middle (the
  25-minute window) tinted at 7% primary — `.prayer-band`, `.prayer-bound-start`
  and `.prayer-bound-end` — alongside the 2 px dashed center line. `js/calendar.js`
  emits `.prayer-band` and both `.prayer-bound` rules before the `.prayer-line`;
  `positionPrayerLabels()` only drives `.prayer-line` elements, so the new rules
  never move or overlap.

## 22.15 Phase 6 — JSON export/import (implemented)

- Module: `js/data-transfer.js` (no Supabase dependency), wired in `js/app.js`
  (`initDataTransfer`). Export snapshot: `schemaVersion`, `profiles`, `events`,
  `specialDays`, `settings` (no internal UI state or pre-import backup).
- Import: max 2 MB; JSON is parsed and validated with `normalizeData` before any
  active data is touched; a file is accepted only if it contains at least one of
  `profiles` / `events` / `specialDays`; malformed/unsupported files show an
  error message and toast. Invalid entries dropped by normalisation are counted
  and reported in the summary dialog.
- Merge: by `id` per list; newer `updatedAt`/`createdAt` wins; device settings
  stay unchanged; events whose profile references disappear are cleaned; the
  operation is idempotent. Special-day records are validated with the range
  rules in §22.21 on both export and import/merge, so new range entries and
  legacy `type` entries round-trip through merge/replace.
- Replace: confirmation dialog first; current data is stored in
  `timeboxing-kids:data:pre-import-backup` before replacement; the backup row and a
  "Pulihkan data itu" action appear in Settings → Penyimpanan data (restore
  also asks for confirmation).
- Storage card shows counts, data size and storage status; import/export
  messages appear inline (`#dataStatus`) and as toasts.

## 22.16 Optional sync — Kode Sinkron + QR + share link (implemented)

**Why not accounts.** Supabase Google OAuth was tried (migration 0005) and then
dropped: Google Cloud Console required a billing card. Sync must be free, without
an account, and without a card. Migration `0006_tbk_sync_codes.sql` drops the
0005 objects (`tbk_user_push`, `tbk_user_pull`, `tbk_user_sync`) and introduces
the code-based design. Migrations 0002–0004 were already replaced by 0005.
Migration `0007_tbk_sync_realtime.sql` adds real-time change notifications via
Supabase Realtime broadcast (see below). The backend lives in the `quran-poems` Supabase project (same project as before,
`cztxiwuhrmjmisqfshwl`); other tables in that project are untouched.

**Code.** 10 random characters (≈50 bits) from the ambiguous-free alphabet
`0123456789ABCDEFGHJKMNPQRSTVWXYZ` (no I, L, O, U); displayed `XXXXX-XXXXX`.
Normalisation: uppercase, strip non-alphanumerics, `O→0`, `I/L→1`; a code is
valid only if exactly 10 characters remain in the alphabet. Server stores only
`SHA-256('TBK-SYNC-V2:' || code)` in `tbk_sync_spaces.code_hash` (unique).
`tbk_sync_create()` retries up to 5 times on a collision.

**Database objects.**

- `tbk_sync_spaces (id, code_hash, doc jsonb, revision bigint, created_at,
  updated_at, realtime_topic text unique not null default random 128-bit hex)`
  with `pg_column_size(doc) <= 524288`; RLS enabled and all
  privileges revoked from `public, anon, authenticated`.
- `tbk_sync_attempts (bucket pk, failures, window_started, updated_at)`; RLS
  enabled and revoked from `public, anon, authenticated`.
- RPCs (SECURITY DEFINER, `search_path = ''`, execute only for `anon`):
  - `tbk_sync_create()` → `{code, revision: 0, doc: {}, realtime_topic}`. Limit
    10 creations per IP hash per 10 minutes.
  - `tbk_sync_pull(p_code)` → `{found:false}` or
    `{found:true, revision, doc, realtime_topic}`.
  - `tbk_sync_push(p_code, p_doc, p_revision)` → `{ok:true, revision}`,
    `{ok:false, reason:'not_found'}` or `{ok:false, reason:'conflict',
    revision, doc}` when `revision` does not match. Requires a JSON object and
    ≤512 KB. No-op pulls/pushes do not consume failures.
- Real-time notification (migration 0007): trigger
  `tbk_sync_spaces_notify_change` after `update of revision` calls
  `realtime.send(jsonb_build_object('revision', new.revision), 'change',
  'tbk-sync-' || new.realtime_topic, false)`. Only the revision number is
  broadcast, never document contents; the 128-bit random channel token is
  returned only by create/pull (rate-limited). Broadcast failures are caught and
  raised as warnings so a push still succeeds; polling remains the fallback.
  The channel is a public Realtime broadcast channel; tables stay closed.
- Internal helpers (`tbk_sync_normalize_code`, `tbk_sync_code_hash`,
  `tbk_sync_ip_bucket`, `tbk_sync_check_limit`, `tbk_sync_record_attempt`,
  `tbk_sync_clear_attempts`) are revoked from all client roles.
- Rate limiting: keyed by `sha256(kind || '|' || ip)` where `ip` is the first
  `x-forwarded-for` entry from PostgREST request headers (`cf-connecting-ip`
  fallback, else `unknown`). Guess limit: 10 failed pulls/pushes per 10 minutes;
  after the limit, all pull/push calls from that IP return the P0001 message
  "Terlalu banyak percobaan. Coba lagi beberapa menit lagi." until the window
  resets or a successful call clears the bucket. Old attempt rows are pruned
  opportunistically. The UI shows the server message inline and re-enables the
  buttons.

**Client.** `js/supabase-sync.js` only imports `SUPABASE_URL` and
`SUPABASE_PUBLISHABLE_KEY` from `js/sync-config.js` (no secret/service key in
the frontend). Metadata key: `timeboxing-kids:supabase-sync` =
`{code, revision, lastSyncedAt, tombstones, shadow, settingsUpdatedAt,
realtimeTopic}`; an absent/invalid meta means disconnected. `realtimeTopic` is
the 32-hex token from create/pull (missing on older devices; the first pull
after reload fills it in).

- Synced document: `profiles`, `events`, `specialDays` (each with `updatedAt`),
  shared `settings` keys (`activeTheme`, `visibleTimeRange`, `snapInterval`,
  `location`, `prayerSettings`) plus `settings.updatedAt`, and `tombstones`
  (`{events, profiles, specialDays}: {id: ISO}`). Device-local
  `currentView`/`selectedDate` never leave the device. Special-day range
  entries sync as ordinary `specialDays` records (`category`, `startDate`,
  `endDate`, `note` included by `normalizeData`); `compareSpecialDays` orders
  them by `(startDate || date, id)`, and merge, tombstones, and the
  order-insensitive `sameLocalData` echo check operate by `id` (0.9.0).
- `buildLocalDoc` stamps missing `updatedAt`, derives tombstones from the last
  shadow, and stamps shared settings only when changed. `mergeDocs` picks the
  newest record per id, applies tombstones newer-or-equal to the record, and
  picks shared settings by `settings.updatedAt`. `normalizeRemoteDoc` sanitises
  pulled docs; remote data is applied through `replaceData` (saving to
  localStorage and keeping the active view).
- Sync loop: local mutations schedule a push after 0.6 s; focus, visibility,
  `online`, a 30 s poll, and realtime revision broadcasts trigger sync;
  `syncNow` pulls then merges then pushes with optimistic concurrency and up to
  4 retries on `conflict`; offline status is shown and retried on reconnect;
  `not_found` on a saved code disconnects with a message while keeping local
  data. On startup a connected device also runs an initial sync. Since 0.9.2,
  store updates that do not change synced data (view switch, date navigation —
  `sharedSnapshot()` of entities + shared settings equals the last snapshot)
  do not schedule a push, and background syncs run silently: `syncNow({ manual })`
  only sets state `syncing` and shows the labels
  "Menyinkronkan…" on the footer/card/button when `manual` is true (the
  "Sinkronkan sekarang" tap, including a queued manual run via `pendingManual`
  if a silent sync is already in flight). `renderStatus()` keeps a signature of
  `connected|online|state|realtime|text` and only dispatches
  `tbk:sync-status` / writes DOM text when it changes, so identical results
  from polls or merges cause no rewrite or event.
- Real-time client (`js/sync-realtime.js`, native WebSocket, no library/CDN):
  connects to `wss://<project>.supabase.co/realtime/v1/websocket?apikey=…&vsn=1.0.0`,
  joins `realtime:tbk-sync-<realtimeTopic>` with `private:false`,
  `broadcast:{ack:false, self:false}`, sends a `phoenix` heartbeat every 25 s,
  and treats `broadcast` → payload `{type:'broadcast', event:'change',
  payload:{revision}}` as a change signal. A revision greater than
  `meta.revision` schedules `syncNow(0)` (or sets `pendingSync` while syncing);
  the pull/finish path still performs the merge and sets the new revision.
  Join timeout 10 s, reconnect with exponential backoff (1 s → 30 s + jitter),
  online/offline listeners close or reconnect; status exposes `disconnected`,
  `connecting`, `connected`, `reconnecting`, `offline`, `unavailable` via
  `#syncStatus.dataset.realtime`. When connected, `#syncStatus` shows
  "Tersinkron real-time · …"; otherwise "Tersinkron · …". `Putuskan` / code
  changes stop or restart the socket. No data is stored by this module; the
  service worker never intercepts WebSocket traffic.
- UI: signed-out panel (`Buat kode sinkron`, `Scan QR`, code/link input +
  `Gabung`); connected panel (code, `Salin`, `Tampilkan QR`, `Bagikan link`,
  `Sinkronkan sekarang`, `Putuskan` with confirmation). Share dialog shows a
  QR generated locally as an inline SVG (vendored `qrcode-generator` 2.0.4,
  dynamic import, no CDN), the code, and the invitation link
  `${origin}${pathname}?join=CODE`; actions: `Bagikan link`
  (`navigator.share` with title/text/url; AbortError ignored; other failures
  fall back to copying the text), `WhatsApp` (`https://wa.me/?text=…` with
  intro + link), `Salin link`, plus Salin kode on the card. Copy uses the
  Clipboard API with an `execCommand` fallback.
- Joining: `?join=` is read once at startup and removed with
  `history.replaceState`; invalid codes show an inline error; valid codes pull
  the remote doc. Before deciding whether the device has local data, the client
  runs `stripUntouchedSeed(getData())` from `storage.js`: untouched starter
  profiles/events (exact seed definitions with `updatedAt === createdAt`) are
  not counted as local data. Therefore a new device that only has untouched
  samples (whether freshly in memory or loaded from localStorage, also legacy
  rows without profile `updatedAt`) adopts the remote doc automatically with
  no dialog and pushes nothing, even through `?join=`, QR, or manual code; remote
  profiles, events, tombstones, and shared settings stay unchanged. A device
  with real local data (new/edited entities, special days) sees the confirmation
  dialog whose summary counts only real local data and states that untouched
  samples are excluded; it offers `Gabungkan`, `Ganti dengan data kode`, or
  `Batal`. `Gabungkan` builds the local doc from `stripUntouchedSeed(getData())`
  so untouched samples are never merged/resurrected, merges with the remote doc
  (newer `updatedAt` wins per entity, shared settings keep the remote timestamp
  on ties), and pushes the merged doc. `Ganti dengan data kode` replaces local
  data with the remote doc (after which normal sync pushes only if the local
  build differs); `Batal` leaves the device disconnected. A device already
  connected to a different code is told to `Putuskan` first (same code: "sudah
  tersambung"). If remote is empty the device fills it via a normal sync (the
  creator/`Buat kode sinkron` flow still uploads the device's current data,
  including starter samples, as the initial room content); unknown codes show
  "Kode sinkron tidak ditemukan…".
- Scanner: in-app `<dialog>` with `<video playsinline muted>` and a viewfinder
  overlay; `QrScanner` from vendored `qr-scanner` 1.4.2 (`preferredCamera:
  environment`, max 8 scans/s, worker next to the module; BarcodeDetector is
  tried first when supported). Only payloads that normalise to a valid code
  (bare code, or URL with `?join=` valid code) are accepted; other QR payloads
  show "QR bukan kode sinkron Time Boxing for Kids. Coba QR lain." with the
  scanner kept open (deduplicated for 1.5 s). On success it vibrates (if
  available), closes the dialog/scanner, prefills the input and joins via the
  normal flow. `Ketik kode manual` closes the scanner and focuses the input.
  Closing the dialog releases the camera: `QrScanner.stop()` stops the
  MediaStream tracks and clears `video.srcObject`. Because `qr-scanner` wraps
  all start failures as "Camera not found.", the catch block inspects both the
  error and `navigator.permissions.query({name:'camera'})` to distinguish
  denied permission from missing/busy camera, showing a specific message in
  each case; manual entry remains available in all cases. No camera frames
  leave the device.
- Vendored libraries: `js/vendor/qrcode-generator/` (MIT, `LICENSE`) and
  `js/vendor/qr-scanner/` (MIT, `LICENSE`). Both are ES modules loaded by
  dynamic import from `js/supabase-sync.js` via relative specifiers; the
  import map versions them (and the scanner's `./qr-scanner-worker.min.js`
  import) with `?v=`, so a versioned page URL cache-busts them too. Verified
  on production: `qrcode.mjs?v=...`, `qr-scanner.min.js?v=...`, and
  `qr-scanner-worker.min.js?v=...` are all requested with the page's `v`.

## 22.17 PWA - installable app shell and offline mode (implemented)

- **Manifest** (`manifest.webmanifest`, linked from `index.html` with
  `<link rel="manifest">`): `id`, `start_url`, and `scope` are `./`, so under
  GitHub Pages the app resolves to `/time-boxing-for-kids/` with scope limited
  to that subpath. `name` "Time Boxing for Kids", `short_name` "Time Boxing",
  `display: "standalone"`, `theme_color` `#1f9d8f`, `background_color` `#eef8f9`,
  `lang: "id"`, categories productivity/lifestyle/education. Icons: PNG
  `assets/icons/icon-192.png` and `icon-512.png` (`purpose: "any"`, rounded
  gradients with transparency), plus `icon-maskable-192.png` and
  `icon-maskable-512.png` (`purpose: "maskable"`, full-bleed rounded-square
  gradient with the clock/bells inside the central 80% safe zone). PNGs were
  rasterized once from `assets/icons/icon.svg` and `icon-maskable.svg` with
  headless Chrome at exact pixel sizes (no runtime dependency). `index.html`
  also declares `apple-touch-icon` 180×180 (`apple-touch-icon.png`),
  `apple-mobile-web-app-capable`, `apple-mobile-web-app-title` "Time Boxing",
  `apple-mobile-web-app-status-bar-style` default, and `mobile-web-app-capable`.
- **Service worker** (`sw.js` at repo root, scope `./`): `CACHE_VERSION` is
  `v0.9.6-1`, cache name `tbk-shell-v0.9.6-1`. On `install` all 41 entries of
  `APP_SHELL` are fetched with `cache: 'reload'` and stored under absolute URLs
  with query/hash stripped (`cacheKey`), covering `index.html`,
  `manifest.webmanifest`, all four CSS files, all app modules (including
  `pwa.js`, `city-data.js`, `prayer-times.js`, `swipe-navigation.js`,
  `sync-realtime.js`, `special-days.js`), vendored
  QR libraries, `data/cities.json`, favicon, and all five PNG icons; a missing
  entry fails install. On `activate`, older `tbk-shell-*` caches are deleted and
  `clients.claim()` is called. If at least one older cache existed (an update,
  not a first install), every window client inside the scope is then navigated
  to its current URL via `client.navigate(...)`, so open tabs auto-reload even
  when their page script predates the auto-reload logic. Fetch handling only
  intercepts same-origin `GET` requests without a `Range` header and never
  `sw.js`; cross-origin requests (Supabase REST/RPC, WhatsApp links, etc.)
  bypass the worker untouched and no API response is ever cached. Same-origin
  requests use **network-first** with `fetch(request, { cache: 'no-cache' })` so
  online responses are revalidated and stale HTTP-cached assets cannot stick
  even behind an old `?v=` URL: a successful basic response is stored
  (navigations under `index.html`; other URLs keyed without query so `?v=`
  does not duplicate entries) and returned; network failure falls back to
  cache, navigations fall back to cached `index.html` (or a small 503 offline
  HTML page if never cached), other misses return 504. A `SKIP_WAITING` message
  lets the page activate a waiting worker.
- **Registration & install UI** (`js/pwa.js`, `initPwa()` called from
  `js/app.js` after sync init): registers `sw.js` with scope `./` and
  `updateViaCache: 'none'` when `serviceWorker` exists and the context is
  secure; listens for `controllerchange` (first control → offline ready; later
  change → update available), `beforeinstallprompt` (preventDefault, keep the
  event for a later click), `appinstalled`, and `display-mode: standalone`
  changes. The Settings card `#pwaCard` ("Pasang aplikasi", badge PWA) shows a
  status line and, only when the event is available and not standalone/installed
  and no update is pending, a 44 px **Pasang aplikasi** button that calls
  `prompt()` and inspects `userChoice`: accepted → "Aplikasi sudah terpasang…"
  status, hides the button, toast "Aplikasi dipasang. Buka dari layar utama.";
  dismissed → note that install can be retried from the browser menu. Without a
  prompt the card shows platform guidance (iOS Safari: Bagikan → Tambahkan ke
  Layar Utama; Android Chrome: menu ⋮ → Instal aplikasi / Tambahkan ke layar
  utama; desktop: install icon or browser menu). Updates are automatic: on a
  later `controllerchange` the page reloads itself (a 700 ms timer is the
  fallback if the worker's `client.navigate` does not unload it first) after
  fetching the latest `app-version` and navigating to `?v=<latest>`; the
  fallback timer for a version mismatch is 150 ms. Independently, the module
  reads `APP_VERSION` from `<meta name="app-version">` and fetches
  `index.html` with `cache: 'no-store'` on boot (after 800 ms), on
  `visibilitychange` to visible, on window `focus`, on `online`, and every 5
  minutes (10 s throttle, skipped while hidden/offline). If the fetched version
  differs, the page auto-reloads. A 6 s `sessionStorage` cooldown prevents
  reload loops; only when it blocks a reload does the card fall back to "Versi
  baru tersedia" with the 44 px **Muat ulang** button (install button hidden).
  Post-update pages show the normal status again with `pwaCard.dataset.update`
  `false`. In standalone mode the card reports the app is running as an app and
  shows no install actions. `pwaCard.dataset` (`standalone`, `installable`,
  `installed`, `update`, `offline` ∈ pending/ready/unavailable) exposes state
  for tests and styling; initial status markup is replaced on boot.
- **Asset versioning**: the `?v=` import map now includes every module loaded
  through relative specifiers: app, calendar, city-data, conflicts,
  data-transfer, event-editor, event-interactions, layout-engine, navigation,
  periods, prayer-times, profiles, pwa, special-days, state, storage,
  supabase-sync, swipe-navigation, sync-config, sync-realtime, themes, ui,
  utils, week-drag, zoom-gesture and
  the three vendor files (28 entries), so versioned pages load all of them
  versioned. `sw.js` and `manifest.webmanifest` are intentionally unversioned;
  the worker revalidates by byte comparison and the manifest is precached.
- **Verified locally** (headless Chrome, 500×900 @2, mobile emulation): manifest
  parsed with no errors and `Page.getInstallabilityErrors` empty; native
  `beforeinstallprompt` fired; SW activated/controlling with 39 cached shell
  entries and no Supabase/API URLs; all JS/CSS/JSON requests carried `?v=`;
  install card showed the button (44 px), synthetic prompt accepted hid it and
  toasted; with the static server actually stopped, navigating to `./` and
  `./?v=testpwa` rendered the shell from cache, localStorage data stayed intact,
  the calendar view switched online/offline and rendered 7 blocks with no
  overflow and visible footer, an uncached same-origin fetch returned 504 and a
  cross-origin fetch failed as a normal network error; back online, reload
  served fresh content. In a copied repo with `CACHE_VERSION` bumped to
  `v0.7.0-2` and an index marker, `registration.update()` produced the update
  status/ toast/44 px reload button with install hidden, clicking reload loaded
  the v2 index and deleted the old cache. Standalone emulation showed the
  installed status without install actions; an iPhone UA without
  `beforeinstallprompt` showed the Add to Home Screen hint. Live production
  checks are recorded in README.md.

## 22.18 Known risks

1. **Lane algorithm on narrow screens** - Phase 3 keeps every lane tappable (5 lanes ≈ 47 px at 390 px) by dropping secondary content per lane density; long titles clamp instead of widening the lane. Horizontal lane overflow is deliberately not implemented.
2. **Prayer-time accuracy** — Phase 5 now documents Kemenag parameters and compares three Bandar Lampung dates against a published reference (max 1-minute drift). Direct SIHAT output for more cities is still pending; results are described as "calculated with Kemenag criteria", not as officially certified.
3. **LocalStorage capacity** — roughly 5 MB per origin; a few thousand events fit comfortably. Quota failures are surfaced as a toast.
4. **Browser storage is per device** — permanent UI warning plus documented JSON transfer workflow.
5. **Android gesture handling** - Phase 2 requires real-device testing; `touch-action` will be scoped to the interaction surface so page scrolling elsewhere is unaffected.

## 22.19 Touch UX refinements (0.8.11)

- **Title as home button**: the brand in the header is `<button type="button" class="brand brand-home" data-action="go-home" aria-label="Kembali ke hari ini">` (min-height 44 px) containing the icon and `.brand-title` (`role="heading" aria-level="1"`). `goHome()` closes the view menu, overflow menus and editor/profile dialog, silently resets zoom to 100% (`resetZoom({ silent: true })`), and switches to Day for today in one store update when not already at home; when already at home it does not write or re-render. In both cases it scrolls the timeline to `nowScrollTop(hourHeight)` (`max(0, (nowMinutes/60 - 1.75) * hourHeight)`, clamped to the scroll range).
- **Undo toasts**: move, resize, create and delete save via `showUndoToast(message, onUndo)` (duration 6000 ms, action "Urungkan" with a 44 px target); undo restores the snapshot and refreshes `updatedAt` so sync propagates it. Quick-duration changes also offer Undo (`restoreEventSnapshot`). `showToast(message, { duration, actionLabel, onAction })` in `js/ui.js` keeps an undo toast open while hovered or focused.
- **Ke sekarang**: `.now-jump` inside `.timeline-area` (`bottom: 92px`) is shown only in Day/today when the now line exists, the quick-duration pill is hidden, `|scrollTop - target| > 24`, and the line sits outside the comfortable band of the scroller; clicking calls `scrollToNow({ focusRegion: true })` and moves focus to `#timelineScroll`. `updateNowJump()` is re-evaluated on scroll, resize, now-clock refreshes and pill show/hide.
- **Save/sync status**: footer `#saveStatus[role=status][aria-live=polite]` renders via `renderSaveStatus()` from `navigator.onLine` and the `tbk:sync-status` CustomEvent dispatched by `supabase-sync.js` (`connected`, `state`, `realtime`, `online`): "Menyinkronkan…" (connected and syncing), "Offline — perubahan akan disinkronkan" (browser offline, or sync state `offline` while connected), "Gagal sinkron — coba lagi" (connected and error), otherwise "Tersimpan di perangkat". It is refreshed on store updates, sync snapshots, and `online`/`offline` events.
- **Contextual gesture hints**: `maybeContextHint(kind)` in `js/event-interactions.js` stores counts under `localStorage` key `timeboxing-kids:gesture-hint-counts` and shows "Tahan dulu untuk memindah" (swipe before the 380 ms hold completes) and "Tahan strip kecil untuk mengubah durasi" (hold completes on the block body) at most twice each; later occurrences are silent.
- **Limit cue**: `updatePreview()` detects clamping at `00:00`, `23:59` or the 10-minute minimum and calls `flashLimit(key)` only when the limit key changes: `navigator.vibrate(12)` plus `.is-limit-hit` for 340 ms (amber ring; static ring under reduced motion). Staying at the same limit does not repeat the cue, and cancelling restores the original event.
- **Quick duration pill**: creating by tapping empty canvas calls `showDurationPill(id)`; `#durationPill` (`bottom: 92px`, above the undo toast) offers 15/30/60 minutes (`end = min(1439, start + minutes)`), an Undo toast and a 44 px close button; a capture-phase `pointerdown` listener outside the pill dismisses it without removing the event.
- **Editor discard guard**: `openEventEditor()` records a baseline (`title`, `note`, sorted `profileIds`); `requestCloseEditor()` asks "Buang perubahan?" (`confirmAction`, accept "Buang perubahan", cancel "Lanjut mengedit") when the form is dirty via Cancel, Escape or backdrop; unedited dialogs close immediately; save and delete bypass the prompt. Deleting asks for explicit confirmation and offers Undo (the snapshot is re-inserted).
- **Accessibility**: 3 px `:focus-visible` rings on buttons (title, edit, undo action, resize strips, Ke sekarang); resize strips are real `<button type="button" tabindex="-1">` with `aria-label` "Majukan mulai"/"Perpanjang selesai"; `prefers-reduced-motion: reduce` disables toast and limit-flash animations (the sync dot is static); `resetZoom({ silent })` skips the zoom toast when going home.
- **SW cache**: `CACHE_VERSION = 'v0.8.11-1'`, cache `tbk-shell-v0.8.11-1`, still 40 entries and no new modules.

## 22.20 Quick-duration pill persistence (0.8.12)

- **Order-insensitive sync echo**: `sameLocalData(a, b)` in `js/supabase-sync.js` sorts `profiles`, `events`, and `specialDays` by `id` before canonical comparison, because local writes append records while `mergeDocs()` sorts remote-shaped docs by time. A sync echo that only differs in array order no longer calls `replaceData()` (which previously rerendered the calendar about 600 ms after creating a block and dropped the open quick-duration pill).
- **Pill state survives rerenders**: `js/calendar.js` keeps `durationPillEventId` with helpers `rememberDurationPill()`, `recallDurationPill()`, and `restoreDurationPill(stage, data, dateKey)`. `showDurationPill()` records the id; `hideDurationPill()` clears it; after `renderCalendar()` builds the Day view and restores scroll it reopens `#durationPill` when that event still exists on `selectedDate`, then calls `updateNowJump()` so "Ke sekarang" stays hidden while the pill is visible. Week/month renders and a missing or other-date event clear the state.
- **PWA reload recovery**: the active id is mirrored to `sessionStorage` key `timeboxing-kids:duration-pill` as `{ eventId, at }` with a 5-minute TTL (best-effort, wrapped in try/catch). After a service-worker update auto-reload or refresh within the TTL, the pill is reopened if its block is still on the selected day; choosing a duration, tapping outside the pill, pressing its close button, or leaving Day clears the stored entry so it does not reappear. The pill has no countdown timer.
- **SW cache**: `CACHE_VERSION = 'v0.8.12-1'`, cache `tbk-shell-v0.8.12-1`, still 40 entries and no new modules; `index.html` `app-version` 0.8.12.
- **Regression**: verified locally by `t44` (7 asserts: order-insensitive compare, forced rerender, reload restore, outside dismiss, no resurrection) and `t45` (161 asserts), and live at `?v=f121fcc` by `t46` (168 asserts); see README report rows #178–#179.

## 22.21 Manual special days — Hari penting (0.9.0; floating plastic-tape ribbon 0.9.1)

- **Model**: `specialDays` remains inside schema `1`; no new entity, storage key, or remote format. Each sanitised record is `{ id, title, category, startDate, endDate, note, updatedAt }`, where `startDate <= endDate` are inclusive local date keys; `endDate === startDate` is a one-day entry. `sanitizeSpecialDay` in `js/storage.js` validates dates with `isDateKey`, clamps an earlier `endDate` to `startDate`, clamps `title` to 60 and `note` to 200 characters, and converts legacy `{ id, date, title, type }` records (`holiday` → `national`, `birthday` → `birthday`, `special`/unknown → `other`) into single-day ranges. Categories: `national` (Libur nasional 🎉), `collective` (Cuti bersama 🧳), `religious` (Hari keagamaan 🕌), `school` (Libur sekolah 🎒), `birthday` (Ulang tahun 🎂), `other` (Lainnya ⭐). No built-in holiday template is shipped; entries are manual only and act purely as visual markers — they never change event blocks, lanes, or canvas colours.
- **Matching helpers** (`js/special-days.js`): `specialDayCovers(entry, dateKey)` matches inclusively (`startDate <= dateKey <= endDate`); `specialDaysOn(data, dateKey)` and `specialDaysSorted(data)` sort by start date, end date, title, then id; `specialDayDuration(entry)` counts inclusive days; `specialRangeLabel(entry)` formats `id-ID` ranges such as "25 Des 2026" or "20 Des – 5 Jan 2027". `daySummary` in `js/periods.js` calls `specialDaysOn`, so `weekSummary` and `monthSummary` carry a long range into every covered day.
- **Calendar display (0.9.1 floating tape)**: In Day view `specialBannerMarkup` stays inside `.timeline-area` but `.special-banner` is now an absolutely positioned overlay (`top: 6px`, centered, `z-index: 35`, `max-width: calc(100% - 20px)`, horizontal scroll for multiple entries) — it takes no layout height, so the timeline card's top still aligns with the timeline area. Each active entry is a `.special-chip` button with a 44 px touch target (`height: 44px`, transparent background) wrapping a slim visible `.special-chip-tape` (28 px high, 6 px radius, translucent primary-tinted gradient, glossy diagonal `::after` sheen, `backdrop-filter: blur(9px) saturate(150%)` and `-webkit-backdrop-filter`). The chip still carries icon, title, range and `data-action="edit-special-day"`, and tapping it opens the edit dialog. `.special-banner + .notice-layer` shifts notices to `top: 54px` (50 px in focus mode). In Week view, `weekSpecialRibbonsMarkup(data, summary)` draws one `.week-ribbon-chip`/`.special-chip-tape.week-ribbon-tape` per range overlapping the week; it spans from the first to the last visible column (`--ribbon-left`/`--ribbon-width` in % of 7 columns), stacks into rows when ranges overlap (`--ribbon-row`, 44 px pitch), is a 44 px touch target with a 24 px tape and title (the title is omitted for single-column ribbons), and opens the same editor. `.week-ribbon-layer` is a sibling after `.week-scroll` inside `.week-stage` (not inside the scroller), positioned `top: var(--week-head-height)`, `left: var(--week-gutter)`, `right: 0`, `z-index: 14`, `pointer-events: none`, so it floats below the sticky day headers, stays pinned while the grid scrolls vertically, and does not intercept grid gestures. The per-day `.week-special` header icons are removed; `.has-special` on `.week-col` and `hari penting: <titles>` in `.week-col-head`'s `aria-label` remain. Month cells are unchanged: first entry's icon in `.month-special` (top-right, with a `title` listing all entries) and `hari penting: <title> (<category label>)` appended to the day's `aria-label`; the conflict marker stays bottom-left. Multiple entries on one day are all listed in aria labels, with the first sorted entry supplying the icon.
- **Settings card & dialog**: `index.html` places a `Hari penting` card (`#specialDaysCard`) after Jadwal shalat, with a 44 px `+ Tambah` button (`data-action="new-special-day"`) and `#specialDaysList`; `renderSpecialDays(data)` renders an empty hint or a chronological list (category icon, title, `Kategori · rentang · N hari`, optional note, 44 px edit row, 44 px delete button). `#specialDayDialog` (`#specialDayForm`) contains title (max 60), a six-button category picker (`role="group"`, `aria-pressed`), start date (defaults to the selected date), optional end date, optional note (max 200), inline `#specialDayFormError`, and a `#specialDelete` button hidden for new entries (`#specialDelete[hidden] { display: none; }`). Submit validates a non-empty title, valid dates, `endDate >= startDate`, and a maximum range of 366 days, showing inline errors without closing the dialog. Create, edit (same id, refreshed `updatedAt`), and delete go through `state.update()` with toasts "Hari penting ditambahkan.", "Hari penting diperbarui.", and "Hari penting dihapus.". Delete asks `confirmAction` first, then offers the standard 6-second Undo toast; undo re-inserts the entry with a fresh `updatedAt` so sync propagates it. Escape and backdrop click close the dialog; tapping a Day banner chip opens the same editor.
- **Sync & data transfer**: because entries stay in `specialDays`, export/import, Supabase sync, merge by `id`, and tombstones need no new format; `normalizeData` applies the sanitizer on local load, remote docs, and imports. `compareSpecialDays` in `js/supabase-sync.js` sorts by `(startDate || date, id)`.
- **Copy & counts**: the storage stats row and import/export summary label the count "Hari penting".
- **SW cache & version**: 0.9.0 shipped with cache `tbk-shell-v0.9.0-1`; 0.9.1 uses `CACHE_VERSION = 'v0.9.1-1'`, cache `tbk-shell-v0.9.1-1`, still 41 `APP_SHELL` entries (adds `js/special-days.js`) and 28 import-map entries, with `index.html` `app-version` 0.9.1. The 0.9.1 change touches only `js/calendar.js`, `css/calendar.css`, `index.html` and `sw.js`.
- **Verified**: 0.9.0 — `t47` (72 asserts), `t49` (161), `t44` (7), `t39` (39), live `t50` (176 asserts at `?v=169d298`); rows #180–#181. 0.9.1 — `t47` (83 asserts, local special-day feature test incl. floating 28 px blurred tape over the timeline top, week ribbon spanning first..last visible column, pinned below sticky headers while scrolling, ribbon opens editor, 360 px fit), `t49` (161 asserts UX regression at 0.9.1), `t44` (7), `t39` (39), and live `t50` (180 asserts at `?v=ac13e8a`); rows #182–#183.

## 22.22 Stable sync status — status sinkron tidak berkedip (0.9.2)

- **Problem**: every background sync (30 s poll, focus/visibility, `online`, realtime revision broadcast, local edit push) set `syncStatus.state = 'syncing'`, flipping the footer "Tersimpan di perangkat" → "Menyinkronkan…" → "Tersimpan di perangkat" and the Settings card "Tersinkron real-time · …" → "Menyinkronkan…" for a few hundred milliseconds; view/date changes also scheduled a sync because every `state.update()` notified the sync module. Status text therefore blinked continuously (confirmed: 2 polls in 55 s produced 4 status transitions; a view switch produced one more).
- **Silent background sync**: `syncNow({ manual })`; only `manual: true` — the `#syncNow` "Sinkronkan sekarang" button — sets state `syncing` and shows "Menyinkronkan…" on the footer (`#saveStatus`), card status (`#syncStatus`) and the button label. `manualSync` gates the button's disabled/label state (`showProgress = (syncing && manualSync) || pendingManual`). Background runs leave the visible state at `ok`/`idle`, only refreshing `lastSyncedAt`/revision silently; errors and offline still surface as before. A manual tap while a silent run is in flight sets `pendingManual` (and `pendingSync`), shows progress immediately, keeps `syncStatus.state = 'syncing'` across the hand-over so the footer does not flash back to "tersimpan", and runs the queued manual sync as soon as the current run settles.
- **Skip non-data updates**: `sharedSnapshot(data)` is canonical JSON of entities sorted by id (`byId`) plus `pickSharedSettings`; `onLocalStateChange` returns without scheduling when it equals `localSnapshotJson`. `localSnapshotJson` is set at init, after `finishSync`, and in the create/join paths, and cleared by `dropSync`. Switching Day/Week/Month or moving the date therefore sends no RPC; real edits still push after 0.6 s.
- **No redundant DOM writes/events**: `renderStatus()` builds the status text, computes the signature `connected|online|state|realtime|text`, dispatches `tbk:sync-status` only when it changes, and writes `textContent`/`dataset` only when different; `renderControls()` uses `setNodeText()` (no-op when unchanged). `renderSaveStatus()` in `js/app.js` already guards its own writes.
- **SW cache & version**: `CACHE_VERSION = 'v0.9.2-1'`, cache `tbk-shell-v0.9.2-1`, still 41 `APP_SHELL` entries and 28 import-map modules; `index.html` `app-version` 0.9.2. Changed files: `js/supabase-sync.js`, `index.html`, `sw.js`.
- **Verified**: local `t53` (32 asserts: version/cache; two 30 s polls with zero DOM text/state changes, zero `tbk:sync-status` events and zero pushes; Day→Week→Month→Day plus next/prev date with zero sync RPC; local edit pull+push with zero flashes; remote device push revision 3 applied via realtime with zero flashes; manual sync shows progress on button/footer/card immediately and emits exactly `syncing`→`ok`; manual click during an in-flight silent sync queues and completes with a second pull, revision 4), `t47` (83), `t49` (161), `t44` (7), `t39` (39); live `t50` (180 asserts at `?v=04c9b3a`); README report rows #184-#185.

## 22.23 UI cleanup with inline SVG icons (0.9.3)

UI-only pass following the deslop-ui rules; no schema, entity or file changes. `APP_SHELL` stays at 41 entries, the import map stays at 28 modules.

- **Icon helper**: `js/utils.js` exports `icon(name, className = '')` returning a 24x24 inline `<svg class="icon ..." data-icon="<name>" aria-hidden="true" focusable="false">` from an `ICON_PATHS` map. Names: `pencil`, `trash`, `note`, `alert`, `close`, `chevronRight`, `eyeOff`, `plus`, `pin`, `check`, `flag`, `briefcase`, `mosque`, `school`, `cake`, `star`. Base `.icon` CSS (`display:block; width/height 1.15em; flex:none`) lives in `css/main.css`; per-context sizes live next to each component. `js/special-days.js` stores a category icon name in `SPECIAL_CATEGORIES` and exports `specialCategoryIcon(value)`.
- **Brand and navigation**: `.brand-mark` and the three `.nav-icon-btn` buttons in `index.html` use inline SVG (clock, calendar, people, sliders) with `class="icon"`. The brand mark is a flat `var(--primary)` square with a primary-contrast icon (no gradient, no emoji, no brand subtitle). `.brand-sub` rules removed from `css/main.css` and `css/responsive.css`; `.nav-btn` legacy rules removed from `css/responsive.css`.
- **Replaced emoji UI icons**: event edit button and note marker (`pencil`, `note`), conflict mark and week/month conflict marks (`alert`), notice icons (`eyeOff`, `plus`, `alert`), notice close/chevron (`close`, `chevronRight`), duration pill close (`close`), focus exit (`close`), gesture-hint close (`close`, inline SVG in `index.html`), profile edit/delete (`pencil`, `trash`), theme selected check (`check`), city GPS button (`pin`), and special-day category icons in the Day tape chip, Week ribbon, Month cell, Settings list row and category picker (`specialCategoryIcon`). Profile avatar emojis remain user data. The selected view-menu item check is now a CSS mask instead of a `""` glyph; the event-duration inline middot pseudo-element is removed (the existing `gap` separates the duration).
- **Copy trims**: page subtitles on Profil and Pengaturan (`.page-sub`) and card subtitles on Tema and Hari penting (`.card-sub`) removed; footer note (`.footer-note`) removed so the footer only shows the save status; `Opsional` (`.optional-tag`) and `PWA` badges removed; drawer copy shortened for Sinkron, PWA and Tentang ("Time Boxing for Kids versi 0.9.3. Aplikasi statis yang bisa dipasang sebagai PWA dan dipakai offline."); special-day dialog hint and restore hint trimmed. Meta separators `·` replaced by commas: special-day row `Kategori, rentang, N hari`, profile meta `N kegiatan` (`ditampilkan`/`disembunyikan` removed; visibility stays on the switch), Week/Month `.period-sub` `N kegiatan, M bentrok`, conflict notice `N jadwal bentrok, names`, event `title` attribute `title, time`; special-week ribbon title uses a comma. Legend hint is now "Ketuk area kosong untuk menambah kegiatan" and the timeline legend no longer repeats the visible event count; Week hint is "Geser untuk pindah minggu, cubit untuk zoom, ketuk blok untuk mengubah."
- **Buttons and layout**: the duplicate "Hari ini"/"Minggu ini" buttons in `.period-head` for Week and Month are removed; the toolbar calendar icon, brand button and overflow `⋯` menu item keep the today shortcut (≤300 px hides `.today-icon-btn`, menu item stays). Primaries are limited to one per view: Profil keeps `+ Tambah profil`, Settings keeps `Buat kode sinkron`; `+ Tambah` (special day), Ekspor, Impor, Pasang aplikasi, and all sync/join buttons are `btn-ghost`.
- **CSS cleanup**: `.phase-tag`, `.card-warning`, `.optional-tag`, `.footer-note`, `.page-sub`, `.brand-sub` rules removed. `.save-status[data-state="syncing"] .save-dot` pulse animation, `@keyframes save-pulse` and the reduced-motion dot rule removed (the dot is static). `.stats dt`, `.prayer-city-label`, `.prayer-preview dt` no longer `text-transform: uppercase`/`letter-spacing`. `.switch` and `.row-btn` are transparent with no border (no nested border inside the profile row) and keep `min-height`/size 44 px; `.row-btn .icon` 19 px, `.switch` padding 0 4 px. `.city-gps`, `.theme-check`, `.special-icon`, `.category-icon`, `.special-item-delete`, `.focus-exit` use grid/flex centering with per-context icon sizes.
- **SW cache and version**: `CACHE_VERSION = 'v0.9.3-1'`, cache `tbk-shell-v0.9.3-1`, 41 `APP_SHELL` entries, 28 import-map modules; `index.html` `app-version` 0.9.3 and Tentang text "versi 0.9.3". Changed files: `index.html`, `sw.js`, `js/utils.js`, `js/app.js`, `js/profiles.js`, `js/special-days.js`, `js/calendar.js`, `css/main.css`, `css/calendar.css`, `css/responsive.css`.
- **Unchanged**: floating special-day tape (Day), Week ribbon, Month category icons, sync status strings (`Tersinkron real-time · …`), duration pills, gestures and all 0.8.9–0.9.2 behaviour.
- **Verified**: local `t55` (51 asserts: version/cache; brand and nav SVG without emoji and flat brand fill; SVG icons for edit/note/conflict/notice/notice close/chevron/pill close/focus exit/special chip; static save dot; footer text only; short legend hint and no count; today shortcut present in toolbar and menu while period-head duplicates are gone; Week/Month comma summaries, ribbon `school` icon, month `school` cells and alert conflicts; Profiles one primary, `2 kegiatan` meta, `pencil`/`trash` icons, transparent borderless switch and row buttons at 44 px; Settings one primary `syncCreate`, row meta commas, `school`/`trash` icons, stats "Hari penting 1"/"Kegiatan 2", no uppercase on stats/city labels, no colored left borders, no removed classes, concise About with footer visible; empty state "Belum ada hari penting."; 360 px Settings/Profiles/Day without horizontal overflow, footer visible, controls and tape inside the viewport; no exceptions), `t47` (83), `t49` (161), `t53` (32, Supabase backend), `t44` (7), `t39` (39); live `t50` (180 asserts at `?v=bc37596`); README report rows #186-#187.

## 22.24 Frosted glass toast with subtle entrance (0.9.4)

The transient toast (`.toast`, `role="status" aria-live="polite"`) was a solid dark pill with a 180 ms slide. It now reads as part of the frosted-glass UI while staying compact and legible.

- **Shape & surface**: `width: max-content` (so a short message stays on one line), `max-width: min(430px, calc(100vw - 24px))`, `border-radius: 14px` (rounded rectangle, not a pill/oval), `bottom: calc(58px + env(safe-area-inset-bottom))`. Background is a translucent white surface gradient (`color-mix(in srgb, var(--surface) 82%, transparent)` to `66%`) with `backdrop-filter: blur(16px) saturate(170%)` (plus `-webkit-` prefix), a subtle `--border-strong` hairline at 70%, soft layered shadow and an inset top highlight. Without `backdrop-filter` support a `@supports not` fallback raises the surface to 96% opacity. Text uses the regular dark `var(--text)` instead of white on black.
- **Typography & action**: toast text is 0.8rem (12.8 px) at weight 500, left-aligned, line-height 1.4. Padding is `8px 10px 8px 14px`; the "Urungkan" action remains a 44 px touch target with `margin: -4px 0`, `border-radius: 10px`, primary background/contrast, 0.78rem bold text, and a `--focus-ring` 3 px focus outline (not a white ring on the light surface).
- **Entrance motion**: `.toast.is-showing` runs `toast-in 0.28s cubic-bezier(0.22, 1, 0.36, 1)` - opacity `0 -> 1`, `translate(-50%, 10px) -> translate(-50%, 0)`, and `filter: blur(4px) -> blur(0)` so the glass appears to materialise. No scale is animated, keeping the 44 px action hit area at full size from the first frame. `prefers-reduced-motion: reduce` sets `animation: none !important` as before. `showToast` still restarts the animation for consecutive toasts and keeps hover/focus pause.
- **Unchanged**: timings (`duration` default 2800 ms, undo 6000 ms), markup (`#toast`, `.toast-message`, `#toastAction` in `index.html`), action handling, pause on hover/focus, and `hideToast()` semantics (still hides immediately).
- **SW cache & version**: `CACHE_VERSION = 'v0.9.4-1'`, cache `tbk-shell-v0.9.4-1`, 41 `APP_SHELL` entries, 28 import-map modules; `index.html` `app-version` 0.9.4 and Tentang "versi 0.9.4". Changed files: `css/main.css`, `index.html`, `sw.js`.
- **Verified**: local `t56` (21 asserts: version/cache; entrance is `toast-in` 280 ms with `cubic-bezier(0.22, 1, 0.36, 1)` and keyframes opacity 0 -> 1, blur(4px) -> blur(0), translate 10px -> 0 without scale; computed radius 14px < half height; `backdrop-filter` blur(16px) saturate(1.7); translucent gradient with transparent background color; hairline border + shadow; font 12.8 px weight 500 and dark `--text`; short undo toast on one line; Urungkan 44 px with 10 px radius; fits above the visible footer at 500 px with no overflow; plain toast shares the same glass style; reduced motion yields no animation and opacity 1; long text + action inside 360 px without horizontal overflow), `t47` (83), `t49` (161), `t53` (32, Supabase backend), `t55` (51), `t44` (7), `t39` (39); live `t50` (180 asserts at `?v=227843e`); README report rows #188-#189.

## 22.25 More transparent toast glass (0.9.5)

Follow-up tweak to the 0.9.4 toast surface: the white gradient opacity drops from 82%→66% to **56%→38%** (44%–62% transparent, ~53% on average), the backdrop blur increases from `blur(16px)` to `blur(18px)` (still `saturate(170%)`), the `--border-strong` hairline rises to 80% opacity so the rounded-rect outline stays legible, the shadow/inset highlight are softened (`0 12px 30px rgb(15 23 42 / 14%)`, `0 1px 4px rgb(15 23 42 / 6%)`, inset top highlight 75%), and the `@supports not` fallback goes from 96% to 92% surface opacity. Shape (`border-radius: 14px`, `width: max-content`, 58 px bottom offset), text size/weight/color, 44 px Undo action, `toast-in` animation, markup and behaviour are unchanged.

- **SW cache & version**: `CACHE_VERSION = 'v0.9.5-1'`, cache `tbk-shell-v0.9.5-1`, 41 `APP_SHELL` entries, 28 import-map modules; `index.html` `app-version` 0.9.5 and Tentang "versi 0.9.5". Changed files: `css/main.css`, `index.html`, `sw.js`.
- **Verified**: live deployment fetch (`?v=b886bc3`) confirms `app-version` 0.9.5, `sw.js` `v0.9.5-1`, and `css/main.css` with the 56%→38% surface gradient and `blur(18px) saturate(170%)`; the local suite was intentionally not re-run for this CSS-only change. Last full regression at 0.9.4: `t56` (21), `t47` (83), `t49` (161), `t53` (32), `t55` (51), `t44` (7), `t39` (39); live `t50` (180 asserts at `?v=227843e`); README report row #190.

## 22.26 Toast motion following the Animate UI toast recipe (0.9.6)

The transient toast (`.toast`, `role="status" aria-live="polite"`) now uses the motion language of the `animate-ui` skill's hand-built Toast recipe (`references/recipes/toast.md`), implemented in plain CSS/JS because the app is static with no framework, bundler or CDN. Tokens used: `spring.toast` (stiffness 280, damping 24, mass 1), `transition.dismiss` (0.2 s, `ease.away`), `scale.toast` (0.96), `blur.surface` (`blur(4px)`), `blur.icon` (`blur(2px)`), and, for the in-place text swap, `transition.swap` (0.15 s, `ease.out`).

- **Entrance (`spring.toast`)**: `.toast.is-showing` runs `toast-in` for 525 ms with `animation-timing-function: linear(...)` — 36 samples (15 ms spacing) of the analytic spring response x(t) = 1 - e^(-ζω0t)(cos ωd t + ζω0/ωd · sin ωd t), ζ = 0.717, peak 1.0394 at ~270 ms, ending exactly at 1. The curve is applied to opacity, transform and filter, so the ~4% overshoot lands the surface a few pixels past rest (scale overshoot is ~0.2%, blur clamps to 0, opacity clamps to 1). Without `linear()` support (`@supports (animation-timing-function: linear(0, 1))` fails) it falls back to `toast-in 0.5s cubic-bezier(0.23, 1, 0.32, 1)` (`ease.out`). Keyframes rise from the bottom edge: `from { opacity: 0; transform: translate(-50%, 100%) scale(0.96); filter: blur(4px) }` to `to { opacity: 1; transform: translate(-50%, 0) scale(1); filter: blur(0) }`; `.toast` sets `transform-origin: 50% 100%` (`originY: 1`, scale grows out of the edge it rises from). The toast rises its own height from `bottom: calc(58px + env(safe-area-inset-bottom))`.
- **Exit (`transition.dismiss`)**: when the toast times out, `js/ui.js` `leaveToast()` (internal) removes `is-showing` and adds `.is-leaving` (`pointer-events: none`), playing `toast-out 0.2s cubic-bezier(0.33, 0.17, 0.67, 0.5) both`: opacity 1 → 0, `translate(-50%, 0)` unchanged (in place, no travel), scale 1 → 0.96, blur 0 → 4px. After `TOAST_LEAVE_MS` (200 ms) the toast is reset (`hidden`, classes removed, action cleared). A new `showToast` arriving during the exit cancels the leave timer, removes `is-leaving` and plays the entrance again.
- **Retarget in place**: if a toast is shown while the previous one is still resting (`!hidden` and not leaving), the entrance is not replayed and the box does not move; `.is-updating` is added for `TOAST_SWAP_MS` (160 ms) and `.toast-message` / `.toast-action` play `toast-swap 0.15s cubic-bezier(0.23, 1, 0.32, 1) both` (opacity 0 → 1 through `blur(2px)` → 0, never scaling the text — rule B9 / `blur.icon`). The action's `onclick` still calls `hideToast()` and then `onAction()` synchronously, so action clicks (Urungkan) hide at once and the follow-up confirmation toast enters normally. `hideToast()` remains the immediate, non-animated reset used for cleanup and tests.
- **Reduced motion**: `@media (prefers-reduced-motion: reduce)` sets `animation: none !important` on `.toast.is-showing`, `.toast.is-leaving`, `.toast.is-updating .toast-message` and `.toast.is-updating .toast-action`; `leaveToast()` checks `matchMedia('(prefers-reduced-motion: reduce)')` and hides immediately with no exit phase. This keeps the project's existing "reduced motion disables toast animation" rule (the skill would keep a fade/blur without movement); noted as a deliberate deviation.
- **Unchanged**: markup (`#toast`, `.toast-message`, `#toastAction`), `showToast`/`showUndoToast`/`hideToast` signatures, default 2800 ms and undo 6000 ms durations (minimum 800 ms), hover/focus pause (1600 ms recheck), glass surface values from 0.9.5 (56%→38%, `blur(18px) saturate(170%)`, radius 14 px, text 0.8 rem weight 500), 44 px Undo action radius 10 px, 58 px bottom offset, 41-entry app shell, 28 import-map modules.
- **SW cache & version**: `CACHE_VERSION = 'v0.9.6-1'`, cache `tbk-shell-v0.9.6-1`; `index.html` `app-version` 0.9.6 and Tentang "versi 0.9.6". Changed files: `css/main.css`, `js/ui.js`, `index.html`, `sw.js`.
- **Verified**: local `t56` (36 asserts: version/cache; entrance `toast-in` 525 ms with `linear(...)` peak 1.0394, keyframes, bottom transform-origin, mid-entrance opacity; resting glass look, one-line sizing, 44 px action, footer clearance at 500 px; retarget `toast-swap` 150 ms, no entrance replay, surface at rest; timeout exit `toast-out` 200 ms ease.away in place with `pointer-events: none` then reset/hidden; retrigger during exit cancels the leave timer and re-enters; reduced-motion instant show and instant hide; 360 px long text + action fit with visible footer; no exceptions), `t47` (83), `t49` (161; undo toast settle wait added before measuring the 44 px action), `t53` (32, Supabase backend), `t55` (51), `t44` (7), `t39` (39); live `t50` (180 asserts at `?v=044de4b`); README report rows #191-#192.
