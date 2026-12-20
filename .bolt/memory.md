# Project memory

## Product intent & audience

- App: "Come mi vesto?" — PWA targeting iOS Safari "Add to Home Screen"; outfit/clothing recommendation app based on weather.
- Primary audience: Italian-speaking users; all UI text in Italian.
- Single-user personal use; no registration, account UI, email/password — ever.
- Launch flow requirement (firm): opening the app must mount the Home directly; auth happens silently in background, never blocking or shown as a screen.
- Core sections: Home, guardaroba (wardrobe), photographs, preferiti (favorites).

## Brand personality & voice

- Italian locale throughout; otherwise no explicit brand voice inferred.

## Visual design & UX direction

- Official logo: square high-resolution PNG reused as-is for favicon, PWA icon, Apple Touch Icon; not deformed/cropped; no "maskable" mode.
- Do not modify graphics, logo, colors, or existing functions.
- No login/access button in the normal flow; error messages must be understandable and never demand manual login when the session can be restored.

## Decisions, constraints & rationale

- Backend: Supabase (Auth + Postgres DB + Storage); access via **anonymous sign-ins** in background. Dashboard setting "Allow Anonymous Sign-ins" must be enabled (not possible via tools; user must do it). Local fix in `supabase/config.toml` already applied.
- Save-flow fix: `src/lib/auth.tsx` exposes a session-ensure function (verify session with Supabase → explicit renewal → new anonymous sign-in only as last resort); `src/components/GarmentForm.tsx` awaits it before saving. Existing anonymous user always recovered before creating a new one.
- Error message on truly unavailable session (e.g. offline) invites retry instead of requesting login.
- **Aggiungi capo simplified to a manual archive, no Gemini/AI in the form**: fields = fotografia (now optional), nome (optional; auto-generated from category+color if empty), colori (manual color picker, no auto-detection from photo), categoria, stagione, materiale, sezione Avatar, NOTE (optional, empty allowed). Required only: categoria, stagione, materiale, sezione avatar.
- **Crea Outfit AI grounding (verified)**: page passes the real garment list read from the user's DB to the server function; Gemini is instructed to use only listed garments; app-side validation discards any AI-returned reference to non-existent garments before mounting the outfit.
- RLS policies verified correct and left unchanged: rows tied to `user_id`, photos in private bucket with per-user path prefixes; nothing public.
- Hard constraints: never delete/alter existing garments, photos, DB structure, API keys or Gemini secrets; don't touch Outfit, Colori, Meteo or other sections.
- No credentials hardcoded; on session loss wardrobe items and photo URLs are cleared from screen.
- Known limitation: a new anonymous session on a device without the previous session cannot recover old wardrobe/photos/favorites (tied to original anonymous `user_id`).
- Users with the PWA installed must remove and re-add to Home Screen to see updated icons.
- Do not publish the app automatically; user publishes/verifies on the published app.

## Open questions & assumptions

- End-to-end save test (garment + optional photo, NOTE empty) not executable in work environment; type checks, build, diagnostics and DB schema verification passed. User must tap "Salva" in preview/published app.
- Confirmation still pending that anonymous sign-ins are enabled on the linked Supabase project's dashboard.
- Persistence behavior of anonymous sessions across installs/refreshes unconfirmed.
- Weather API / outfit recommendation logic not documented.
- Whether additional icon sizes/formats are needed for Android/desktop PWA remains unspecified.
- Exact file path/name of logo PNG not captured; verify in `public/` or project root.