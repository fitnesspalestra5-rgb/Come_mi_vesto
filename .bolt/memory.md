# Project memory

## Product intent & audience

- App: "Come mi vesto?" — PWA targeting iOS Safari "Add to Home Screen"; outfit/clothing recommendations based on weather.
- Italian-speaking users; all UI text in Italian.
- Sections: Home, guardaroba, fotografie, preferiti, Impostazioni.
- Single real user account (email on file, fixed uid) owning 25 garments in the `Indumenti` table with original photos in Storage.

## Brand personality & voice

- Italian locale throughout; no explicit brand voice otherwise.

## Visual design & UX direction

- Official logo: square high-res PNG used as favicon, PWA icon, Apple Touch Icon; no deformation/cropping; no "maskable" mode.
- Do not modify graphics, logo, colors, or existing functions.
- Login is a normal email+password screen styled with app background; not shown when a saved session exists.

## Decisions, constraints & rationale

- Backend: Supabase (Auth + Postgres + Storage). Do not create users, change provider, or alter database.
- **Authentication simplified (user-approved)**: single path is email+password sign-in against the existing account; magic link, anonymous auto-login, multi-attempt session recovery all removed. If user forgets password, handle reset without creating accounts. Do not suggest magic-link or alternative recovery flows again.
- Session persistence (`persistSession` + `autoRefreshToken`) active; session survives app close/reopen.
- Verified previously: uid matches `user_id` of all 25 garment records; photos intact; RLS untouched; build passes; Home/Guardaroba return all 25 garments.
- **Outfit selection logic updated (user-approved)**: occasion-specific criteria in the outfit generation prompt/instructions only — Lavoro = professional/practical/curated, no ceremony or overly elegant items; Cerimonia = most elegant/formal; Tempo libero = casual/comfortable; Vacanze = light, travel/season-appropriate; Serata = curated/elegant; Sport = sports items only (if none available, state it clearly rather than force substitutes). Also: use only garments actually in the guardaroba, never invent items; avoid repeating the same outfit across different occasions when suitable alternatives exist.
- Hard constraints: never delete users/records/photos/tables/buckets, change `user_id` or RLS, reset DB, or touch API keys. Corrections only after explicit user confirmation.
- Do not publish automatically; user publishes and verifies.

## Open questions & assumptions

- User has not yet confirmed login works end-to-end on iPhone after publishing; button tap and photo display need user testing.
- New occasion-based outfit criteria not yet verified by user with real generations.
- Session persistence across PWA reinstall unconfirmed.
- Weather API / underlying outfit recommendation mechanism not documented.
- Exact path/name of logo PNG not captured; verify in `public/` or project root.