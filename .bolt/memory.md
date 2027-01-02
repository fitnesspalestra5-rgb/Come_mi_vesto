# Project memory

## Product intent & audience

- App: "Come mi vesto?" — PWA targeting iOS Safari "Add to Home Screen"; outfit/clothing recommendations based on weather.
- Italian-speaking users; all UI text in Italian.
- Sections: Home, guardaroba, fotografie, preferiti, Impostazioni.
- Single real user account (`salsanico71@gmail.com`, uid `113f803e-79b4-4e76-a332-575aa50cad2c`) owning 25 garments in the `Indumenti` table with original photos in Storage.

## Brand personality & voice

- Italian locale throughout; no explicit brand voice otherwise.

## Visual design & UX direction

- Official logo: square high-res PNG used as favicon, PWA icon, Apple Touch Icon; no deformation/cropping; no "maskable" mode.
- Do not modify graphics, logo, colors, or existing functions.
- Login is now a normal email+password screen styled with app background; not shown when a saved session exists.

## Decisions, constraints & rationale

- Backend: Supabase (Auth + Postgres + Storage). Do not create users, change provider, or alter database.
- **Authentication simplified (user-approved, applied)**: magic-link flow, "Recupera l'accesso" screen, anonymous auto-login, and multi-attempt session recovery all removed. Single auth path: email + password sign-in against the existing account (password hash already present — magic link was never required).
- Session persistence (`persistSession` + `autoRefreshToken`) kept active: session survives app close/reopen.
- Verified: uid matches `user_id` of all 25 garment records; photos intact with correct bucket paths; RLS policies untouched; TypeScript build passes; Home/Guardaroba queries unchanged and return all 25 garments.
- Hard constraints: never delete users/records/photos/tables/buckets, change `user_id` or RLS, reset DB, or touch API keys. Corrections only after explicit user confirmation.
- Do not publish automatically; user publishes and verifies.
- Do not suggest magic-link or alternative recovery flows again; email+password is the agreed final path. If user forgets password, handle reset without creating accounts.

## Open questions & assumptions

- User has not yet confirmed login works end-to-end on iPhone after publishing; button tap and photo display need user testing.
- Session persistence across PWA reinstall unconfirmed.
- Weather API / outfit recommendation logic not documented.
- Exact path/name of logo PNG not captured; verify in `public/` or project root.