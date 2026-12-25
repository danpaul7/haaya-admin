# AI Admin (read-only analytics)

Haaya Nutrition has a dedicated console role, `ai_admin`, for aggregate AI and subscription analytics. It is separate from full `admin` accounts.

## What AI Admin can see

- Aggregate user counts: total, active today, free vs paid, recent signup counts and daily signup series
- Subscription analytics (revenue, MRR, plan mix, status counts)
- Aggregate AI usage, errors, and estimated costs
- Grouped AI failure counts and service health

## What AI Admin cannot see or do

Individual user records, emails, health/nutrition/meal data, prompts, payloads, sensitive traces, personal-data exports, secrets, billing mutations, plan edits, role management, maintenance writes, chat reports, and account deletion are denied by the API. Hiding buttons in the UI is not the control.

## Create the account securely

Do this only after you are ready to hand credentials to the operator. This repository does not create a production AI Admin account.

1. Deploy the API and admin web with this change.
2. Sign in as the root admin and open **Admins → Add admin → AI Admin (read-only analytics)**. Enter the operator name and email. Do not set a password in advance.
3. After creation, the dashboard shows the generated password once in a popup. Copy it and send it out of band. The password cannot be viewed or changed later.
4. Sign in at the admin web login page with that email and password.

The bootstrap `ADMIN_EMAIL` account remains the only root admin and is the only account that can create or remove AI Admins.

## Session and cookies

- Access tokens stay short-lived (`JWT_ACCESS_EXPIRES_IN`, default 15 minutes).
- The admin web stores the session in NextAuth **HttpOnly** cookies (`SameSite=Lax`; `Secure` when `NEXTAUTH_URL` is HTTPS). NextAuth CSRF protection covers the credentials login.
- The NextAuth cookie may remain for the library default lifetime; AI Admin access is still cut off at the absolute 7-day mark.
- Refresh tokens are never written to `localStorage`.
- AI Admin refresh sessions rotate, are revocable, and expire **7 days after login** even if the browser stays open.
- Logout, password/email changes, role removal, and suspension invalidate the session.
- Full admin session lifetime is unchanged.

Set `NEXTAUTH_URL` to the public HTTPS admin origin in production so cookies are marked Secure.

## Config checklist

| Setting | Where | Notes |
|---------|--------|--------|
| `JWT_ACCESS_EXPIRES_IN` | API | Keep short (default `15m`). |
| `JWT_REFRESH_EXPIRES_IN` | API | Used by other roles. AI Admin is capped at 7 days absolute regardless. |
| `NEXTAUTH_SECRET` | Admin web | Long random secret. |
| `NEXTAUTH_URL` | Admin web | Public admin URL; HTTPS in production. |
| `ADMIN_WEB_URL` | API | Must match the admin origin. |
| `ADMIN_EMAIL` | API | Root admin; only this account provisions AI Admins. |

No new environment variables are required to boot the API.
