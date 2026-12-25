# PawRescue Mobile App (Expo)

React Native app built with Expo SDK 54 and Expo Router.
The app talks to the PawRescue backend API.

## API configuration

The API URL is resolved in `services/config.js`:

| Setting | Where | Value |
| --- | --- | --- |
| Default production API | `services/config.js` | `https://pawrescue-api-kenath07.onrender.com/api` |
| Release build API | `eas.json` (`preview`, `production` → `env`) | `EXPO_PUBLIC_API_URL=https://pawrescue-api-kenath07.onrender.com/api` |
| Local API in development | `.env` (`EXPO_PUBLIC_USE_LOCAL_API=true`) | `http://<your-computer-ip>:3001/api` |
| Custom API URL | `.env` or EAS env var `EXPO_PUBLIC_API_URL` | any full URL ending in `/api` |

Rules:
- Release builds always use `EXPO_PUBLIC_API_URL` or the production URL. `EXPO_PUBLIC_USE_LOCAL_API` is ignored when `__DEV__` is false.
- To develop against your local backend, copy `.env.example` to `.env` and set `EXPO_PUBLIC_USE_LOCAL_API=true`. On a real phone, set `EXPO_PUBLIC_API_URL=http://<your-computer-ip>:3001/api` (not `localhost`).
- To develop against the live backend, set `EXPO_PUBLIC_USE_LOCAL_API=false` in `.env`.
- Never commit `.env`, `.env.local`, or `.env.production`.

## Environment variables

| Variable | Required | Notes |
| --- | --- | --- |
| `EXPO_PUBLIC_API_URL` | Production builds | Full backend URL with `/api` at the end |
| `EXPO_PUBLIC_USE_LOCAL_API` | Local dev only | `"true"` to call the local backend; ignored in release builds |
| `EXPO_PUBLIC_GOOGLE_MAPS_API_KEY` | Maps / Places features | Google Cloud API key; injected into native config by `app.config.js` |

For EAS cloud builds, `EXPO_PUBLIC_API_URL` is already set in `eas.json`.
Add the Maps key as an EAS environment variable (it is not in `eas.json`):

```bash
npx eas-cli env:create --name EXPO_PUBLIC_GOOGLE_MAPS_API_KEY --value YOUR_KEY --environment production --visibility sensitive
npx eas-cli env:create --name EXPO_PUBLIC_GOOGLE_MAPS_API_KEY --value YOUR_KEY --environment preview --visibility sensitive
```

Google Cloud key setup:
- Enable **Maps SDK for Android**, **Maps SDK for iOS**, and **Places API**.
- Android key restriction: package name `com.pawrescue.app` + your EAS/upload SHA-1 fingerprint.
- iOS key restriction: bundle ID `com.pawrescue.app`.
- Without restrictions the map and Places search show blank or fail on release builds.

## Project configuration

| File | Purpose |
| --- | --- |
| `app.json` | App name, slug, version, bundle IDs (`com.pawrescue.app`), icons, splash screen, plugins, permissions |
| `app.config.js` | Extends `app.json` and injects the Google Maps key into iOS/Android native config |
| `eas.json` | EAS build profiles; sets the production/preview API URL |
| `services/config.js` | Resolves `API_BASE_URL` and `GOOGLE_MAPS_API_KEY` at runtime |
| `.env.example` | Template for local development variables |
| `.env.production.example` | Template for production variables |

Icons:
- `assets/images/icon.png` — 1024x1024 app icon (no transparency)
- `assets/images/adaptive-icon.png` — Android adaptive icon foreground (art inside the safe zone)
- `assets/images/splash_image1.png` — splash screen / login art

After changing icons, env vars, or native config, rebuild the app. Changes do not apply to an installed APK.

## Run locally

Requirements: Node 20–22 LTS (`package.json` engines: `>=20 <24`), Expo Go app or an emulator.

```bash
cd pawrescue-app
npm install
cp .env.example .env      # Windows: copy .env.example .env
npx expo start
```

Useful commands:

```bash
npx expo start --clear
npx tsc --noEmit
npx expo lint
npx expo config --type prebuild --json   # verify merged config and injected Maps key
```

## Build with EAS

```bash
cd pawrescue-app
npm install -g eas-cli
eas login
eas init                 # links the project and writes extra.eas.projectId
eas build -p android --profile preview     # installable APK
eas build -p android --profile production  # AAB for Google Play
eas build -p ios --profile production      # needs an Apple Developer account
```

Notes:
- `eas.json` uses `appVersionSource: remote`; EAS stores the build number.
- `eas init` needs your Expo account login. Run it once before the first build.
- Test the preview APK on a real phone before publishing.

## Payments (PayHere)

The app does not store PayHere secrets.
`services/paymentService.ts` asks the backend for payment parameters, and the backend returns the PayHere checkout URL and notify URL.
The backend on Render must have the live PayHere keys and `PAYHERE_IS_SANDBOX=false` for real payments.

## Troubleshooting

- **API calls fail on a phone in Expo Go:** set `EXPO_PUBLIC_USE_LOCAL_API=false` in `.env` to use the live backend, or set `EXPO_PUBLIC_API_URL` to your computer's LAN IP.
- **First request is slow (~50 s):** Render free plan sleeps after idle; the first request wakes it.
- **Maps or place search are blank:** check the Maps key restrictions (package name / bundle ID / SHA-1) and enabled APIs.
- **Changes to `.env` do not apply:** restart Expo with `npx expo start --clear`; for installed apps, rebuild.
