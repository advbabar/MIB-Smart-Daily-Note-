# MIB Smart Daily Note (com.mibabar.smartdailynote)

Offline-first Android app. Expo SDK 58, React Native, TypeScript, Expo Router, SQLite.

Developer: Majadul Islam Babar · adv.babar@yahoo.com · https://facebook.com/adv.mibabar

## APK from GitHub (no computer needed)
Every push to `main` runs the **Build APK** workflow. Download `MIB-Smart-Daily-Note.apk` from **Releases**.
The release notes show the SHA-1 to use for Google sign-in. This APK is for testing only.

## Build an APK with EAS (needs a computer with Node.js 22 and a free Expo account)

    npm install
    npx eas-cli@latest login
    npx eas-cli@latest build -p android --profile preview

Use `--profile production` for the Play Store .aab file.

Run checks: `npm test` and `npm run typecheck`.

## Google Calendar setup (needed before "Connect" works)
1. In Google Cloud Console, create a project and enable the **Google Calendar API**.
2. Set up the OAuth consent screen (External, Testing). Add the scope
   `https://www.googleapis.com/auth/calendar.events` and add your Gmail as a test user.
3. Get the SHA-1 of your signing key: after the first EAS build, run `npx eas-cli@latest credentials -p android`.
4. Create an OAuth client ID of type **Android** with package `com.mibabar.smartdailynote` and that SHA-1.

No client secret goes in the app. Play Store builds are re-signed by Google, so add a second
Android client with the "App signing key" SHA-1 from Play Console. Sync needs the APK, not Expo Go.

## Status
Phase 1 is in this code; Phases 2 and 3 are designed in `ARCHITECTURE.md` and not built.

## Cloud AI
Set `EXPO_PUBLIC_AI_PROXY_URL` to your HTTPS backend (contract in `src/services/aiProxy.ts`).
The model key stays on the server. The backend must authenticate and rate-limit callers.

## Device test list
- PDF with long Bangla and Arabic text; footer on every page
- JPG share in all three ratios, with and without masking
- Bangla voice typing, then "Find events"
- Trash, restore, delete all data
- Google: connect, create/edit/delete on both sides, edit the same event on both, airplane mode
- Keyboard does not cover the editor

## Before publishing
- Replace the placeholder icons in `assets/`
- Host the Privacy Policy on a public web page (Google Play requires a link)
