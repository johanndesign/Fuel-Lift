# Fuel & Lift

A phone web app for tracking calories, macros, body weight, weekly meal prep and a 4-day upper/lower workout split.
It is plain HTML, CSS and JavaScript: no build step, no server, no account. Everything you log is saved on your phone.

## Put it online with GitHub Pages (free)

1. Sign in at [github.com](https://github.com) and click **New repository**. Name it, for example, `fuel-lift`. Choose **Public** (Pages on a free account needs a public repo). Click **Create repository**.
2. On the new repo's page, click **uploading an existing file**.
3. Unzip `fuel-lift.zip` on your computer. Open the `fuel-lift` folder and drag **everything inside it** into the upload box: the files plus the `css`, `js`, `icons`, `android-assets` and `.github` folders. Upload the files themselves, not the zip.
   - `.github`, `.nojekyll` and `.gitignore` are hidden files. On a Mac, press Cmd + Shift + . in Finder to show them; on Windows, turn on View → Show → Hidden items. The website works without them, but the Android build needs `.github` (see below).
4. Click **Commit changes**.
5. Go to **Settings → Pages**. Under **Build and deployment**, set **Source** to **Deploy from a branch**, pick the **main** branch and the **/ (root)** folder, then click **Save**.
6. Wait a minute or two and refresh the Pages settings. Your link appears at the top, like `https://YOUR-USERNAME.github.io/fuel-lift/`.

## Put it on your phone

Open that link on your phone.

- **iPhone (Safari):** tap the Share button, then **Add to Home Screen**.
- **Android (Chrome):** tap the ⋮ menu, then **Add to Home screen** or **Install app**.

It opens full screen like an app and works offline after the first visit.

**To try every screen right away:** go to **Progress → Data → Load sample data**. That fills in 4 weeks of weigh-ins and 7 weeks of workouts. When you're ready to start for real, tap **Erase all data**.

## Build an Android APK with GitHub (no Android Studio needed)

The repo includes a GitHub Actions workflow (`.github/workflows/android.yml`). Each time you push to `main`, GitHub's servers wrap the app with [Capacitor](https://capacitorjs.com) and build an installable APK.

1. **Make sure these are in your repo** alongside the web files: the `.github` folder, `android-assets`, `capacitor.config.json`, `package.json` and `.gitignore`.
   - Folders whose names start with a dot are hidden on Mac and Windows, so `.github` is easy to miss when you drag files in. If it didn't upload, open your repo's **Actions** tab, click **set up a workflow yourself**, paste in the contents of `.github/workflows/android.yml` from the zip, and click **Commit changes**.
2. **Open the Actions tab.** A run called **Build Android APK** starts by itself, or click it and press **Run workflow**. It takes about 5–8 minutes. A green check means it worked.
3. **Download the APK.** Click the finished run, scroll to **Artifacts** and download **fuel-lift-apk**. It arrives as a zip; inside is `app-debug.apk`. You need to be signed in to GitHub to download it.
4. **Install it on your Android phone.** Get the APK onto the phone (download it there directly, or use Google Drive, email or a USB cable), then tap it. Android asks you to allow installs from that app (Chrome, Files or Drive); allow it. If Play Protect warns that the app is unrecognized, tap **More details → Install anyway**. That's normal for apps you build yourself.

**Updates:** push your changes, wait for the new run, and install the new APK over the old one. Your data stays, because every build is signed with the same key from `android-assets/debug.keystore`.

**About that key:** it's a test key, and because your repo is public, anyone can see it. That's fine for an app only you sideload. Before publishing on Google Play, you'd make a private release key and build an AAB instead.

**Inside the Android app:** your data is stored in the app itself, separately from the website version. **Export backup** shows the backup as text to copy, and you can paste a backup there to restore it. Demo links open in your phone's browser.

## What's in it

| Tab | What it does |
|---|---|
| Today | Calories left, macro bars, today's weigh-in, your four meals and today's workout |
| Food | Search your food list and prep recipes, set grams or servings, add to a meal. **My meals** builds custom meals |
| Recipes | Week A / Week B meal prep, steps, one-tap logging and a shopping list you can tick off |
| Progress | Daily weight log, daily-change chart, weekly review against your target, calorie goal (cut, maintain or bulk) and backups |
| Workout | The 4-day split, live session with rest timer and exercise timers, automatic weight increases, demo links, and weekly volume and time charts |

### How the weights go up

Each exercise has a rep range. Hit the top of the range on every set and the next session's weight goes up automatically: 5 lb for presses, dumbbells and arms, 10 lb for squats, deadlifts and leg or cable machines. If you're still within the range, the weight stays and you aim for more reps. If you fall below the range twice in a row, it drops back one step.

## Make it yours

- **Starting weights, rep ranges, rest times and form cues:** `js/data.js`, in the `exercises` list. You can also change a weight on the fly during a session.
- **Demo videos:** each exercise has a `video: ''` field. Paste a link to the video you want, for example a YouTube link, and the ▶ button opens it. Left empty, it opens a YouTube search for that exercise.
- **Foods and recipes:** also in `js/data.js`. Nutrition values are USDA per 100 g, with meat weighed raw and rice cooked.

After you change files on GitHub, also change `VERSION` at the top of `sw.js` (for example to `fuel-lift-v2`). Phones that already have the app then pick up the update the next time they open it, plus one more reopen.

## Your data

Everything is stored in your phone's browser storage, and nothing is sent anywhere. Use **Progress → Data → Export backup** now and then. The same screen imports a backup, which is how you move to a new phone.

On iPhone, Safari can clear a website's saved data if you don't open it for about a week. Apps added to the Home Screen are exempt from that, so add it there, and still export a backup now and then.

## Test it on your computer

From inside the `fuel-lift` folder:

```
python3 -m http.server 8000
```

Then open http://localhost:8000. Offline mode only switches on once the app is on GitHub Pages (https).
