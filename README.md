# ProxiTrack

A responsive CyberSafe Uganda security-operations prototype, reconstructed from the supplied shared conversation. The repository did not contain the original Macaly/Convex source.

## Run

Requires Node.js 22. Install with `npm ci`, then `npm run dev`.

- `npm run build` — TypeScript check and production bundle
- `npm test` — component interaction tests in jsdom

## Included

- Overview with calculated case counts and a clearly labeled illustrative activity chart.
- Case register: creation, search, status filters, assigned-to-me and priority tabs.
- Case details: status updates, investigator notes, evidence reference intake with a local collection timestamp.
- Location sandbox: fictional participants, simulated approval, one-hour consent expiry, revocation, and a clearly labeled illustrative map/result.
- Fraud sandbox: non-identifying transaction references and deterministic simulated verification signals.
- Settings, JSON case export, responsive navigation, keyboard-dismissible dialogs, and browser-local persistence.

## Important boundaries

This is **not a production tracking or investigation system**. No real subscriber is located. No Airtel/CAMARA service, SIM information, external database, or staff authentication is connected. The map is an offline illustration, not geographic map tiles. Seed cases, identities, and signals are fictional. Local storage and client-side consent checks are only for demonstrating workflows and are not security controls.

Do not enter confidential case material or real personal data. Evidence is reference-only; there is no binary file upload or immutable chain-of-custody system. Case export includes notes and evidence references, but not sharing or fraud records. Browser storage can be cleared or modified by its user.

Before production: implement staff authentication and authorization, a secure server/database, carrier-approved subscriber-controlled consent with server-side validation and revocation, authenticated callbacks, retention policies, secure evidence storage, and tamper-evident audit logs. Confirm the provider's actual API version, supported scopes, OAuth flow, and Uganda availability. Never place carrier credentials in browser code or Vite public environment variables.

## Verification

The component tests cover case creation/persistence, search, status and note updates, consent gating/expiry/revocation, and simulated fraud checks. Real-browser visual verification requires a browser installation; the sandbox's network policy blocked the Playwright browser download during development.

## Device recovery worksheet

Open **Device recovery** for a fictional, color-coded training trail. Create a recovery file linked to a case, register one or two reported IMEIs, a loss timestamp, and an ownership/authority reference. Append observations with an IMEI, a stable pseudonymous SIM reference, a UTC observation timestamp, source reference, and evidence classification.

- Green: documented observations matching a registered IMEI after reported loss.
- Amber: a different SIM in successive documented observations on the same registered IMEI.
- Blue: another handset with a SIM directly documented on the registered device after loss.
- Dashed: unverified or conflicting concurrent observations requiring review.
- Gray: pre-loss observations or records without a direct association.

The worksheet checks IMEI length and Luhn checksum; it does not verify authenticity. Dual-IMEI registration supports two slots on one reported handset. Chronology uses observation time, not intake time. Unverified records do not seed associations or SIM-change baselines. Concurrent SIM observations are not counted as sequential changes. Associations are deliberately one-hop and never recursively trace a subscriber network. Connection arrows mean record order, not physical transfer or geographic movement.

Each record stores an observation time, local intake time, source reference, and a demo-operator attribution. Records can be appended but not edited through the interface; this **is not a tamper-evident audit log**. Full IMEIs remain in browser storage for exact matching, while displays and JSON worksheet exports mask them. Free-text fields in exports are not automatically redacted. Use fictional data only. A changed SIM observation is distinct from a carrier SIM-swap/replacement event and proves neither theft nor ownership. There is no carrier integration, SIM subscriber lookup, or live tracking.

## GitHub Pages deployment

The `Deploy ProxiTrack to GitHub Pages` workflow tests, builds, and deploys `dist/` on pushes to the current Arena branch or `main`. Vite uses relative asset URLs so the bundle works under `/ProxiTrack/`.

Repository administrators must first select **Settings → Pages → Build and deployment → Source → GitHub Actions**. If the `github-pages` environment restricts deployment branches, allow `arena/2b0c8234-proxitrack` (or deploy after merging into the allowed default branch). Re-run the workflow after enabling Pages.

Expected project URL, once deployment succeeds: https://kampalanalf-sudo.github.io/ProxiTrack/

Publishing does not provide a backend, authentication, secure storage, or real carrier access. Browser-local records from the development preview do not transfer to the published site's origin. Use fictional data only.

### Stolen handset case intake

Select **Stolen handset tracking** in **New case → Category**. This reveals required fields for one or two distinct valid IMEIs, the loss/theft time in UTC, an ownership/authority reference, and an authorization acknowledgment. Invalid checksums, duplicate IMEIs, and future loss times are rejected before a case is created.

Saving opens the case with its own IMEI/SIM recovery workspace. The same linked worksheet also appears in **Device recovery**. Registration is stored with the case; the initial worksheet is derived using a stable case-based ID, avoiding duplicate worksheets or a separate registration write. Evidence observations persist in the recovery store. Ordinary case categories do not retain hidden recovery-intake values. Case JSON exports mask registered IMEIs (free-text fields still require review); full registered IMEIs remain browser-local for exact matching.

This connection uses the existing evidence-correlation logic, not a live carrier service. Adding a case does not automatically obtain SIM records or initiate phone tracking.
