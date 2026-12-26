# Changelog

## Unreleased — dark mode

- Light and dark themes. Settings → Appearance offers Light, Dark and Match phone; the choice is
  stored on the device. The default is Light (`DEFAULT_THEME_PREFERENCE` in
  `context/ThemeContext.js`); change it to `'system'` to follow the phone by default.
- `constants/theme.js` now has `LIGHT_COLORS` and `DARK_COLORS` with identical keys. Screens get
  their palette and styles from `useThemedStyles(createStyles)` instead of importing `COLORS`.
  All 37 styled components and screens were converted.
- New semantic colours: `surface`, `link`, `dangerText`, `successText`, `warningText` and tinted
  notice backgrounds with their text colours, replacing hard-coded hex values.
- Accessibility fix in the existing light theme: orange warning text on white was 2.7:1; it now
  uses a darker orange (5:1). Tests check contrast ratios for both palettes.
- Maps, the PDF report and the red "SOS active" screen look the same in both themes.
- `app.json` `userInterfaceStyle` is now `automatic`, so "Match phone" works in builds.

## Unreleased — heatmap filters

- The campus map can be filtered by period (7, 30 or 90 days), by any of the nine incident types
  (only four were offered before) and by severity. A line under the map says what is shown, with
  a Reset when anything is changed from the defaults.
- `GET /api/incidents/heatmap` accepts `days` (7, 30, 90) and `severity`, and now rejects unknown
  `type`, `severity` and `days` values with 400 instead of returning an empty map.
- Security and admin users now get individual reports on the map (`precision=full`, which the
  server already supported but the app never requested). Students still see only areas with two
  or more reports matching the filters.

## Unreleased — onboarding

- A short introduction is shown the first time an account is used on a phone: what the app does
  (different pages for students and for staff), then a page that explains the notification and
  location permissions before the system asks for them. It can be skipped at any point.
- The notification permission prompt no longer appears the instant someone signs in; push
  registration waits until the introduction is finished or skipped.
- Settings → About → "Show the introduction again".
- Whether it has been seen is stored on the device per account (`services/onboarding.js`), so
  existing users see it once after updating.

## Unreleased — branding

- The app is now named "Campus Safety" on the phone (was "mobile").
- Real icon set replacing the Expo placeholders: app icon, Android adaptive icon with a themed
  (monochrome) variant, splash mark on the brand blue, status-bar notification icon and web
  favicon. Drawn by `mobile/scripts/generate-icons.js` (no dependencies).
- In-app logo (`AppLogo`) on the sign-in screen, the loading screen and Settings → About; the
  loading screen matches the splash colour.
- `slug` and `android.package` are unchanged.

## Unreleased — settings polish

- Profile editing moved to its own Edit Profile screen: errors appear under the field, the Save
  button shows progress and is disabled until something changes, the form always starts from the
  saved profile, and leaving with unsaved changes asks first.
- Staff accounts can now save their profile without emergency contacts or a phone number
  (previously three contacts were demanded of everyone). Students still need three.
- Settings is regrouped: profile, emergency contacts (with a notice when a student has too few),
  staff tools, privacy and alerts, account, about.
- Settings warns when safety alerts are on but notifications are blocked in the phone's settings,
  with a shortcut to those settings.
- About shows the real app version, and a Privacy notice link when `EXPO_PUBLIC_PRIVACY_URL` is set.
- Sign out explains what it does, shows progress, and is no longer styled as the primary action.

## Unreleased — offline handling

- The app now knows when the server cannot be reached (`services/connectivity.js`): every API call
  reports whether it got an answer, and while unreachable a health request is retried every 10 s
  and when the app returns to the foreground. No new native dependency.
- A floating "No connection · Tap to retry" pill appears on every screen while offline, and the
  Home status line stops claiming to be connected and shows the security number instead.
- Screens that refresh on a timer reload the moment the connection returns.
- An SOS that could not be sent is retried automatically when the connection returns; the idle SOS
  screen warns that an alert may not get through and points to the call buttons.
- An unsent incident report is saved on the phone as a draft and restored the next time the report
  screen is opened; it is removed once sent, discarded, or when the account is deleted.

