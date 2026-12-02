# Bag Shop — Vue 3 + Vuetify 3 + Supabase

## Setup
1. `npm install`
2. Create a Supabase project. In the SQL editor, run `supabase/migrations/001_schema.sql`.
3. Create your admin user (Authentication > Users > Add user), then run the `update public.profiles set role='admin' ...` statement at the bottom of the SQL file.
4. `cp .env.example .env` and fill in the project URL + anon key (Project Settings > API).
5. Email notifications (Resend):
   ```
   supabase login && supabase link --project-ref YOUR_REF
   supabase secrets set RESEND_API_KEY=re_xxx OWNER_EMAIL=owner@yourshop.com FROM_EMAIL="Bag Shop <orders@yourdomain.com>"
   supabase functions deploy send-inquiry-email --no-verify-jwt
   ```
   (Until your domain is verified in Resend, use `onboarding@resend.dev` as FROM_EMAIL.)
6. `npm run dev` — storefront at `/`, dashboard at `/admin`.

## Security notes
- The router guard is a convenience; real protection is RLS (`is_admin()`), so non-admins can't read inquiries or write products even via the API.
- Turn off public sign-ups until Phase 2, otherwise anyone can create a `customer` account.
- Single deploys need an SPA fallback so `/admin` resolves to `index.html` (Netlify `_redirects`: `/* /index.html 200`; Vercel: rewrites).
