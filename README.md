# VOWII AI Growth Hub

V2 retains the V1 landing sections and service catalogue and adds the customer hub at `/dashboard`, the blog at `/blog` and the operations portal at `/admin`.

## Local setup

1. Run `npm ci`.
2. Copy `.env.example` to `.env.local` and set the relevant values.
3. Apply the versioned migrations in `supabase/migrations` to the intended Supabase project.
4. Run `npm run dev` for the Vite frontend and local API. Run `npm run lint` and `npm run build` for release checks.

## Supabase

In [Auth URL Configuration](https://supabase.com/dashboard/project/coicprygnioqyttpbger/auth/url-configuration), set the Site URL to `https://vowii-ai-growth-hub.vercel.app`. Add the following production Redirect URLs, one per line.

- `https://vowii-ai-growth-hub.vercel.app/dashboard`
- `https://vowii-ai-growth-hub.vercel.app/dashboard?invite=*`
- `https://vowii-ai-growth-hub.vercel.app/auth?mode=recovery`

In [Auth → Emails](https://supabase.com/dashboard/project/coicprygnioqyttpbger/auth/templates), open SMTP Settings and enable custom SMTP. Enter the verified sender email and name, host, port, username, and SMTP password from your email provider. Keep email confirmation enabled. Open signup and recovery links in the browser where the request began. The [Supabase SMTP guide](https://supabase.com/docs/guides/auth/auth-smtp) explains why the built-in mailer is limited to project team members.

The provisioned project already has the server key hash. For a new environment, generate a 32-byte random value and store the hex value in the server-only `HUB_SERVER_KEY` environment variable. Store its SHA-256 hex digest as the value of `server_key_hash` in `private.hub_config`. The application uses the Supabase publishable key and a narrowly scoped database RPC. The private asset bucket checks workspace membership against the user's verified session.

## Google sign-in

Create a Web application OAuth client in the [Google Auth Platform](https://console.cloud.google.com/auth/clients). Set the authorized JavaScript origin to `https://vowii-ai-growth-hub.vercel.app` and the authorized redirect URI to `https://coicprygnioqyttpbger.supabase.co/auth/v1/callback`.

Enable Google under Authentication → Sign In / Providers in the V2 Supabase project and enter the client ID and client secret there. Growth Hub uses Supabase’s PKCE flow and returns users to `/dashboard`. When Google Auth Platform is in Testing, add the intended accounts as test users.

## AI and PayFast

Add the following values in [Vercel project environment settings](https://vercel.com/mjackvows-projects/vowii-ai-growth-hub/settings/environment-variables) and redeploy.

| Variable | Source |
| --- | --- |
| `UNOROUTER_API_KEY` | Your UnoRouter API key. Save as a server-side Production Secret. |
| `UNOROUTER_TEXT_MODEL`, `UNOROUTER_RESEARCH_MODEL`, `UNOROUTER_IMAGE_MODEL` | Optional model overrides. Defaults are in `.env.example`. IDs must end in `:free`. |
| `PAYFAST_MERCHANT_ID`, `PAYFAST_MERCHANT_KEY`, `PAYFAST_PASSPHRASE` | [PayFast merchant dashboard](https://www.payfast.co.za/). Set the matching passphrase in PayFast. |
| `PAYFAST_SANDBOX_MERCHANT_ID`, `PAYFAST_SANDBOX_MERCHANT_KEY`, `PAYFAST_SANDBOX_PASSPHRASE` | [PayFast Sandbox credentials](https://support.payfast.help/portal/en/kb/articles/how-do-i-make-test-payments-in-sandbox-mode-20-9-2022). |
| `PAYFAST_MODE` | Select `sandbox` or `live`, then redeploy to use that environment's credentials. |
| `ADMIN_EMAIL` | The verified email of the account authorised to operate the admin dashboard. |

The Vercel server reads the UnoRouter and PayFast credentials. Add each as a separate Production Secret in Vercel. Supabase Auth manages its SMTP settings separately. UnoRouter can require model provider consent in your account and applies free-tier limits. The default text route tries Gemini 3.6 Flash and can fall back to Gemini 3.5 Flash-Lite, both on UnoRouter's free tier. The app releases reserved credits when the provider declines, limits, or fails a generation.

Use `/api/payfast-itn` on the app's public domain as the payment notification endpoint. Checkout signs parameters on the server. A browser return only shows a pending notice. An authenticated PayFast notification with a matching transaction amount settles payment in Supabase. The same external payment ID cannot credit a wallet twice in the same mode. Sandbox receipts are labelled and can only be confirmed by sandbox notifications. Use a separate test account so its test credits stay with that account when switching back to live. In Sandbox mode, workspace owners can also simulate a top-up in Credits & Billing. It adds test credits and records a simulated receipt in one transaction. The hosted checkout remains available for PayFast integration tests. Keep the PayFast mode in Vercel and the payfast_mode entry in private.hub_config aligned when switching environments. The database setting blocks sandbox credits from older deployments after the switch back to live.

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
