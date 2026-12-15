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


## Automated APK build from GitHub

The repository includes `.github/workflows/build-3fourth-android.yml`. It can build a preview APK after the Expo project is linked and these GitHub Actions repository secrets are configured:

- `EXPO_TOKEN`: an access token created in the Expo account that owns the EAS project.
- `EXPO_PUBLIC_SUPABASE_URL`: the existing Supabase project URL.
- `EXPO_PUBLIC_SUPABASE_ANON_KEY`: the public publishable/anon key (never a service-role key).

Before the first build, sign in to Expo and initialize/link the `mobile` directory as an EAS project using `npx eas-cli login` and `npx eas-cli init`. This generates an EAS project ID in the Expo app configuration. Add the three values above under GitHub repository Settings → Secrets and variables → Actions → New repository secret. Then open the repository Actions tab and run **Build 3fourth Android APK**.

The build workflow has been committed, but it cannot run successfully until an Expo EAS project is linked and the required secrets are configured. Never paste an Expo token into chat or commit it to the repository.
