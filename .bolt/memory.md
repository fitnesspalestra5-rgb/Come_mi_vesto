# Project memory

## Product intent & audience

- App: "Come mi vesto?" — PWA targeting iOS Safari "Add to Home Screen"; outfit/clothing recommendation app based on weather.
- Italian-speaking users; all UI text in Italian.
- Sections: Home, guardaroba, photographs, preferiti.
- User owns 25 existing garments in the `Indumenti` table plus original photos; goal is that these display correctly on iPhone.

## Brand personality & voice

- Italian locale throughout; otherwise no explicit brand voice inferred.

## Visual design & UX direction

- Official logo: square high-resolution PNG reused as favicon, PWA icon, Apple Touch Icon; no deformation/cropping; no "maskable" mode.
- Do not modify graphics, logo, colors, or existing functions.
- No login/access button in the normal flow; session handling must be silent, never blocking; error messages must be understandable.

## Decisions, constraints & rationale

- Backend: Supabase (Auth + Postgres + Storage). Auth model has evolved: the user's real account is a **magic-link email login** (single user, non-anonymous). Do not create users or modify auth setup.
- **Diagnosis (confirmed via server logs, no data touched)**: the magic link works and creates a valid session for the correct UID, which matches `user_id` on all 25 `Indumenti` records. RLS SELECT policy (`select_own_garments`, `auth.uid() = user_id`) and Home/Guardaroba queries are correct. Only one Supabase project/user exists — app points to the right one.
- **Root cause of "0 capi" on iPhone**: magic link was opened in Chrome on iOS (`CriOS`), whose storage is separate from Safari/standalone PWA storage. The session lives in Chrome's storage; opening the app from Home Screen (Safari/standalone) finds no session, so the read aborts *before* querying the DB. Not a DB/RLS/user_id/photo problem.
- Verification step given to user: open the magic link explicitly in Safari ("Apri in Safari"), then open the app from Home Screen; garments appearing confirms diagnosis.
- Planned durable fix (pending user confirmation, not yet applied): make the app's session independent of which browser opened the link.
- **Hard constraints (reaffirmed by user)**: no modifications during diagnosis — do not change `user_id`, transfer records, create users, disable/alter RLS, delete data, or change keys/config. Corrections only after explicit user confirmation of the diagnosis.
- No credentials hardcoded; do not store tokens, recovery codes, or keys in memory or code.
- Never delete/alter existing garments, photos, DB structure, API keys, or secrets; don't touch Outfit, Colori, Meteo sections.
- Users with the PWA installed may need to remove and re-add to Home Screen for icon updates.
- Do not publish the app automatically; user publishes/verifies on the published app.
- Previous email-recovery attempts (multiple, including from iPhone) failed — stop suggesting them; rely on diagnosis-based fixes.

## Open questions & assumptions

- Awaiting user confirmation of the browser-storage diagnosis before applying the durable session fix.
- Whether magic-link flow should redirect/deep-link into the standalone PWA on iOS (current assumption: not reliably possible; hence the planned session-sharing fix).
- Persistence behavior of sessions across installs/refreshes unconfirmed.
- Weather API / outfit recommendation logic not documented.
- Exact file path/name of logo PNG not captured; verify in `public/` or project root.