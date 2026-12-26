# Appendix A: User Manual

> **Formatting note for the document author:** when pasting into Word, set the
> entire appendix to Times New Roman 12 pt, justified, 1.5 line spacing. Apply
> bold (not underline) to all numbered headings as per the HCSE236 guideline.
> Figure captions go *below* figures; table captions go *above* tables.
> Replace every `[Insert Figure A.N here]` marker with the relevant screenshot
> from the running application before binding.

---

## A.1 Introduction

This user manual provided step-by-step guidance for the operation of the
Crowdsourced Campus Safety Application (CCSA). The application served two
distinct categories of users — **students** and **campus security / system
administrators** — and the manual was therefore divided into role-specific
sections after a common installation and account-setup section. The manual
assumed that the reader had basic familiarity with a smartphone running
Android 8.0 or later, or iOS 13 or later, and that the reader had access to
the internet during application use.

---

## A.2 System Requirements

The following minimum requirements were established for successful operation
of the CCSA on an end-user device.

**Table A.1: Minimum device requirements for the CCSA.**

| Requirement | Minimum specification |
|---|---|
| Operating system | Android 8.0 (Oreo) or iOS 13.0 |
| Free storage | 200 MB |
| RAM | 2 GB |
| Network | Active Wi-Fi or mobile data (3G/4G/5G) |
| GPS | Hardware GPS enabled and permission granted |
| Display | 4.5-inch screen or larger |
| Other | Expo Go application installed (see §A.3) |

---

## A.3 Getting Started — Installing the Application

The CCSA was distributed during the project defence period through the
**Expo Go** runtime, which allowed the development bundle to be loaded onto
any compatible smartphone without requiring a Google Play Store or App Store
publication. The following steps installed and launched the application.

### A.3.1 Installing Expo Go

1. The user opened the **Google Play Store** (on Android) or the **App Store**
   (on iOS) on their smartphone.
2. The user searched for the application named **"Expo Go"** and tapped
   **Install**.
3. After installation completed, the user opened Expo Go once and accepted
   any first-run prompts.

*[Insert Figure A.1 here]*

**Figure A.1:** The Expo Go application page on the Google Play Store.

### A.3.2 Loading the Campus Safety Application

1. The project supervisor or developer started the application's development
   server by executing the command `npx expo start` from the project's
   `mobile` directory. A QR code was then displayed in the terminal and in
   the browser-based developer console.
2. The user opened **Expo Go** on their smartphone and tapped **Scan QR
   code**.
3. The user pointed the device's rear camera at the QR code displayed on
   the developer's computer screen.
4. Expo Go automatically downloaded the JavaScript bundle and launched the
   Campus Safety Application. The first launch took approximately 10–30
   seconds depending on network speed.

*[Insert Figure A.2 here]*

**Figure A.2:** Expo Go QR code scanner interface used to load the CCSA.

> **Note:** the smartphone and the developer's computer were required to be
> connected to the same Wi-Fi network for the QR code load to succeed. If
> they were on different networks, the developer used the **tunnel** option
> in Expo's developer console to provide a publicly reachable URL.

### A.3.3 Granting Permissions

On first launch, the CCSA requested the following device permissions:

1. **Location (while using the app):** required so that incident reports
   and SOS alerts carried accurate GPS coordinates.
2. **Notifications:** required so that security officers received SOS
   alerts and students received status-change updates.

The user tapped **Allow** on each permission prompt. If a permission was
accidentally denied, it could later be re-enabled from the device's
**Settings → Apps → Expo Go → Permissions** menu.

---

## A.4 Account Setup

### A.4.1 Creating a Student Account

New students created an account directly from the application. The
following procedure was used.

1. On the **Sign In** screen, the user tapped **Create New Student Account**
   at the bottom.
