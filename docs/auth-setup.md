# QETAA Authentication Setup

## Implemented
- Email/password sign-up and sign-in at `/auth`.
- Email confirmation callback at `/auth/callback`.
- Cookie-backed SSR sessions through the Supabase proxy.
- Protected account page at `/account`.
- Server-side sign-out action.

## Required Supabase settings
1. Open Authentication → URL Configuration.
2. Set the Site URL to the deployed QETAA origin.
3. Add these Redirect URLs:
   - `http://localhost:3000/auth/callback`
   - `https://YOUR_DEPLOYED_DOMAIN/auth/callback`
4. Confirm Email provider is enabled in Authentication → Providers → Email.
5. Configure SMTP before production use so confirmation and recovery emails are delivered reliably.

## Required deployment environment variables
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`

Use the project's publishable key, never a service-role or secret key in browser-visible variables. No real credentials are stored in this repository.

## Current limits
The first account screen is a protected starter page. Seller onboarding, admin roles, password reset, OAuth, and role-specific dashboards are not yet enabled. Do not treat a user's editable metadata as an authorization source; seller approval and admin permissions must be stored and enforced server-side.
