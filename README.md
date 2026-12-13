# Sutar Tech — multi-user member pages

Static site on GitHub Pages + Google Sheet + one Apps Script web app.
No build step, no server, no dependencies.

Your values are already filled in:

- Sheet: `1gBjxFXd3Z404obQ-5z5QezDjw3-3DTR0yybH9iDe87M`
- Web app: `https://script.google.com/macros/s/AKfycbyKSBKoFabAXXxmt8RV-P0nE-gsYfuqKa1A6ZLi9EWidqbQ1XTUyijJOrDzxcI3An9n/exec`
- Site: `https://sutartech.github.io/`

---

## Step 1 — Apps Script

1. Open your script project and **replace everything** with `Code.gs` from this folder.
2. *Project settings → Script properties* → add two:

   | Property    | Value                                |
   |-------------|--------------------------------------|
   | `PEPPER`    | any long random string, 40+ chars    |
   | `TOKEN_KEY` | another long random string           |

   (Optional third: `SHEET_ID` — only if you ever change spreadsheets.)
3. Run `setupSheet()` once. Approve the permission prompt. It creates the six
   tabs with their header rows.
4. Run `seedOwner()` once. Open *Executions* or the log — it prints:

   ```
   user id: admin
   password: Sutar@xxxxxx
   ```

   Write that down. Change it from the dashboard afterwards.
5. Optional: run `seedDemoMember()` to get a `sarada / demo123` account with
   sample content, so the dashboard isn't empty.
6. **Deploy → New deployment → Web app**, *Execute as:* **Me**,
   *Who has access:* **Anyone**. 

   ⚠ Every time you edit `Code.gs` you must go
   *Deploy → Manage deployments → ✏️ → Version: New version → Deploy*,
   or the live site keeps running the old code.
7. Sanity check — open this in a browser tab:
   `…/exec?ping=1` → should print `{"ok":true,"pong":true}`

## Step 2 — GitHub

Copy everything inside `site/` to the root of your `sutartech.github.io` repo:

```
/index.html              landing page listing members
/admin/index.html        the dashboard
/assets/api.js           talks to the web app
/assets/common.js        themes + the page renderer
/404.html                catch-all: renders ANY member, no folder needed
/sarada/index.html       optional real folder (indexable by Google)
```

Commit and push. In *Settings → Pages*, source = `main` branch, `/root`.

## Step 3 — Add a member

**That's it:** sign in at `https://sutartech.github.io/admin/` as `admin`,
open the Owner console, click **Invite a member**, give them the temporary
password it shows.

No folder. No commit. No file.

`404.html` is a catch-all: GitHub Pages serves it for any path that has no
real file, so `/meera` and `/meera/prices` render straight from the sheet the
moment the account exists. Sub-pages the member creates in the dashboard work
the same way — nothing to add on your side, ever.

**The one trade-off:** those URLs return HTTP 404, so Google won't index them.
Visitors see a perfectly normal page; search engines skip it. If a particular
member needs to rank on Google, give that one a real folder — copy
`sarada/index.html` to `meera/index.html` and change one line:

```js
var SLUG = 'meera';
```

A real folder always wins over the catch-all, so you can do this for two
members and leave the other twenty on the fallback.

Member photos: commit a square image as `/<slug>/avatar.jpg`.

---

## What each file does

| File | Role |
|---|---|
| `Code.gs` | Everything server-side: login, hashing, tokens, reads, writes, invites, analytics. The only place secrets live. |
| `assets/api.js` | Thin `fetch` wrapper. Posts as `text/plain` so Apps Script needs no CORS preflight. Holds the session token in `sessionStorage`. |
| `assets/common.js` | The four themes, six channel types, and `renderPage()` — used by both the dashboard preview and the real member pages, so they can never drift apart. |
| `admin/index.html` | The dashboard: profile, pages, links, channels, theme, live phone preview, publish, owner console, ⌘K palette. |
| `404.html` | Catch-all member page. Reads the slug from the URL, so every member works with zero files. Also renders sub-pages from the `body` column. |
| `<slug>/index.html` | Optional real folder for a member who needs Google indexing. Identical, but the slug is hardcoded. |