2. The user filled in the following fields on the **Create Account** screen:
   - **Full Name:** letters, spaces, hyphens, and apostrophes only — no
     numbers were accepted.
   - **University Email:** a valid email address in the form
     `name@university.ac.zw` or similar.
   - **Phone Number:** a Zimbabwe mobile number in any of the formats
     `+263 77 123 4567`, `077 123 4567`, or `77 123 4567`.
   - **Emergency Contacts:** the user entered the **name** and **phone
     number** of at least three trusted contacts who would receive an SMS
     alert during an SOS event.
   - **Password:** at least eight characters. Tapping the eye icon (👁)
     toggled the password's visibility.
   - **Confirm Password:** the same password re-typed.
3. If any field was invalid, a red error message appeared directly beneath
   that field and the form refused to submit until the error was corrected.
4. The user tapped **Create Account**. On success, the user was
   automatically signed in and taken to the **Home** screen.

*[Insert Figure A.3 here]*

**Figure A.3:** The Create Account form with inline validation errors
displayed in red.

### A.4.2 Signing In

Returning users signed in as follows.

1. The user launched the application via Expo Go (see §A.3.2).
2. At the **Sign In** screen, the user selected the appropriate role tab:
   **Login as Student** or **Login as Admin**.
3. The user entered their registered **email** and **password**.
4. The user tapped **Sign In as Student** (or **Sign In as Admin**).
5. The application validated the credentials with Firebase Authentication
   and routed the user to the role-appropriate home screen — the **Home**
   screen for students or the **Security Dashboard** for admins.

*[Insert Figure A.4 here]*

**Figure A.4:** The Sign In screen with role toggle.

### A.4.3 Recovering a Forgotten Password

1. On the **Sign In** screen the user tapped **Forgot Password?**.
2. The user entered the email address associated with their account.
3. The user tapped **Send Reset Link**. A password-reset email was sent
   by Firebase to that address within approximately one minute.
4. The user opened the email, tapped the reset link, set a new password
   in the browser page that opened, and then returned to the application
   to sign in normally.

---

### A.4.4 First-Time Introduction

The first time an account was used on a phone, the application showed
a short introduction before the main screens.

1. Four pages explained what the application did. Students saw the
   emergency SOS, anonymous reporting and the campus map; security
   staff saw how SOS alerts, incident reports and announcements were
   handled. The user tapped **Next** to continue, **Back** to return,
   or **Skip** to leave the introduction at any point.
2. The last page explained the two permissions the application used,
   **Notifications** and **Location**. Tapping **Allow** on either
   opened the phone's own permission prompt. Both were optional and
   could be changed later in the phone's settings.
3. The user tapped **Get Started** to open the application.

The introduction could be viewed again from **Settings → About → Show
the introduction again**.

## A.5 Student User Guide

### A.5.1 Home Screen Overview

After a successful student sign-in, the **Home** screen presented a
greeting banner, a prominent red **Emergency Alert** card, two
quick-action cards (**Report Incident** and **Campus Heatmap**), two
resource cards (**Emergency Numbers** and **Safety Statistics**), and a
daily rotating safety tip.

*[Insert Figure A.5 here]*

**Figure A.5:** The student Home screen showing the SOS card and quick
actions.

### A.5.2 Reporting an Incident

The incident-report workflow was designed to be completable in under
sixty seconds in line with Objective 1.5.1 of the project.

1. From the **Home** screen the student tapped the **Report Incident**
   card, or alternatively navigated through any screen offering that
   shortcut.
2. The student selected an **Incident Type** from the horizontal chip
   list (Theft, Assault, Harassment, Vandalism, Unauthorized Access,
   Fire, Medical, Suspicious Activity, Other).
3. The student typed a **Description** of the incident of at least ten
   characters. English was recommended because the severity detection
   reads English, but a description in another language was accepted:
   the application displayed a notice and set the severity from the
   chosen incident type instead (never higher than *Medium*), and
   flagged the report so that security staff read the text.
4. As the student typed, the **Detected Severity** badge below the
   description updated automatically in real time, displaying *Low*,
   *Medium*, or *High* based on the chosen incident type and the
   keywords detected in the description. The student was not required
   to select severity manually.
