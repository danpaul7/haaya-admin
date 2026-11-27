# Haaya Nutrition Admin Web

Standalone Next.js admin panel for Haaya Nutrition. Communicates with the backend API only.

## Setup

```bash
cp .env.example .env
npm install
npm run dev    # http://localhost:4100
```

Login with the admin credentials configured in the backend (`ADMIN_EMAIL` / `ADMIN_PASSWORD`).

## Environment

| Variable | Description |
|----------|-------------|
| `API_BASE_URL` | Backend API origin (no trailing slash). Local: `http://localhost:4101`. Prod: Droplet API, e.g. `http://152.42.245.157:4101` |
| `NEXTAUTH_SECRET` | NextAuth session secret |
| `NEXTAUTH_URL` | Public URL of this admin app |
| `NEXT_PUBLIC_STATUS_URL` | Optional link to backend `/status` |

## Vercel

Framework: **Next.js**. Set Production env vars:

```
NEXTAUTH_SECRET=<generate a long random string>
NEXTAUTH_URL=https://YOUR_ADMIN_DOMAIN
API_BASE_URL=http://152.42.245.157:4101
NEXT_PUBLIC_STATUS_URL=http://152.42.245.157:4101/status
```

On the API droplet, set `ADMIN_WEB_URL` to the same public admin URL (see `haaya-api`).

## Scripts

- `npm run dev` — development server
- `npm run build` — production build
- `npm start` — run production server
