# Project memory

## Product intent & audience

- App: "Come mi vesto?" — PWA targeting iOS Safari "Add to Home Screen"; outfit/clothing recommendation app based on weather.
- Primary audience: Italian-speaking users; all UI text in Italian.
- Intended for personal single-user use; no multi-user registration system needed.

## Brand personality & voice

- Italian locale throughout; otherwise no explicit brand voice inferred.

## Visual design & UX direction

- Official logo: square high-resolution PNG reused as-is for favicon, PWA icon, Apple Touch Icon; not deformed/cropped; no "maskable" mode.
- Do not modify graphics, logo, colors, or existing functions.
- App now opens directly to Home; login/access button appears only when a Supabase session is required or has expired.
- Core sections include: Home, guardaroba (wardrobe), photographs, preferiti (favorites).

## Decisions, constraints & rationale

- Backend: Supabase (Auth + Postgres DB + Storage).
- Data privacy model: DB rows tied to `user_id`; RLS policies require authenticated session; photos in private bucket with per-user path prefixes.
- Startup flow changed: removed "Crea account / Accedi" screen from launch; app enters Home directly.
- Supabase Auth retained at data layer — wardrobe, photos, favorites still require active session to load.
- No tables, policies, accounts, data, or photos deleted or modified; DB protections not disabled; data not made public.
- No credentials hardcoded; login remains available via button when session is absent/expired.
- On logout/session expiry, wardrobe items and photo URLs are cleared from screen (no stale data shown).
- Production build and type checks verified passing after changes.
- Single original PNG reused across all icon contexts; "maskable" purpose omitted to prevent iOS cropping.
- Users who previously installed PWA must remove and re-add to Home Screen to see updated icons.

## Open questions & assumptions

- Exact Supabase project URL/keys configuration and env file structure not captured here.
- Specific weather API or recommendation logic for outfit suggestions not yet documented.
- Whether additional icon sizes/formats needed for Android/desktop PWA remains unspecified.
- Exact file path/name of logo PNG not captured; verify in `public/` or project root.
- Whether auto-login (e.g. persistent Supabase session or silent refresh) is configured for seamless single-user experience is unconfirmed.