5. The application captured the student's GPS location automatically
   and confirmed it in the **Location** box together with the fix
   accuracy (for example "Using your current location (accurate to
   ±8 m)"). The student could tap **Use My Location** to update the
   fix. When GPS was switched off, refused or unavailable, or when the
   student had already left the place, the student tapped **Choose on
   Map**, tapped the spot where the incident happened and confirmed
   with **Use This Location**. Exact coordinates were only ever visible
   to campus security; other students saw incidents aggregated into
   zones of roughly 55 m.
6. The student tapped **Submit Report Anonymously**. A confirmation
   dialog appeared offering **View My Reports** or **Done**.
7. To follow a report afterwards, the student tapped **My Reports** on
   the Home screen. Each report sent from that phone was listed with
   its type, the time it was sent and its progress: *Received*, *Being
   handled*, *Resolved* or *Closed*. Because reports were anonymous,
   this list was kept only on the phone; it was empty on another phone
   or after the application was reinstalled.

*[Insert Figure A.6 here]*

**Figure A.6:** The Report Incident form showing the automatically
detected severity badge.

### A.5.3 Triggering an SOS Alert

The SOS feature was the highest-priority safety mechanism in the
application. It transmitted the student's live GPS coordinates to
campus security, and prepared a text message for the student to send
to the registered emergency contacts.

1. From the **Home** screen the student tapped the red **Emergency
   Alert** card. The **Emergency SOS** screen appeared.
2. The student **pressed and held** the large red **SOS** button for
   three full seconds. A circular progress ring filled around the
   button to indicate the hold time remaining.
3. After the hold completed, the device vibrated and the screen turned
   solid red, displaying **SOS ACTIVE**. The application then
   simultaneously:
   - Recorded the alert on the backend server so it appeared on the
     Security Dashboard within three seconds, and sent a push
     notification to every on-duty security officer.
   - Opened the device's SMS application with a pre-filled message
     containing a Google Maps link to the student's position at that
     moment, addressed to all registered emergency contacts. The
     student tapped **Send** in the SMS application to dispatch the
     message. The contacts did not receive live tracking; a **Text my
     contacts** button on the SOS Active screen reopened the message.
4. While the SOS was active, the student's GPS coordinates were
   transmitted to the backend every three seconds, allowing campus
   security to track the student's movement in real time.
5. If the phone could not obtain a GPS fix (for example indoors with
   location services off), the alert was **still sent**. The screen
   showed "Location unavailable — security will call you", and the
   Security Dashboard displayed the student's phone number with a
   **Call Student** button in place of the map link.
