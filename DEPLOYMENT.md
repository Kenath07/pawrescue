# PawRescue Deployment Guide

This guide deploys the three parts:

| Part | Recommended service | Notes |
| --- | --- | --- |
| Database | MongoDB Atlas (free tier) | Hosted MongoDB; local Docker MongoDB is only for development |
| Backend API | Railway (or Render / any Node host) | Must have a public HTTPS URL for PayHere |
| Admin portal | Vercel | Static Vite build with SPA routing |
| Mobile app | Expo EAS Build | Android APK/AAB and iOS build |

Never commit `.env` files. Put secrets in each hosting platform's environment variables.

---

## 1. Create the production database (MongoDB Atlas)

1. Sign up at https://www.mongodb.com/cloud/atlas and create a free cluster.
2. Database Access: create a database user with a strong password.
3. Network Access: allow your backend host's IP, or `0.0.0.0/0` if your host uses changing IPs (Railway/Render do).
4. Copy the connection string and add the database name:
   ```
   mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/pawrescue?retryWrites=true&w=majority
   ```
5. You can inspect the data later in MongoDB Compass with the same string.

---

## 2. Deploy the backend

### Railway

1. Push this project to GitHub.
2. In Railway: **New Project → Deploy from GitHub repo**.
3. Set **Root Directory** to `backend`. Railway detects `package.json` and uses `npm start`.
   - `backend/railway.json` sets the start command, health check (`/api/health`), and restart policy.
4. Add these **Variables**:

   | Variable | Value |
   | --- | --- |
   | `MONGODB_URI` | Atlas connection string from step 1 |
   | `JWT_SECRET` | long random string |
   | `JWT_EXPIRE` | `7d` |
   | `ADMIN_SECRET` | secret needed to register admin accounts |
   | `PUBLIC_URL` | your Railway URL, e.g. `https://pawrescue-api.up.railway.app` |
   | `CORS_ORIGINS` | your admin site URL, e.g. `https://pawrescue-admin.vercel.app` |
   | `PAYHERE_MERCHANT_ID` | PayHere merchant ID |
   | `PAYHERE_MERCHANT_SECRET` | PayHere merchant secret for your backend domain |
   | `PAYHERE_APP_ID` | PayHere API key App ID (payment retrieval) |
   | `PAYHERE_APP_SECRET` | PayHere API key App Secret |
   | `PAYHERE_IS_SANDBOX` | `true` for sandbox, `false` for live |

5. Generate a production admin secret and JWT secret, for example:
   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```
6. Deploy and open `https://YOUR-BACKEND/api/health`. It must return:
   ```json
   { "status": "ok", "database": "connected", ... }
   ```
7. Set up the initial data:
   ```bash
   curl -X POST https://YOUR-BACKEND/api/categories/initialize
   ```

### Other hosts (Render, VPS, etc.)

- Root directory: `backend`
- Build command: `npm install`
- Start command: `npm start`
- Health check path: `/api/health`
- Set the same environment variables as above, with `PUBLIC_URL` set to your HTTPS URL.
- A `Procfile`-style start is: `web: npm start`.

---

## 3. Deploy the admin portal (Vercel)

1. In Vercel: **Add New → Project**, import the same GitHub repo.
2. Set **Root Directory** to `paw-rescue-admin`.
3. Build command: `npm run build`; output directory: `dist` (also set in `vercel.json`).
   - `vercel.json` also rewrites all routes to `index.html`, so `/users`, `/campaigns`, and `/campaign/:id` work on refresh and direct links.
4. Add Environment Variable:
   ```
   VITE_API_BASE_URL=https://YOUR-BACKEND/api
   ```
5. Deploy, then copy the Vercel URL.
6. Go back to the backend Variables and set:
   ```
   CORS_ORIGINS=https://your-admin-site.vercel.app
   ```
   Use commas for more origins (custom domain, preview URL). Redeploy the backend.
7. Open the admin site, click **Need an admin account? Register**, and use the `ADMIN_SECRET` from the backend variables.

---

## 4. Configure PayHere for the deployed backend

The backend builds its PayHere checkout, return, cancel, and notify URLs from `PUBLIC_URL`.

1. Log in to PayHere (sandbox: https://sandbox.payhere.lk, live: https://www.payhere.lk).
2. **Integrations → Add Domain/App → Domain** and add your backend hostname, for example:
   `pawrescue-api.up.railway.app` (no `https://`, no port).
3. Copy the **Merchant Secret** for that domain into `PAYHERE_MERCHANT_SECRET` on the backend, and set `PAYHERE_MERCHANT_ID`.
4. Create an API key under **Settings → API Keys** (sandbox: Allowed Domains `*`; live: your server IP whitelisted by PayHere), enable **Payment Retrieval API**, and set `PAYHERE_APP_ID` and `PAYHERE_APP_SECRET`.
5. Set `PUBLIC_URL=https://YOUR-BACKEND` so PayHere sends the server-to-server notify callback to:
   ```
   https://YOUR-BACKEND/api/payments/notify
   ```
   You can override it with `PAYHERE_NOTIFY_URL` if needed.
6. Make one small sandbox payment from the app. Check in MongoDB Atlas that the payment status is `success` and the campaign `collectedAmount` went up.
7. For real money later:
   - Apply for a live PayHere merchant account.
   - Use live Merchant ID/Secret, a live API key, and set `PAYHERE_IS_SANDBOX=false`.
   - Live PayHere API keys need your server IP whitelisted (email PayHere support).
   - Confirm that live PayHere fees/limits fit your use; see https://payhere.lk/fees.

---

## 5. Build and publish the mobile app

### Point the app to the deployed backend

Create `pawrescue-app/.env.production` from `.env.production.example`:

```
EXPO_PUBLIC_API_URL=https://YOUR-BACKEND/api
EXPO_PUBLIC_GOOGLE_MAPS_API_KEY=your_google_maps_api_key_here
```

Do not set `EXPO_PUBLIC_USE_LOCAL_API=true` in production.

### Build with EAS

```bash
cd pawrescue-app
npm install -g eas-cli
eas login
eas build:configure      # links the project and writes extra.eas.projectId
eas build -p android --profile preview     # installable APK for testing
eas build -p android --profile production  # AAB for Google Play
eas build -p ios --profile production      # needs an Apple Developer account
```

- App IDs in `app.json`: `com.pawrescue.app`.
- `eas.json` has `development`, `preview`, and `production` profiles.
- If EAS asks for environment variables, add `EXPO_PUBLIC_API_URL` and `EXPO_PUBLIC_GOOGLE_MAPS_API_KEY` as build secrets.
- Test the installed APK before publishing to the Play Store.

---

## 6. Final checklist

- [ ] `https://YOUR-BACKEND/api/health` returns `status: ok` and `database: connected`
- [ ] `POST /api/categories/initialize` was run on the production database
- [ ] Admin portal opens on Vercel, login works, and Users/Campaigns pages load
- [ ] `CORS_ORIGINS` contains the admin URL
- [ ] Sandbox PayHere payment succeeds on the deployed backend and the campaign amount increases
- [ ] Production env variables are set only in hosting dashboards (no secrets committed)
- [ ] Mobile app build points to `https://YOUR-BACKEND/api` and works on a real phone
- [ ] Change/remove any demo accounts before going live