## Security, honestly

A static site cannot keep a secret — anyone can read the JavaScript. So:

- every password check and every write happens **inside Apps Script**;
- the sheet stores salted SHA-256 hashes plus a pepper held in script
  properties, never passwords;
- session tokens are HMAC-signed and expire in 12 hours;
- members can only ever read or write their own slug; only `role: owner`
  can list members or edit someone else's page.

That is enough to stop members editing each other's pages. It is not
bank-grade. Keep nothing confidential in the sheet.

## Known limits

- Free Apps Script quota is roughly 20,000 calls and 90 minutes of runtime a
  day — fine for dozens of members.
- Follower counts are typed in by hand. Live Facebook/Instagram numbers need
  an API token, which a static site can't hold; a nightly Apps Script trigger
  could fetch and cache them if you register an app.
- No password-reset email. The owner runs `resetPassword('userId', 'newPw')`
  in the script editor.
- Public reads are cached for 5 minutes, so a published change can take that
  long to appear for visitors. Publishing clears the cache for that slug, so
  usually it's instant.


## SutarTech One — workspace and public catalogue (V2)

- `/workspace/`: sign in through the existing member console, then open My workspace in the same tab. Create a unique vault passphrase (12+ characters). Add application links, categories, descriptions and favourites. Search, sort, archive, restore and export an encrypted backup.
- The workspace registry is browser-local, encrypted with AES-GCM and a PBKDF2-derived key. It is not a server-side application registry or a single sign-on system. The linked applications must enforce their own authorisation. Do not store credentials, sensitive records or access tokens in URLs. Clearing browser data removes the local vault; keep encrypted backups. No passphrase recovery is available. Restoring a backup requires its original passphrase and replaces the local vault only after decryption succeeds.
- `/in/`: public showcase. The owner creates the dedicated `innovations` account through the owner console, then publishes explicitly approved links in that member's Links section. Use a label such as `Travel | MyTrip` to assign a category; ordinary labels are shown under Other. Link order is featured order. Never publish private application URLs or confidential metadata here.
- The existing Apps Script deployment is unchanged. Shared server-side registry, granular visibility and permissions, cross-device synchronisation, and full authentication hardening require a separately reviewed backend update.


## V3 — product presentation and quality

- Public showcase: use a published link label of `Category | Product name | Short description` (the description is optional). The first valid published link is featured. Details appear in a keyboard-accessible dialog. Old labels and category-only labels remain supported.
- Workspace: compact/comfortable density, duplicate an application (opens an unsaved copy for review), reset filters, larger touch targets.
- Quality: `node tests/quality.mjs` checks syntax, local references, document metadata and selected public/private separation invariants. The GitHub Actions workflow runs on pushes, pull requests and manual dispatch. These static checks are not a browser or penetration test.
- Backend limitation: the live Apps Script source is not tracked in this repository. Review the actual deployed `Code.gs` before implementing shared registry permissions, cross-device sync, Google authentication or server-side backups.


## V4 — navigation, installation and quality

- Unified root and member-console sign-in layout; workspace sign-in returns to `/workspace/`.
- Workspace sidebar can be hidden and restored; preference is stored locally.
- Public showcase supports a web app manifest and a scoped service worker. Only the static offline message is cached; no authentication or catalogue responses are cached. Installation depends on browser support.
- Public release history: `/in/updates/`.
- Chromium smoke tests use a synthetic catalogue response, not live credentials. Daily public-route checks verify HTTP availability, not the backend or individual dashboard security.
- Product screenshot galleries and a central cloud registry still require approved screenshots and reviewed backend code respectively.


## V5 — compact management

