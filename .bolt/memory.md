# Project memory

## Product intent & audience

- App: "Come mi vesto?" — PWA targeting iOS Safari "Add to Home Screen"; name suggests outfit/clothing recommendation based on weather (unconfirmed beyond naming).
- Primary audience: Italian-speaking users (app name and all user communication in Italian).

## Brand personality & voice

- No explicit brand voice inferred yet beyond Italian locale.

## Visual design & UX direction

- Official logo: square high-resolution PNG, reused as-is for favicon, PWA icon, and Apple Touch Icon.
- Logo must not be deformed or cropped; avoid "maskable" icon mode to preserve full artwork.
- Existing app graphics and functions must remain unchanged when updating icons.

## Decisions, constraints & rationale

- Single original PNG reused across all icon contexts instead of generating multiple resized variants.
- `manifest.json` and HTML `<link>` tags updated to point to the original PNG.
- "maskable" purpose intentionally omitted to prevent iOS/Safari cropping.
- After icon changes, users who previously installed the PWA must remove and re-add to Home Screen to see the updated icon.
- Build verified successful post-configuration.

## Open questions & assumptions

- Core app features, screens, and recommendation logic not yet documented.
- Whether additional icon sizes/formats are needed for Android or desktop PWA is unspecified.
- Exact file path/name of the uploaded logo PNG not captured here; verify in `public/` or project root.