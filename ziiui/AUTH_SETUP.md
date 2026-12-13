# Supabase sign-in setup

Account access is optional. The component catalog, previews, and existing editing flows remain public and do not require a Supabase account.

## Local configuration

1. Create a Supabase project and copy its project URL and public anon/publishable key.
2. Copy `.env.example` to `.env.local` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
3. Restart Vite after changing environment variables.
4. In Supabase Auth, enable Email and configure the confirmation email template to include `{{ .Token }}` so users receive a 6-digit code (rather than only a magic link).
5. Enable Google in Supabase Auth, add the Google OAuth client ID and secret in the Supabase provider settings, and add the Supabase callback URL shown there to the Google OAuth client.
6. Add each local and deployed app URL to Supabase Auth's allowed redirect URLs. For static GitHub Pages deployments, include the full `https://<owner>.github.io/<repo>/...` origin/path used by the app.

The account UI stores only Supabase's client session. It does not upload local AI sessions, component edits, or user content. The anon key is intended to be public; never use a Supabase service-role key in a `VITE_*` variable or browser code. If user-owned data is added later, protect every table with Row Level Security policies.

Supabase's built-in email sender has strict rate limits and is intended for evaluation. Before production, configure a trusted custom SMTP sender, appropriate authentication email templates, and rate limits in the Supabase project. Test Google sign-in and email-code verification on the deployed domain after adding its redirect URLs.

The repository cannot enable live login until the project URL/key and Google OAuth provider configuration are supplied by the project owner. Do not commit `.env.local`.