Owners open the Control Centre by default after verified session restoration. Member search and status filtering are local to the returned authorised member list. Manage public projects opens the dedicated member's Links editor. The showcase header is compact; no private links are automatically published. API requests have a 25-second client timeout; a timed-out write may have completed on the server, so verify before retrying.


## V6 — master programme foundation

The root route is now the public homepage. Existing member login and owner console remain at /admin/; use /workspace/ for the private launcher. No existing member data was migrated. Public information pages are namespaced beneath /in/ to avoid collisions with member slugs. The browser workflow uses Ubuntu 24.04 because Playwright 1.51.1 failed to install Chromium on ubuntu26.04-x64. The public status page links to actual reports rather than presenting invented availability metrics. Backend code and shared registry remain unchanged. This release is one increment of the 200-upgrade programme, not completion of all 200 items.


## V7 — optional encrypted cloud transfer

The replacement Apps Script backend is supplied separately to the owner (not committed to the public repository). Replace the existing Code.gs, run UPGRADE_V7, and deploy a new version at the existing web app URL. Existing authentication properties and sheet ID must be retained. Rotate previously exposed/default account passwords. Sign in again after deployment. Cloud controls use vaultMeta, vaultGet and vaultPut; old backends continue to support local mode. Only encrypted vault envelopes are stored in a new tab in the existing spreadsheet. Restore verifies the original passphrase before replacing local data. Upload requires the last known cloud revision to match; different versions require explicit restore. This is manual cloud backup and transfer, not live multi-user collaboration or SSO. Never use public member-page links for private application credentials.


## V8 — connected experience

Search site pages using the Search site button or Ctrl/Cmd+K on supported public pages. Product sharing links refer to the public catalogue search, never a private vault. Workspace import accepts `Name | https://address | Category`, up to 100 lines, skipping duplicate URLs. Bulk archive and restore affect selected entries including those outside the current filter; selection count is always shown. Undo restores the last successful configuration snapshot during the current unlocked session only. Local launch counts reflect clicks, not confirmed application sessions. Cross-tab writes detect stale local vault data; this is not a fully atomic multi-tab database. Cloud transfer still depends on deploying the separately supplied backend. Sitemap includes approved public information routes, not private entries.

V8.1: The public catalogue editor has separate category, name and description controls, a featured-product action, URL validation and an explicit publication confirmation. A synthetic authenticated browser scenario covers encrypted import, bulk archive, undo and locking. No production credentials are used. The publishing response is guarded against stale member/session changes; this is not a replacement for backend authorisation or database concurrency controls.

V8.2: A reusable public signature brand uses a locally hosted ST monogram, violet/teal wordmark, gold accent and responsive accessible styles. No authentication, workspace or backend logic changed.

V8.4: Public catalogue gallery artwork uses category-based decorative monograms, not application screenshots. Users can switch between gallery and list views. Public theme cycles system/light/dark. The member editor has a compact layout and a hide/show live preview control; mobile defaults to hidden preview. Approved screenshots and real interactive demos remain separate publication tasks. No backend changes.

V8.5: Added expandable mobile navigation, category chips and related public products, and a standalone sample workspace demonstration at `/in/demo/`. The demo uses fictional in-memory entries with simulated launches only. No screenshot or private dashboard content was published. Existing public catalogue remains backend-driven.

V8.6: Workspace Display settings control theme, accent, column preference, text size, descriptions, summary cards, density, list view and sidebar. These non-sensitive preferences are browser-local, not account-synchronised. My custom order swaps visible entries in the encrypted application array and remains compatible with existing vault format. Mobile layouts override column preferences when necessary. Lock clears visible application and category state. Tests use synthetic accounts; no backend changes.

V9: Homepage and catalogue share validation for approved public links. The exact category `Public announcement` is reserved for separate notices, managed through the existing public catalogue editor; removing and publishing withdraws a notice. Saved product keys are browser-local and only current published rows are rendered. Comparison uses publisher-supplied descriptions, category and host only. Workspace bulk category assignment updates the encrypted vault. Public help is searchable. No Apps Script changes or credentials are required for these features beyond the existing functioning catalogue endpoint. This is a coordinated increment, not completion of 250 distinct upgrades.

