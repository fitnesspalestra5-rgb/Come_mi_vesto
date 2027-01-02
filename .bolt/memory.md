# Project memory

## Product intent & audience

- App: "Come mi vesto?" — PWA targeting iOS Safari "Add to Home Screen"; outfit/clothing recommendation based on weather.
- Italian-speaking users; all UI text in Italian.
- Sections: Home, guardaroba, fotografie, preferiti, Impostazioni (con "Recupera l'accesso").
- User owns 25 garments in the `Indumenti` table plus original photos; goal is correct display on iPhone.

## Brand personality & voice

- Italian locale throughout; no explicit brand voice otherwise.

## Visual design & UX direction

- Official logo: square high-res PNG reused as favicon, PWA icon, Apple Touch Icon; no deformation/cropping; no "maskable" mode.
- Do not modify graphics, logo, colors, or existing functions.
- No login button in the normal flow; session handling silent and non-blocking; errors must be understandable.

## Decisions, constraints & rationale

- Backend: Supabase (Auth + Postgres + Storage). Single real account via magic-link email login. Do not create users or modify auth setup.
- Root cause (empirically confirmed): magic link is single-use; its session lands only in the first browser that opens it (Chrome/CriOS on iOS). Safari/standalone PWA then finds no session → "0 capi".
- **Fix approved by user and applied** (recovery flow only, two files):
  - Magic link now redirects back to the app page regardless of the browser used; creation of new accounts via the link is disabled — only the existing account can sign in.
  - Expired/already-used tokens no longer fail silently: app shows an explicit message ("link già usato o scaduto… richiedine uno nuovo").
  - In-app guidance after sending the link: long-press the email link and choose "Apri in Safari" so the session is saved in Safari/standalone storage.
  - Session persistence (`persistSession` + `autoRefreshToken`) kept active, untouched.
- User instructed to open new links directly in Safari; never in Chrome/Gmail (would consume the token).
- Hard constraints (reconfirmed): do not change `user_id`, transfer records, create users, alter RLS, touch Outfit/Colori/Meteo sections, delete garments/photos/DB structure, or change keys/config. Corrections only after explicit user confirmation.
- Do not publish automatically; user publishes and verifies on the published app. Users may need to remove/re-add PWA to Home Screen for icon updates.
- Previous email-recovery attempts failed; the new recovery flow is the agreed path. Stop suggesting alternatives.
- Build/compile check passed after the fix; no other functionality touched.

## Open questions & assumptions

- Whether magic link can deep-link into the standalone PWA on iOS: assumed not reliably possible (hence redirect-to-app + Safari guidance).
- Long-term session persistence across PWA reinstalls unconfirmed.
- Weather API / outfit recommendation logic not documented.
- Exact path/name of logo PNG not captured; verify in `public/` or project root.
- User has not yet confirmed the fix works end-to-end after publishing.