## Unreleased — staff tools

- Manage Users screen for admins (Settings → Staff Tools): lists staff, searches every account by
  name or email, and changes a role with a confirmation. New `GET /api/auth/users` (admin only;
  returns name, email, role and creation date — never phone, contacts or push token).
- Send Announcement screen for security and admins: title, message and audience (everyone,
  students or staff). New `POST /api/notifications/broadcast` stores an in-app notification per
  recipient, sends a push, keeps an audit record under `announcements`, and is limited to 5 per
  staff member per hour.
- Incident detail screen for staff: full description, map, coordinates, status history with the
  officer's name, and Accept / Mark Resolved / Reopen / Delete. `GET /api/incidents/:id` now
  includes `history`.
- Dashboard incident list gains a text search and a status filter, and cards open the detail.

## Unreleased — notifications

- Tapping a row on the Alerts tab now opens what it is about (and marks it read): staff go to the
  live SOS tracker or the dashboard, students to their SOS screen. Rows that open something show
  a chevron.
- Unread badge on the Alerts tab (new `GET /api/notifications/unread-count`, `NotificationsProvider`).
  It refreshes every minute, when the app returns to the foreground and when a push arrives.
- Push taps and in-app taps share one routing function (`utils/notificationRoute.js`). A "nearby
  incident" push now opens the map instead of an Alerts list that had no matching entry, and a
  student tapping an SOS push lands on their SOS screen.
- A push tapped while the app is closed is no longer lost: the navigation is held until the
  session is restored and the target screen exists.

## Unreleased — reporting improvements

- Reports no longer need GPS. The report screen has "Choose on Map" (new `LocationPickerModal`,
  `LeafletMap` gains `pickable` / `onPick`); the incident stores `locationSource: 'gps' | 'manual'`
  and the staff card says when the spot was chosen by hand.
- Descriptions in other languages are accepted instead of rejected. Severity then comes from the
  incident type only, capped at medium (`severityForReport`, shared classifier), the incident is
  stored with `severitySource: 'type'`, and the staff card tells the officer to read the text.
  Such a report can never trigger the high-severity alert to nearby students.
- "My Reports" screen (Home → My Reports) shows the progress of reports sent from this phone.
  Reports stay anonymous: IDs are kept on the device and looked up through the new
  `POST /api/incidents/lookup`, which returns type, severity, status and times only.
- Fixed the monthly-report test, which failed on the first day of any month.
- Not included: photo attachments. They need Firebase Storage (a paid-plan feature for new
  projects) and a decision on who may view and how long photos are kept.

## Unreleased — navigation polish

- Back buttons on Report Incident, Emergency SOS (idle and active) and Safety Statistics. Leaving
  the active SOS screen does not cancel the alert.
- New shared `ScreenHeader` component, also used by Emergency Numbers, Live SOS Tracker, Change
  Password and Delete Account.
- Bottom tabs use real icons (Ionicons) instead of the first letter of the label. Adds
  `@expo/vector-icons` and `expo-font` as direct dependencies, so installed builds need a rebuild.

## Unreleased — account requirements

- Students can delete their own account from Settings (new `DELETE /api/auth/account`). It needs
  the password again, removes the profile, presence and notifications, strips the name, phone and
  contacts from that user's SOS alerts (closing any open one) and deletes the Firebase Auth user.
  Staff accounts are refused and must be removed by an administrator.
- Change password screen in Settings (current password required).
- A verification email is sent at registration; Settings shows the status and can re-send the link.
  Verification is not enforced anywhere.
- Minimum password length raised from 6 to 8 for new registrations and password changes. Existing
  passwords keep working.

## Unreleased — SOS trust

- The student's SOS screen now follows the alert on the server (new `GET /api/sos/mine`): it shows
  "Security is responding" when an officer accepts it and closes when security closes it. "Help is
  on the way" is no longer shown before anything has been confirmed.
- SOS state lives above the navigator (`SOSProvider`): leaving the SOS screen no longer drops the
  alert or stops location updates, Home shows an "SOS is active" card, and an open alert is
  recovered from the server after the app restarts or returns to the foreground.
