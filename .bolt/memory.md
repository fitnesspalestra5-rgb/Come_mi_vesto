# Project memory

## Product intent & audience

- App: "Come mi vesto?" — PWA targeting iOS Safari "Add to Home Screen"; outfit/clothing recommendation app based on weather.
- Primary audience: Italian-speaking users; all UI text in Italian.
- Intended for personal single-user use; no multi-user registration system needed.
- UX goal: pressing ENTRA goes directly to Home — no email, password, or registration.

## Brand personality & voice

- Italian locale throughout; otherwise no explicit brand voice inferred.

## Visual design & UX direction

- Official logo: square high-resolution PNG reused as-is for favicon, PWA icon, Apple Touch Icon; not deformed/cropped; no "maskable" mode.
- Do not modify graphics, logo, colors, or existing functions.
- App opens directly to Home; login/access button appears only when a Supabase session is required or has expired.
- Core sections: Home, guardaroba (wardrobe), photographs, preferiti (favorites).

## Decisions, constraints & rationale

- Backend: Supabase (Auth + Postgres DB + Storage).
- Access model: Supabase **anonymous sign-ins** power the credential-free ENTRA button.
- Root cause of "L'accesso automatico non è abilitato su Supabase": remote project had "Allow Anonymous Sign-ins" disabled; ENTRA button code itself was already correct.
- Fix applied: `enable_anonymous_sign_ins = true` added to `supabase/config.toml` (local); for the published app the same setting must be enabled in the linked project's Authentication dashboard — not possible via available tools.
- RLS protections and privacy model unchanged: rows tied to `user_id`, photos in private bucket with per-user path prefixes; nothing made public; no data/table/policy deletion or modification.
- No credentials hardcoded; on logout/session expiry wardrobe items and photo URLs are cleared from screen.
- Known limitation: a new anonymous session on a device without the previous session cannot automatically recover the old wardrobe/photos/favorites without identity proof — data tied to the original anonymous `user_id`.
- Single original PNG reused across all icon contexts; "maskable" purpose omitted to prevent iOS cropping.
- Users who previously installed PWA must remove and re-add to Home Screen to see updated icons.
- Production build and type checks verified passing after changes.

## Open questions & assumptions

- Anonymous sign-in dashboard setting for the published/linked project not yet confirmed enabled by the user — must verify in the Supabase Authentication section.
- Persistence behavior of anonymous sessions across installs (silent refresh / returning users) is unconfirmed.
- Exact Supabase project URL/keys configuration and env file structure not captured here.
- Specific weather API or recommendation logic for outfit suggestions not yet documented.
- Whether additional icon sizes/formats needed for Android/desktop PWA remains unspecified.
- Exact file path/name of logo PNG not captured; verify in `public/` or project root.