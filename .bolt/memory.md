# Project memory

## Product intent & audience

- App: "Come mi vesto?" — PWA targeting iOS Safari "Add to Home Screen"; outfit/clothing recommendation based on weather.
- Italian-speaking users; all UI text in Italian.
- Sections: Home, guardaroba, fotografie, preferiti.
- User owns 25 garments in the `Indumenti` table plus original photos; goal is correct display on iPhone.

## Brand personality & voice

- Italian locale throughout; no explicit brand voice otherwise.

## Visual design & UX direction

- Official logo: square high-res PNG reused as favicon, PWA icon, Apple Touch Icon; no deformation/cropping; no "maskable" mode.
- Do not modify graphics, logo, colors, or existing functions.
- No login button in the normal flow; session handling must be silent and non-blocking; errors must be understandable.

## Decisions, constraints & rationale

- Backend: Supabase (Auth + Postgres + Storage). Single real account via magic-link email login (non-anonymous). Do not create users or modify auth setup.
- **Diagnosis finalized and empirically confirmed**: magic link is single-use; its session lives only in the storage of the first browser that opened it (Chrome/CriOS on iOS). Safari/standalone PWA finds no session, so Home/Guardaroba abort before querying the DB → "0 capi". Opening the same consumed link in Safari cannot work (token already used, fails silently).
- Verified correct: `auth.uid()` matches `user_id` on all 25 records; RLS `select_own_garments` intact; read queries correct; only one Supabase project (`gcjlcsrgwsgcgqprsalj`), matching the published app build; `persistSession` + `autoRefreshToken` active.
- **Proposed durable fix (pending user confirmation)**: app-side change so the session lands in Safari/standalone storage via a fresh single-use magic link opened directly in Safari. No DB changes needed.
- **User directive**: no more manual retests requested; user wants concrete diagnostic results before approving fixes.
- Hard constraints: do not change `user_id`, transfer records, create users, alter RLS, delete data, or change keys/config; corrections only after explicit user confirmation. Never hardcode or store credentials/tokens/keys in memory or code.
- Don't touch Outfit, Colori, Meteo sections; don't delete garments, photos, or DB structure.
- Users with the PWA installed may need to remove/re-add to Home Screen for icon updates.
- Do not publish automatically; user publishes/verifies on the published app.
- Previous email-recovery attempts failed — stop suggesting them.

## Open questions & assumptions

- Awaiting user confirmation to apply the app-side session fix.
- Whether magic-link can deep-link into the standalone PWA on iOS: assumed not reliably possible (hence the app-side fix).
- Session persistence across installs/refreshes unconfirmed.
- Weather API / outfit recommendation logic not documented.
- Exact path/name of logo PNG not captured; verify in `public/` or project root.