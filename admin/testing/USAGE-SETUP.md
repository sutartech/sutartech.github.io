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
