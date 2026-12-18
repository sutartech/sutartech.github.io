# Admin monitoring switches (V12.3)

The owner admin page and Testing Manager each show **Monitoring controls** with independent On/Off switches for Private Review, Internal Testing and Closed Testing. Missing settings default to Off. Choices are saved on the server and apply to all campaigns in that section across browsers.

Off rejects new private check-ins/reviews, public custom feedback, app activity and usage pulses for the section. It also prevents OTP enrollment email and optional reminders. Saved emails, selections, feedback and usage history remain available to the owner. On permits intake during valid campaign dates; usage still requires a selected tester and their own sharing consent. Sessions from before a switch transition cannot upload cumulative minutes across the paused period. A previously connected tester may need to reconnect after reactivation.

The restored MyTrip front screen, no-login demo and external Google Play feedback are unchanged. These switches control the custom register, not Google Play enrollment or reviews. V12.3 is already deployed on the existing Apps Script web app URL; no setup or data migration is required.

# Simple email management and scoped Delete

Each section has a searchable people list, with a red **Delete** button beside every email. Private Review labels the list **Reviewers** and does not show tester selection controls. Internal and Closed show their own checkboxes, selected/not-selected badges and **Save current testers** button. Add testers keeps the current selection; Add reviewer opens the private review form.

Delete opens a confirmation with the exact email and campaign. Cancel sends no deletion. Confirm removes only that campaign's tester row and disables its personal link. The same email in another campaign or section is unaffected. Existing feedback remains in the underlying sheet. The existing V12.2 backend already supports scoped removal; this interface update needs no Code.gs replacement.

The three tabs switch directly between sections. Controls adapt to phone screens, keyboard focus stays visible, and automatic refresh pauses while managing emails or confirming a deletion. No live tester entries are changed by the interface deployment.

# Testing Manager cards (V12.2)

Private Review, Internal Testing and Closed Testing keep separate campaign lists and people. Private Review includes existing unassigned review registers and campaigns explicitly created for private review. It no longer lists Internal or Closed campaigns. Those two cards contain only their own selected testers and daily usage records.

The existing 13 December MyTrip register is retained as **MyTrip – Private Review**, including its saved emails, links, reviews and history. The owner-run `setupSeparateTestingSections` function creates distinct, empty Internal and Closed campaigns without copying people, enrolling testers or sending emails. It is idempotent and stops before changing an ambiguous register. Internal starts on the setup date for seven days; Closed keeps the planned 13 December start and fourteen-day range. These dates are monitoring dates, not a claim of Google Play enrollment.

Each card has a **New … campaign** button beside its campaign selector. The form opens above the tester grid and creates a campaign belonging only to that section. Private Review accepts 1–60 days, Internal 1–60 days and Closed 14–60 days. Opening or switching cards only reads records.

This update uses the existing web app URL with the V12.2 backend deployed as version 31. Private review identities cannot connect to usage monitoring or send usage pulses. Only selected testers in an active Internal or Closed campaign can do so.

# Current testers and one-time verification (V12.1)

In the owner register, tick current tester emails under **Select current testers** and click **Save current testers**. Old saved emails start inactive; no old history is deleted. **Add current testers by email** adds missing people while keeping the current checkbox selection. Unticked saved people stay inactive. The email-entry form opens automatically for an empty campaign.

The MyTrip testing entry asks for tester email and consent once. **Send verification code** sends a code only on the tester’s request, and only to a selected, active tester in a campaign scheduled today. Verify the code to connect this device. If several campaigns match, the tester chooses one after verification. Later app openings reconnect automatically while consent and access remain valid. No daily feedback submission is needed, and the removed dashboard feedback buttons are not used. A private tester link remains an alternative.

Current testers can be deselected at any time. They stop recording new usage and disappear from current totals; **Show inactive history** reveals past records. Main admin also shows current tester counts, today’s openings and active minutes. The app cannot read Play Store account identity or establish production eligibility. The one-time email verifies control of an address, not enrollment in Google Play.

OTP challenges expire after ten minutes, allow five incorrect attempts, are rate-limited, and are invalidated after successful use. Codes are stored as salted hashes in script cache. No email is sent merely by opening the app.

# Automatic app testing usage

The owner register is `/admin/testing/register.html`. Select an app and Internal or Closed testing. Create separate campaigns for the two tracks; Internal accepts 1–60 days and Closed accepts 14–60 days. Existing review campaigns keep their records in Private Review.

Connect the campaign’s app, import tester emails, and privately share each Copy app link. A tester opens that link and starts usage sharing once. In an installed MyTrip app, tap Testing and paste the private link if the Android browser uses different storage. Neither Android nor this client reads the Play Store account automatically.

Usage records contain tester ID, campaign, IST date, session ID, section, cumulative active seconds and server timestamps. No form values or trip contents are sent. Visible, focused time stops after 60 seconds without interaction. A local browser lease reduces duplicate counting across tabs. Reports are estimates; clients can be modified and storage/network failures or abrupt app termination can lose recent time. The normal sync interval is 30 seconds. Brief final sync uses keepalive. Usage does not establish Play Console opt-in, continuous enrollment or production eligibility.

Feedback, reviews and older section-selection records remain separate. There is no automatic email send or automatic Play review. The optional Report a problem link opens the tester’s existing private feedback page.

Create a private monitor link to delegate read-only access to one campaign. It exposes registered tester identities and usage, expires after 30 days and can be revoked. A replacement link invalidates the old one. It grants no owner access, tester invitations, editing or enrollment verification.

## Backend

The private complete `SutarTech_V12_Usage_Code.gs` retains the existing consolidated account, vault and testing functions. Replace the existing Code.gs and deploy a new version of the same web app, preserving its URL and Script properties. Do not add a second copy of this module. `tools/UsageTracking.gs` is the public reusable module, with the required integration points documented at its top. A private full backend must stay outside this public repository.

The new TM_Usage sheet is created lazily on the first consented session. Legacy sheet columns are retained. Live deployment must have usageStatus and usagePulse routed to tuClient_, usageManager routed to tuManager_, owner usage operations routed to usageOwner_, and owner reports enriched through tuReport_. Cumulative session upserts make retries idempotent and bound totals by the server-observed session lifetime. Client identity is a private invitation capability, not Google-account verification.

For another app, host SutarTech-Usage.js on its own origin, include it with data-app set to that campaign’s app code and data-endpoint set to the central Testing Manager /exec URL. Current generic sections appear as app time unless its controls expose the supported section attributes.
