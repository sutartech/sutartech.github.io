# Testing Manager cards

The manager opens with three cards: **Private Review**, **Internal Testing**, and **Closed Testing**. Open one card to see only its controls, then use **All three sections** to return.

Internal and Closed cards list only campaigns assigned to that type. Each has its current tester selection, daily app usage grid, app connection and new-campaign form. New campaigns inherit the selected card's type. There is no daily/review/usage view selector to switch accidentally.

Private Review keeps existing review schedules, reviewer links, feedback reports and review-day grids. It can show private reviews for any existing campaign, including historical reviewers. Private review management does not change who is an active tester or move campaign records.

If an old campaign has no testing type, expand **Assign existing campaigns** on the three-card home screen and choose Internal or Closed. Its existing data is retained. Opening any card only reads records.

This layout change requires no Apps Script deployment or Code.gs replacement. The existing V12.1 backend remains in use.

# Current testers and one-time verification (V12.1)

In the owner register, tick current tester emails under **Select current testers** and click **Save current testers**. Old saved emails start inactive; no old history is deleted. Optional email-list entry adds missing people and makes only the pasted list current.

The MyTrip testing entry asks for tester email and consent once. **Send verification code** sends a code only on the tester’s request, and only to a selected, active tester in a campaign scheduled today. Verify the code to connect this device. If several campaigns match, the tester chooses one after verification. Later app openings reconnect automatically while consent and access remain valid. No daily feedback submission is needed, and the removed dashboard feedback buttons are not used. A private tester link remains an alternative.

Current testers can be deselected at any time. They stop recording new usage and disappear from current totals; **Show inactive history** reveals past records. Main admin also shows current tester counts, today’s openings and active minutes. The app cannot read Play Store account identity or establish production eligibility. The one-time email verifies control of an address, not enrollment in Google Play.

OTP challenges expire after ten minutes, allow five incorrect attempts, are rate-limited, and are invalidated after successful use. Codes are stored as salted hashes in script cache. No email is sent merely by opening the app.

# Automatic app testing usage

The owner register is `/admin/testing/register.html`. Select an app and Internal or Closed testing. Create separate campaigns for the two tracks; Internal accepts 1–60 days and Closed accepts 14–60 days. Existing campaigns keep their records and require the owner to choose a track.

Connect the campaign’s app, import tester emails, and privately share each Copy app link. A tester opens that link and starts usage sharing once. In an installed MyTrip app, tap Testing and paste the private link if the Android browser uses different storage. Neither Android nor this client reads the Play Store account automatically.

Usage records contain tester ID, campaign, IST date, session ID, section, cumulative active seconds and server timestamps. No form values or trip contents are sent. Visible, focused time stops after 60 seconds without interaction. A local browser lease reduces duplicate counting across tabs. Reports are estimates; clients can be modified and storage/network failures or abrupt app termination can lose recent time. The normal sync interval is 30 seconds. Brief final sync uses keepalive. Usage does not establish Play Console opt-in, continuous enrollment or production eligibility.

Feedback, reviews and older section-selection records remain separate. There is no automatic email send or automatic Play review. The optional Report a problem link opens the tester’s existing private feedback page.

Create a private monitor link to delegate read-only access to one campaign. It exposes registered tester identities and usage, expires after 30 days and can be revoked. A replacement link invalidates the old one. It grants no owner access, tester invitations, editing or enrollment verification.

## Backend

The private complete `SutarTech_V12_Usage_Code.gs` retains the existing consolidated account, vault and testing functions. Replace the existing Code.gs and deploy a new version of the same web app, preserving its URL and Script properties. Do not add a second copy of this module. `tools/UsageTracking.gs` is the public reusable module, with the required integration points documented at its top. A private full backend must stay outside this public repository.

The new TM_Usage sheet is created lazily on the first consented session. Legacy sheet columns are retained. Live deployment must have usageStatus and usagePulse routed to tuClient_, usageManager routed to tuManager_, owner usage operations routed to usageOwner_, and owner reports enriched through tuReport_. Cumulative session upserts make retries idempotent and bound totals by the server-observed session lifetime. Client identity is a private invitation capability, not Google-account verification.

For another app, host SutarTech-Usage.js on its own origin, include it with data-app set to that campaign’s app code and data-endpoint set to the central Testing Manager /exec URL. Current generic sections appear as app time unless its controls expose the supported section attributes.