- Retry checks whether the earlier attempt reached the server before resending, so a timeout no
  longer produces a duplicate alert.
- Cancel only dismisses the screen once the server has closed the alert.
- The screens no longer claim emergency contacts receive live location. They state that security is
  alerted automatically and that contacts get a text the student must send; a "Text my contacts"
  button reopens the message.

## Unreleased — deployment hardening

### Security
- Self-registration always creates a `student`; the `role` field in the request is ignored. Roles are
  changed only via `create-admin` or the new admin-only `PUT /api/auth/users/:uid/role`, which also
  sets a Firebase custom claim.
- Realtime Database rules now deny all client reads and writes (the backend uses the Admin SDK).
  Previously any signed-in user could promote themselves to admin and rewrite every incident, SOS
  alert and notification.
- Rate limits are keyed by user id instead of IP address, so shared campus Wi-Fi can no longer lock
  out every student after three SOS alerts. Failed SOS requests do not count against the limit.
- `markAsRead` checks notification ownership. Raw incident records are staff-only.
- Server-side input validation for every endpoint (coordinates, lengths, emails, phones); body limit
  reduced from 10 MB to 100 kB; CORS restricted to `CORS_ORIGINS`.
- Removed the unused Google Maps API key from `app.json` and the unused `react-native-maps`,
  `jsonwebtoken` and `bcryptjs` dependencies. **The key must still be rotated in Google Cloud.**
- Logout now ends the Firebase session; a 401 from the API signs the user out.

### SOS correctness
- Press-and-hold fires after a true 3 seconds (was 1 second).
- An SOS without GPS is sent anyway with `locationStatus: none` instead of a hard-coded campus point;
  the dashboard and tracker show a "call the student" fallback and the student's phone number.
- Retry re-acquires GPS and resends; 4xx errors other than 408/429 are not retried.
- `tel:911` replaced by Zimbabwe numbers (Police 995, Ambulance 994, Fire 993, General 999) and a
  configurable campus control-room number.
- Push notifications now actually work: Expo push tokens are registered after login and the backend
  sends via `expo-server-sdk`; dead tokens are pruned. Officers are pushed for SOS/incidents,
  students are pushed when security responds, and taps deep-link to the tracker.
- Login aborts if the profile cannot be loaded instead of silently assuming `student`.

### Privacy
- Students receive heatmap and statistics as ~55 m grid cells with at least two reports from the last
  90 days; staff may request full precision. Severity is computed on the server.
- Nearby-incident alerts use an opt-in `presence` node (rounded coordinates, 2-hour freshness) instead
  of scanning every user profile. New Settings toggles for alerts and location sharing.
- Structured JSON logging with redaction of names, phones, emails, coordinates and tokens.
- Coordinates removed from notification text and from student-facing screens.
- Leaflet pinned with Subresource Integrity; WebView navigation locked to the inline document.
- `scripts/purge.js` implements retention (SOS 90 d, notifications 60 d, presence 24 h).

### Performance
- Indexed, bounded Realtime Database queries (status/timestamp windows, `limitToLast`) replace
  whole-table scans.
- `usePolling` pauses polling when a tab is unfocused or the app is backgrounded; intervals relaxed
  (heatmap 30 s, notifications 30 s, monthly report 60 s, dashboard 10 s / 3 s during an SOS).
- Dashboard lists use `FlatList`; auth context value is memoised; reverse-geocode cache has a TTL.

### Architecture
- Shared `LeafletMap`, `Badge`, `ErrorState`, `PlaceLabel` components; `useSOS` hook; dashboard and
  SOS screens split into small files. All demo/sample data fallbacks removed.
- Backend `notifyOfficers`, `hotspots`, `validate`, `logger` utilities; `asyncHandler`.

### Tooling
- ESLint 9 + Prettier for both packages, Jest suites (backend with supertest against an in-memory
  Firebase fake; mobile with jest-expo), GitHub Actions CI, root scripts, `check:shared` and
  `check:rules` guards.
- README rewritten; new `docs/DEPLOYMENT.md` and `docs/PRIVACY.md`; user manual updated.