6. A status line under the pulsing indicator confirmed whether security
   had received the alert ("Security notified — waiting for an officer
   to respond"). When an officer accepted the alert on the dashboard,
   the screen changed to "Security is responding" within about five
   seconds. If the server could not be reached, the line read "Could
   not reach security" with a **Retry** button, and the **Call
   Security** / **Call Police** buttons dialled the campus control
   room and the Zimbabwe Republic Police (995) directly.
7. The alert stayed active if the student left the SOS screen. The
   Home screen's red card read **SOS is active** and returned the
   student to the SOS Active screen, and location continued to be sent
   while the application was open. If the application was closed and
   reopened, the active alert was recovered from the server.
8. When security closed the alert, the SOS Active screen was dismissed
   and the student was told the alert had been closed.

*[Insert Figure A.7 here]*

**Figure A.7:** The SOS Active screen showing the pulsing indicator,
live coordinates, and emergency-contact list.

### A.5.4 Cancelling an SOS Alert

If the SOS had been triggered in error, or if the situation had
resolved, the student cancelled the alert as follows.

1. On the **SOS Active** screen the student tapped **Cancel SOS** near
   the bottom.
2. A confirmation dialog asked the student to confirm.
3. The student tapped **Yes, Cancel**. The alert was closed on the
   server and the SOS Active screen was dismissed. If the server could
   not be reached, the screen stayed active and told the student that
   security still saw the alert, so the two never disagreed.

### A.5.5 Viewing the Campus Heatmap

The heatmap visualised aggregated incident reports as coloured circles
overlaid on an interactive OpenStreetMap campus map.

1. The student tapped the **Campus Heatmap** card on the Home screen or
   the **Map** tab in the bottom navigation bar.
2. The map displayed Low (green), Medium (orange), and High (red)
   risk circles. To protect reporters, each circle represented a zone
   of roughly 55 m containing **at least two** reports from the last 90
   days; a single report was never shown on its own.
3. The student could narrow the map using three rows of chips below
   it: the **period** (7, 30 or 90 days), the **incident type** (all
   nine types, scrolled sideways) and the **severity** (any, high,
   medium or low). A line above the chips stated what was shown, for
   example "2 areas with 2 or more reports · theft, last 30 days", and
   **Reset** returned to the defaults. The two-report minimum applied
   to whatever was selected, so a narrower filter could show fewer
   areas. Security and administrator accounts saw each report as its
   own point instead of aggregated areas.
4. The **Locate Me** button (bottom-right) centred the map on the
   student's current GPS position.
5. The heatmap refreshed every thirty seconds while the screen was
   open, and the "Updated" line could be tapped to refresh immediately.
   If the server could not be reached, a warning banner said so and
   the last loaded data remained visible.

*[Insert Figure A.8 here]*

**Figure A.8:** The Campus Heatmap screen with severity circles and
filter chips.

### A.5.6 Viewing Safety Statistics

1. The student tapped **Safety Statistics** on the Home screen.
2. The screen displayed total-incident, resolution-rate, pending, and
   SOS-handled counts for the last 90 days; a horizontal bar chart
   broken down by incident type; a severity distribution panel; and a
   ranked **Top Safety Hotspots** list. Each hotspot was labelled with
   the nearest place name rather than raw coordinates.
3. The student tapped any hotspot row to open the heatmap zoomed in on
   the selected location with a red highlight marker.

### A.5.7 Notifications

1. The student tapped the **Alerts** tab in the bottom navigation bar.
   A red badge on the tab showed the number of unread notifications.
2. The screen listed all notifications addressed to the student in
   reverse chronological order. Unread notifications were highlighted.
3. Tapping a notification marked it as read. Where the notification
   was about something that could be opened, shown by an arrow at the
   end of the row, the application opened it: a student was taken to
   the SOS screen, and a security officer to the Live SOS Tracker or
   the dashboard.
4. The student tapped **Mark all read** to clear unread indicators.

### A.5.8 Settings and Emergency Contacts

1. The student tapped the **Settings** tab in the bottom navigation
   bar (or the gear icon in any screen header).
2. The top of the screen showed the student's name, email address,
   phone number and role, followed by their **emergency contacts**. A
   yellow notice appeared when fewer than three contacts were saved.
3. The student tapped **Edit profile** to change their **full name**,
   **phone number** and **emergency contacts** (at least three, at
   most five). Any problem was shown in red under the field concerned
   when the student tapped **Save Changes**. If the student tried to
   leave with unsaved changes, the application asked whether to keep
   editing or discard them. Security and administrator accounts were
   not required to add emergency contacts.
4. The screen also allowed the student to:
   - Toggle **Safety alerts** (push notifications) on or off. If
     notifications had been blocked for the application in the phone's
     own settings, a notice said so and offered **Open phone
     settings**.
   - Toggle **Share approximate location**. This was **off by
     default**. When switched on, the application sent the phone's
     position, rounded to about 10 m, to the server every five minutes
     while the application was open, so that the student could be
     warned about high-severity incidents within 500 m. The position
     was never shown to other students and was deleted after 24 hours.
   - See whether their **email address was verified**. A verification
     link was emailed at registration; **Send link** sent it again.
     Verification was not required to use the application.
   - **Change password**, by entering the current password and a new
     one of at least eight characters.
   - **Delete account**. After the student re-entered their password
     and confirmed, the server removed their name, email, phone
     number, emergency contacts, notifications and shared location,
     removed their name and phone number from past SOS alerts, and
     closed any open SOS alert. Anonymous incident reports were kept.
     Security and administrator accounts could not be deleted this way.
   - Choose the **Appearance**: **Light**, **Dark**, or **Match
     phone** to follow the phone's own light or dark setting. Maps and
     exported reports were always shown in light colours.
   - See the application **version** and, where the institution had
     published it, open the **Privacy notice**.
   - **Sign out** of the application. Signing out ended the session on
     the device and stopped push notifications to it.

---

## A.6 Security and Administrator User Guide

### A.6.1 Security Dashboard Overview

After a successful admin sign-in, the **Security Dashboard** was loaded
in place of the student Home screen. The dashboard auto-refreshed every
ten seconds, and accelerated to every three seconds while any SOS alert
was active.

The dashboard displayed:
- A row of summary statistics: **Total**, **Pending**, **Active SOS**,
  **Resolved**.
- Three segments: **SOS** (each open alert), **Incidents** (the most
  recent reports with status and severity badges and the nearest place
  name), and **History** (recently closed SOS alerts).
- A warning banner whenever the server could not be reached, so the
  officer knew the list might be out of date. The dashboard never
  displayed sample or placeholder data.

Officers received a high-priority push notification for every new SOS
and incident; tapping an SOS notification opened the live tracker
directly.

*[Insert Figure A.9 here]*

**Figure A.9:** The Security Dashboard showing summary statistics and
active alerts.

### A.6.2 Responding to an Active SOS

Each active SOS alert appeared on the dashboard as a red-bordered card
displaying the **LIVE** indicator, the time since the last GPS update,
the user's name, the nearest place name, and three action buttons.

1. The security officer reviewed the **LIVE — Updated X seconds ago**
   line to confirm the alert was still receiving location updates.
2. The officer tapped **Track Live** to enter the live tracker screen
   (see §A.6.3), or **Open in Maps** to open the location in the
   device's native maps application for navigation. If the student's
   phone had not provided a location, the card said so and offered a
   **Call Student** button instead.
3. Once the officer had reached the student and the incident had been
   contained, the officer tapped **Mark Responded** to close the alert.
   A confirmation dialog appeared, and on confirmation the alert was
   removed from the active list.

### A.6.3 Live SOS Tracking

The **Live SOS Tracker** screen presented an interactive Leaflet map
that auto-followed the student's GPS pin in real time.

1. The officer tapped **Track Live** on any active SOS card on the
   dashboard.
2. The tracker screen opened, centred on the student's most recent
   coordinates. A red pulse marker indicated the student's position,
   and a dashed red trail showed the student's path since the alert
   began.
3. The header displayed a flashing **LIVE** badge and the relative
   time since the last GPS update (e.g. "Updated 2s ago").
4. The map panned automatically each time a new GPS fix arrived
   (approximately every three seconds).
5. The officer could tap **Open in Maps** to switch to turn-by-turn
   navigation, **Call Student** to phone the student directly, or
   **Mark Responded** to close the alert and return to the dashboard.
   Marking an alert as responded also sent the student a notification
   that security was on the way.

*[Insert Figure A.10 here]*

**Figure A.10:** The Live SOS Tracker screen showing the moving pin
and the trail of past positions.

### A.6.4 Managing Incident Reports

For each report listed in the **Recent Incident Reports** section, the
officer could perform the following actions.

1. **Open in Maps:** the officer tapped this button to open the
   incident location in the device's native maps app.
2. **Accept:** for a report with status *Pending*, this transitioned
   the report to *Active*, indicating that security had taken
   ownership of the case.
3. **Resolve:** this marked the report as completed and removed it
   from the pending count.
4. **Delete:** this permanently removed the report from the database.
   A confirmation dialog warned that the action was irreversible.

To find a report, the officer typed in the **Search** box above the
list, which matched the description, type and severity, or tapped
**All**, **Pending**, **Active** or **Resolved** to filter by status.

Tapping a report, or its **Details** button, opened the full report:
the complete description, a map and the coordinates of the location,
and a **History** listing each status change with the name of the
officer who made it and the time. The same actions were available
there, together with **Reopen** for a resolved report.

### A.6.4a Sending an Announcement

Security officers and administrators could notify many people at once.

1. The officer tapped the **Settings** tab and, under **Staff Tools**,
   tapped **Send announcement**.
2. The officer chose who should receive it (**Everyone**, **Students**
   or **Staff**), optionally typed a title, and typed a message of up
   to 300 characters.
3. The officer tapped **Send** and confirmed. Each recipient received a
   push notification and an entry on their **Alerts** tab. An
   announcement could not be recalled, and each staff member could
   send at most five per hour.

### A.6.4b Managing Users (Administrators Only)

1. The administrator tapped the **Settings** tab and, under **Staff
   Tools**, tapped **Manage users**. The screen listed all security
   and administrator accounts.
2. To find a student, the administrator typed part of a name or email
   address in the search box.
3. The administrator tapped an account, tapped **Make Security**,
   **Make Admin** or **Make Student**, and confirmed. The person had
   to sign out and sign in again for the change to take full effect.
   Administrators could not change their own role.

### A.6.5 Generating Monthly Reports

The application generated and exported a printable monthly summary
suitable for distribution to university management.

1. The administrator tapped the **Reports** tab in the bottom
   navigation bar.
2. The administrator selected the desired month and year using the
   navigation arrows at the top of the screen.
3. The screen displayed total incidents, resolution rate, top hotspot,
   and a month-on-month trend (improvement or increase percentage).
4. The administrator tapped **Export as PDF**. The application
   rendered a formatted PDF document and opened the device's standard
   share sheet, allowing the file to be emailed, saved to cloud
   storage, or sent over a messaging application.

*[Insert Figure A.11 here]*

**Figure A.11:** A generated Monthly Safety Report rendered as PDF.

---

## A.7 Troubleshooting

The following common issues were anticipated, and their resolutions
were documented for end users.

**Table A.2: Common issues and resolutions.**

| Issue | Resolution |
|---|---|
| A grey **No connection** label appeared near the top of the screen. | The phone could not reach the Campus Safety server. The user checked Wi-Fi or mobile data and tapped the label to try again; it disappeared by itself once the connection returned. While it was shown, an SOS that could not be sent was retried automatically when the connection came back, and an unsent incident report was kept on the phone and restored the next time **Report Incident** was opened. In an emergency without a connection, the user called campus security using the number shown on the Home screen. |
| The QR code in Expo Go failed to load the app. | The user verified that the phone and the developer machine were on the same Wi-Fi network. If they were not, the developer was asked to use the **tunnel** option in Expo's developer console. |
| The map screen displayed a blank grey area. | The user tapped the **Locate Me** button and confirmed that location permission had been granted in the device's settings. |
| "Could not reach security" appeared after triggering an SOS. | The user tapped **Retry**. If the retry also failed, the user tapped **Call Security** or **Call Police** on the same screen — the SOS screen was designed to work as a dialler even when the server was unreachable. |
| Push notifications never arrived. | On Android, push notifications did not work inside Expo Go (Expo SDK 53 and later). Testers installed the development or production build. The user also confirmed **Safety alerts** was switched on in Settings and that notification permission had been granted. |
| The Security Dashboard appeared empty for an admin user. | The administrator pulled the dashboard down to refresh manually. If the empty state persisted, the backend service was either offline or the admin's session token had expired and required a re-sign-in. |
| The incident report refused to submit despite a complete form. | The user reviewed every field for red error text and addressed each error individually. The most frequent causes were a description shorter than ten characters or a missing location; in the latter case the student chose the place with **Choose on Map**. |
| The application crashed or froze. | The user closed Expo Go entirely from the device's recent-apps switcher and reopened it, then re-scanned the QR code. |
| Emergency-contact SMS messages were not sent. | The user verified that the SMS application opened automatically after the SOS was triggered, and that the user tapped **Send** within that application. The CCSA itself did not send the SMS — it only pre-filled the message. |

---

## A.8 Support

For issues not resolved by §A.7, end users contacted the project
authors directly at the email addresses listed in the front-matter of
this dissertation. During the defence period, technical issues were
also escalated in person to the supervising lecturer.

---

*End of Appendix A — User Manual.*