V9 quality baseline: `tests/visual.spec.mjs` checks 11 routes × 3 viewport widths × 2 requested color schemes (66 scenarios; sign-in and release history retain their intended fixed styling). It captures screenshots, HTTP/title/language/layout/image checks and axe-core accessibility findings in synthetic, signed-out contexts. Reports are uploaded as GitHub Actions artifacts. Accessibility findings are initially report-only, not a WCAG compliance claim. These lab scenarios do not measure live Core Web Vitals or authenticate against production.

V9.1: The previous 66-scenario audit had findings in 15 scenarios (catalogue heading contrast, sign-in help/footer contrast, and workspace inline link distinguishability). Targeted styles correct those causes; the new axe assertion fails if any configured WCAG-tagged violation is reported. This is an automated gate, not full WCAG certification. Homepage retains approved products, navigation and three feature cards but consolidates redundant content and hides the duplicative hero illustration on small screens. Actions moved to Node-24-compatible v6 releases. No backend change or rebranding. Approved product screenshots, production security and real-user performance measurements remain separate tasks.

V9.2: Approved screenshots are configured in `in/media/catalogue.json` and shown in product Details only for exact currently published product URLs. The manifest is empty until approved sanitised images are supplied. All repository media is public; this is not an admin upload service. CI enforces image paths, dimensions, alt text and a 350 KiB file-size limit. Performance lab measures 10 synthetic browser scenarios and enforces initial first-party decoded-size and request-count budgets; LCP and CLS are recorded, not gated. Mocked backend, blocked external fonts, no real-user INP or field Core Web Vitals. Workspace restore/unlock checks reject stale session/state operations; Apps Script deployment remains unchanged and production security/cloud functionality is not certified.

V9.3: Public navigation is pre-rendered in HTML; mobile menu toggles CSS visibility without moving elements after load. Reserved collection geometry targets mobile CLS. On mobile the homepage previews the first published creation, with the full collection available through the catalogue. The owner-only media preparation tool verifies owner session via listMembers, loads the existing manifest and approved published products, validates local image files, provides a local preview and exports a replacement manifest. It does not upload images or commit files; use authorised GitHub publication after review. Cloud Compare encrypted backup reads vaultGet and compares the encrypted envelope fields without changing data. No live Apps Script update or automatic cross-device sync is claimed.

V10 Orbit: Responsive implementation inspired by the approved homepage design concept: navy header, white/cyan signature on dark surfaces, orbital ST favicon and maskable icon, luminous static gradient hero, CSS laptop illustration, real approved product cards and four ecosystem destinations. Device art is decorative and omitted on small screens. Existing catalogue API, account data and encrypted workspace are unchanged. No claims of live cloud sync; no fictitious products published. SVG favicon is shared by the core pages.

V10.1: Fixes the mobile screenshot's wordmark background issue by removing gradient text clipping and using explicit solid high-contrast text. Compact mobile navigation, hero and immediate collection status; empty collections no longer reserve a blank card region. Regression tests check computed wordmark backgrounds and empty states. No changes to authentication, data or favicon artwork.

V10.2: Content-first public homepage with a compact brand introduction, what we do, approved creations, contact and minimal footer. Private workspace remains accessible via footer and member sign-in; no management panels on the homepage. The repository's enabled public issue tracker is the feedback channel (public, not private). Owners may add approved HTTPS contact forms or business-profile links using exact category `Public contact`; these are separated from products and media selections. No phone, email or address has been invented or published. Existing backend and account data unchanged.

V10.3: Compact mobile homepage header, search within the expandable menu, keyboard focus restored to menu after search, primary approved contact links with secondary GitHub feedback when configured, and direct approved product launches from the homepage. No new contact details or backend changes. Narrow screens below 331px retain a two-row header for readability.

