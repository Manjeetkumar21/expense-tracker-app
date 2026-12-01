# Install on your phone (APK) + push updates without a new APK

Use **Expo Application Services (EAS)**:

1. **One-time**: cloud build → download **APK** → install on Android.
2. **After that**: ship JS/UI fixes with **`eas update`** (over-the-air). No USB, no emailing APKs.

Expo Go is only for development. An installed APK uses `expense-tracker://` (better for Google login).

---

## 1. One-time setup (~15 minutes)

### Install EAS CLI and sign in

```bash
npm install -g eas-cli
eas login
eas whoami
```

### Link the project to Expo

From the project root:

```bash
npx eas-cli@latest init
npm run eas:configure
```

`eas init` creates/links your Expo project. `eas update:configure` adds `updates.url` and `extra.eas.projectId` in `app.json` — **required for OTA**.

### Environment variables on EAS (Supabase)

Expo Go used your local `.env`. Release builds need the same vars in the cloud:

```bash
eas env:create --name EXPO_PUBLIC_SUPABASE_URL --value "https://YOUR_REF.supabase.co" --environment production --visibility plaintext
eas env:create --name EXPO_PUBLIC_SUPABASE_ANON_KEY --value "your-anon-key" --environment production --visibility secret
```

Use the same names as in `.env` (`EXPO_PUBLIC_SUPABASE_KEY` is also supported by the app if that’s what you use). Use **`--visibility plaintext`** (not `secret`) for all `EXPO_PUBLIC_*` vars.

`eas.json` sets `"environment": "production"` on build profiles so these variables are injected into the APK at build time. **`.env` on your laptop is not used in EAS builds** — after adding or changing env vars, run **`npm run build:apk` again**.

### Supabase Google auth (installed APK)

**Redirect URLs** (keep `exp://**` for Expo Go if you still use it):

- `expense-tracker://google-auth`

---

## 2. Build the APK (first time, and when native deps change)

```bash
npm run build:apk
```

Or:

```bash
npx eas-cli@latest build --profile preview --platform android
```

- Build runs on Expo’s servers (free tier has limits; [pricing](https://expo.dev/pricing)).
- When it finishes, open the link in the terminal or at [expo.dev](https://expo.dev) → your project → **Builds**.
- Download the **`.apk`** and install on your phone (“Install unknown apps” may need to be allowed for your browser/files app).

You only need a **new APK** when you:

- Change **native** packages (e.g. new `expo install` with native code),
- Change `app.json` fields like `plugins`, `android.package`, or `runtimeVersion` policy in a breaking way,
- Bump **`version`** in `app.json` if you use `"runtimeVersion": { "policy": "appVersion" }` (current setup).

---

## 3. Push an update (no new APK)

After you change TypeScript, screens, styles, logic (no new native modules):

```bash
npm run update:push
```

Or with a message:

```bash
npx eas-cli@latest update --channel preview --message "Fix profile upload" --environment production
```

**On the phone:**

1. **Force-close** the app completely.
2. Open it again (it may check twice on cold start — open again if needed).

The preview APK is tied to the **`preview`** channel (see `eas.json`).

For production channel builds use `npm run update:push:prod` / `--channel production`.

---

## 4. Profiles in `eas.json`

| Profile       | APK | Channel      | Use case                          |
|---------------|-----|--------------|-----------------------------------|
| `preview`     | Yes | `preview`    | Personal phone, internal testing  |
| `production`  | Yes | `production` | Same flow, production channel   |
| `development` | Yes | `development`| Dev client (optional)             |

---

## 5. Share a build link

On [expo.dev](https://expo.dev) → Project → **Builds** → select build → **Install** / QR / download URL.

You can send that link to another Android device (internal testing, not Play Store).

---

## 6. Troubleshooting

| Problem | What to do |
|--------|------------|
| Update not showing | Same channel as build (`preview` APK ↔ `preview` updates). Kill app and reopen twice. |
| Google login fails in APK | Supabase: `expense-tracker://google-auth`. Google Console: only Supabase callback URL. |
| Build fails on env | Run `eas env:list --environment production`. |
| “Need new build” after `expo install` | Run `npm run build:apk` again. |

---

## Quick reference

```bash
# First time
eas login
npx eas-cli@latest init
npm run eas:configure
eas env:create ...   # Supabase vars
npm run build:apk    # Install APK once

# Daily workflow
npm run update:push  # Push JS/asset changes
```