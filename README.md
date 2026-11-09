# VOWII AI Growth Hub

V2 retains the V1 landing sections and service catalogue and adds the customer hub at `/dashboard`, the blog at `/blog` and the operations portal at `/admin`.

## Local setup

1. Run `npm ci`.
2. Copy `.env.example` to `.env.local` and set the relevant values.
3. Apply the versioned migrations in `supabase/migrations` to the intended Supabase project.
4. Run `npm run dev` for the Vite frontend and local API. Run `npm run lint` and `npm run build` for release checks.

## Supabase

Use [Auth URL Configuration](https://supabase.com/dashboard/project/coicprygnioqyttpbger/auth/url-configuration) to set the Site URL to `https://vowii-ai-growth-hub.vercel.app`. Allow `https://vowii-ai-growth-hub.vercel.app/dashboard`, `https://vowii-ai-growth-hub.vercel.app/auth?mode=recovery` and the corresponding localhost URLs for local development. For team invite confirmations, allow the dashboard URL with the invite query string or save the invitation URL and reopen it after confirming email.

Configure a verified sender under [Custom SMTP](https://supabase.com/dashboard/project/coicprygnioqyttpbger/auth/smtp). Email confirmation and recovery for public users depend on it. Use the sender address, host, port, username and password issued by the SMTP provider.

The provisioned project already has the server key hash. For a new environment, generate a 32-byte random value and store the hex value in the server-only `HUB_SERVER_KEY` environment variable. Store its SHA-256 hex digest as the value of `server_key_hash` in `private.hub_config`. The application uses the Supabase publishable key and a narrowly scoped database RPC. The private asset bucket checks workspace membership against the user's verified session.

## AI and PayFast

Add the following values in [Vercel project environment settings](https://vercel.com/mjackvows-projects/vowii-ai-growth-hub/settings/environment-variables) and redeploy.

| Variable | Source |
| --- | --- |
| `GEMINI_API_KEY` | [Google AI Studio](https://aistudio.google.com/apikey). Use a project with access to text, image generation and Google Search grounding. |
| `GEMINI_TEXT_MODEL`, `GEMINI_IMAGE_MODEL` | Optional model overrides for your Gemini project. Defaults are in `.env.example`. |
| `PAYFAST_MERCHANT_ID`, `PAYFAST_MERCHANT_KEY`, `PAYFAST_PASSPHRASE` | [PayFast merchant dashboard](https://www.payfast.co.za/). Set the matching passphrase in PayFast. |
| `PAYFAST_MODE` | `sandbox` for test credentials or `live` for live credentials. |
| `ADMIN_EMAIL` | The verified email of the account authorised to operate the admin dashboard. |

Use `/api/payfast-itn` on the app's public domain as the payment notification endpoint. Checkout signs parameters on the server. A browser return only shows a pending notice. An authenticated PayFast notification with a matching transaction amount settles payment in Supabase. The same external payment ID cannot credit a wallet twice.

The initial prices are draft commercial settings. Free accounts receive 12 monthly credits. The 40-credit top-up is R99 and Premium is R299 monthly for 120 credits. Existing one-off managed-service prices come from the V1 catalogue. Provider usage and recurring transactions should be verified before opening checkout to customers.

## Admin access

Create and verify the account assigned to `ADMIN_EMAIL` through Growth Hub. Sign in from the `admin` footer button, enrol an authenticator, and unlock the portal with the supplied login ID and security password. The signed admin session lasts 15 minutes. Order updates, ticket notes and manual credit adjustments are recorded in Supabase.

## Feature boundaries

Short Video Studio provides a script, storyboard and shot list. VOW Agent Builder produces an agent configuration and handoff plan. Channel publishing and agent deployment are handled outside the self-service tools. The article dates are the assigned dates for the 2026 editorial archive.

## Release verification

- Sign up with a deliverable email, confirm it, sign in, create two workspaces and verify the wallet is shared.
- Save a Brand Kit, upload a product image and generate social, image and sourced research outputs. Compare the usage records to the displayed costs.
- Rehearse PayFast in sandbox before any live transaction. Verify a top-up, Premium renewal and managed order through ITN, and verify a replay leaves the balance unchanged.
- Confirm a regular customer cannot open admin or another customer's workspace. Use the authorised admin account to enrol MFA, update a paid order and resolve a support ticket. Approve the order from the purchasing workspace.
