# Project memory

## Product intent & audience

- App: "Come mi vesto?" — PWA targeting iOS Safari "Add to Home Screen"; outfit/clothing recommendation app based on weather.
- Primary audience: Italian-speaking users; all UI text in Italian.
- Single-user personal use; no registration, account UI, email/password — ever.
- Launch flow requirement (firm): opening the app must mount the Home directly; any technical auth happens silently in background, never blocking or shown as a screen.

## Brand personality & voice

- Italian locale throughout; otherwise no explicit brand voice inferred.

## Visual design & UX direction

- Official logo: square high-resolution PNG reused as-is for favicon, PWA icon, Apple Touch Icon; not deformed/cropped; no "maskable" mode.
- Do not modify graphics, logo, colors, or existing functions.
- Core sections: Home, guardaroba (wardrobe), photographs, preferiti (favorites).
- No login/access button should appear in the normal flow; previously the ENTRA button appeared on missing/expired session — this is now removed from the startup path.

## Decisions, constraints & rationale

- Backend: Supabase (Auth + Postgres DB + Storage).
- Access model: Supabase **anonymous sign-ins** in background. Login splash removed entirely: AppShell (Home) mounts immediately; the Supabase provider restores the existing session or silently signs in anonymously in parallel.
- Remote project had "Allow Anonymous Sign-ins" disabled; local fix was `enable_anonymous_sign_ins = true` in `supabase/config.toml`. For the published app the user must enable **Authentication → General → Allow Anonymous Sign-ins** in the Supabase dashboard (not possible via available tools).
- Without that dashboard setting, Home opens but wardrobe/photos cannot load.
- RLS and privacy unchanged: rows tied to `user_id`, photos in private bucket with per-user path prefixes; nothing public; no data/policy deletion.
- No credentials hardcoded; on session loss wardrobe items and photo URLs are cleared from screen.
- Known limitation: a new anonymous session on a device without the previous session cannot recover old wardrobe/photos/favorites (tied to original anonymous `user_id`).
- Single original PNG reused across all icon contexts; "maskable" purpose omitted to prevent iOS cropping.
- Users with the PWA already installed must remove and re-add to Home Screen to see updated icons.
- Verified: local build, type checks, diagnostics green. Published/startup flow NOT verified — user explicitly requires verification on the published app, not just preview; do not declare resolved without that.

## Open questions & assumptions

- Confirmation still pending that the user enabled anonymous sign-ins on the linked Supabase project's dashboard.
- Persistence behavior of anonymous sessions across installs/refreshes unconfirmed.
- Exact Supabase project URL/keys/env structure not captured here.
- Weather API / outfit recommendation logic not documented.
- Whether additional icon sizes/formats needed for Android/desktop PWA remains unspecified.
- Exact file path/name of logo PNG not captured; verify in `public/` or project root.