# QETAA — Architecture Decision Record

## Decision 001: Web application stack
**Status:** Accepted for the initial implementation.

- Next.js 16.5.3 App Router for the web application and server-rendered routes.
- React 19.3.1 and TypeScript for typed UI.
- CSS custom properties and component-scoped styles initially; avoid unnecessary UI dependencies.
- Supabase PostgreSQL 17 for relational data and Supabase Auth when account flows are introduced.
- Keep the first release as a responsive web application / PWA-ready foundation. A separate native mobile app can be evaluated after the MVP.

## Why
- A single TypeScript stack reduces operational complexity.
- Server rendering supports catalog SEO and product landing pages.
- PostgreSQL supports structured fitment, inventory, seller, order, and sourcing workflows.
- The stack can start on free/local development resources; production hosting and paid add-ons remain subject to cost review.

## Proposed application modules
- storefront: home, category, search, product details.
- accounts: customer profile and seller onboarding.
- catalog: products, categories, brands, part numbers, fitment.
- inventory: platform and seller stock.
- sourcing: request, quote, acceptance.
- commerce: cart, order, fulfillment, refunds.
- admin: moderation, seller approval, catalog and order operations.

## Data ownership and access
- Every seller-owned record must include seller_id.
- Customer-owned records must include customer_id.
- Server-side authorization is required in addition to RLS.
- Authorization decisions must not rely on user-editable user_metadata.
- UPDATE policies require both USING and WITH CHECK.
- Any exposed public-schema table must have RLS enabled and explicit grants/policies.
- Never expose service_role or secret keys to browser code.

## Initial environment variables
- NEXT_PUBLIC_SUPABASE_URL
- NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
- SUPABASE_SERVICE_ROLE_KEY (server only; do not add to client bundles or commit real values)

## Supabase integration
- Typed browser and server clients use `@supabase/ssr` and the generated `Database` type.
- The root `proxy.ts` refreshes cookie-backed sessions with `auth.getClaims()`.
- The public publishable key is used by the clients; no service-role key is exposed to browser code.
- Login/signup screens and provider settings are not enabled yet; they require project URL/key configuration and an Auth provider decision.

## Deployment
No hosting provider has been selected. Do not create a paid deployment resource until pricing and limits have been reviewed and approved.

## Supabase compatibility note
Supabase changelog reviewed on 2026-12-17. The recent signed-URL expiration change must be accounted for if custom Storage signed URLs are introduced. No Storage integration is included in this scaffold.
