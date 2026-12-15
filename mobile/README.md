# 3fourth mobile app

This is the native Expo app for Android and iOS. The existing Next.js website remains in the repository unchanged.

## Connect the existing Supabase project

Create a local `.env` file in this `mobile` folder using `.env.example`:

```env
EXPO_PUBLIC_SUPABASE_URL=https://kklpzwkuadyclgmaffnf.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=YOUR_PUBLIC_ANON_OR_PUBLISHABLE_KEY
```

Use only the Supabase publishable/anon key. Never put a service-role or secret key in a mobile app.

## Run locally

```bash
cd mobile
npm install
npx expo start
```

Scan the QR code with Expo Go on Android, or run `npm run android` with an Android development environment.

## Build an installable Android app

For an APK/AAB, configure an Expo EAS project and build with EAS Build after adding the same two public environment variables to the EAS environment. A signed production build needs an Android application ID and signing configuration.

## Current functionality

- Supabase student sign-up and sign-in
- Loads active subjects and published questions from the existing database
- Subject practice with answer review
- Saves practice sessions and answers to the existing `exam_sessions` and `exam_answers` tables
- Progress history and novel reading-room links

Payments are not activated in this mobile app. Add a verified payment provider and server-side payment verification before accepting subscriptions. No payment is simulated.