V10.4: The existing innovations owner editor now groups creations, announcements and contacts using client-side tabs, preserving the same underlying link array, API and publication process. Section ordering swaps only entries of the displayed kind. Preview is a simplified draft summary, not a pixel-perfect live website. Removal requires confirmation and takes effect on Publish. Added a separate pending-publication guard and owner navigation sequencing. No approved contact information was invented, no new backend deployment, and no live member content was edited.

V10.5: Section-local public entry search, draft duplication, undo of last deletion within the current editing session, and pre-publication validation/counts. Drafts are in-memory, not automatically saved across reloads. Duplicate detection checks exact canonical HTTPS destination, section and case-insensitive name; it is not a cross-account conflict check. Command palette actions that require an editor are hidden from the owner list. No backend, homepage content or public contact details changed.

V10.6: Homepage text is represented by reserved `Homepage text` metadata links for four fixed fields, excluded from product and media listings. Only approved text is published through the existing editor; the master brand and favicon remain fixed. Defaults work without the backend. Manual draft export uses PBKDF2-SHA256 (600,000 iterations), AES-256-GCM, fresh salt and IV and authenticated context. Backup contains only the public link list, owner slug and loaded-published baseline, never credentials or private vault. Restore requires owner session, passphrase, confirmation and review before publication; it warns on baseline mismatch. No automatic autosave, cross-device draft sync or Apps Script changes. Browser tests use synthetic data.

V11 Signature Studio: homepage-specific visual system with inset navy hero, vector emblem orbit, readable solid wordmark, clearer section typography, purpose cards, approved product cards and contact panel. Responsive at 320–1440px, with decorative orbit hidden on mobile. Existing published content and administration preserved. No new public personal contact details or fictional products. Added long-content overflow regression test; deployment and quality reports provide verification.

V11.1: Authentication now checks the original member backend's read-only `?ping=1` contract before sending credentials. An unrelated or unreachable Apps Script service fails closed. This is a compatibility check, not server identity cryptographic attestation; it does not restore a misdeployed backend. Restore the correct existing Apps Script deployment separately, retaining spreadsheet and script properties. Fixed light Sign in button foreground contrast from V11. Tests use synthetic credentials only.

V11.2 Testing Manager routing repair: the launcher now verifies the public `?health=testingManager` service marker before exposing Open register and opens `?app=testing`. A member backend returning `slug required`, another service, an expired Googleusercontent URL or a stale check cannot be treated as a verified register. Saved URLs are retained. The standalone testing source includes a public editor alias `setupTesting` and retains existing campaigns, attendance, tester tokens, review schedules and feedback handling. The private combined backend is generated with `tools/build-testing-combined.mjs` from the owner's current member Code.gs; it keeps one doGet/doPost pair, preserves member JSON routes and old tester links, and makes member helpers private to prevent unauthenticated HTML-service RPC access. Its configuration remains private. Installing the combined backend requires replacing the existing consolidated Code.gs and publishing a new version of the existing Apps Script deployment; a GitHub frontend update alone cannot publish that backend. No accounts, spreadsheets, testing records, keys or reminder settings are reset by this change. Routing and launcher regressions run in the static quality job.


V11.3 Testing Manager adds email rows with campaign-day columns, accessible green/red/neutral status buttons, tester search, pending filtering, mobile day paging, feedback detail dialogs and email columns in CSV exports. Daily testing is the default view; detailed reviews use their existing separate schedules and never mark daily testing as complete. Tester identity is joined by ID so duplicate display names cannot mix feedback. The public `/admin/testing/demo.html` preview uses fictional data only. After editing `tools/testing-tracker-ui.js` or `.css`, run `node tools/sync-testing-ui.mjs` and `node tools/build-testing-demo.mjs`, then tracker and routing tests. Deploying the generated private V11.3 combined Code.gs requires a new version of the existing Apps Script deployment; the public source update alone does not update Apps Script.
