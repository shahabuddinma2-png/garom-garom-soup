# GitHub থেকে Android APK তৈরির নির্দেশিকা (Garom Garom Chicken Soup)

## ধাপ ১: AI Studio থেকে GitHub-এ কোড পুশ করুন
- এই প্রজেক্টটি আপনার GitHub রিপোজিটরিতে (`main` বা `master` ব্রাঞ্চে) পুশ করুন।

## ধাপ ২: GitHub-এ APK বিল্ড ওয়ার্কফ্লো যোগ করুন
1. আপনার GitHub রিপোজিটরিতে গিয়ে **Add file → Create new file** ক্লিক করুন।
2. ফাইলের নাম (Path) লিখুন: `.github/workflows/build-apk.yml`
3. নিচের পুরো কোডটি কপি করে পেস্ট করুন এবং **Commit changes** দিন:

```yaml
name: Build Android APK

on:
  push:
    branches: [main, master]
  workflow_dispatch:

jobs:
  build-apk:
    runs-on: ubuntu-latest

    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Set up Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '24'

      - name: Set up Java 21
        uses: actions/setup-java@v4
        with:
          distribution: 'temurin'
          java-version: '21'

      - name: Install dependencies
        run: npm install --legacy-peer-deps

      - name: Build web assets
        env:
          VITE_GOOGLE_MAPS_API_KEY: ${{ secrets.VITE_GOOGLE_MAPS_API_KEY }}
        run: npm run build

      - name: Add Android platform if missing
        run: |
          if [ ! -d "android" ]; then
            npx cap add android
          fi

      - name: Ensure Android location and internet permissions
        run: |
          node -e '
            const fs = require("fs");
            const manifestPath = "android/app/src/main/AndroidManifest.xml";
            let xml = fs.readFileSync(manifestPath, "utf8");
            const perms = [
              "android.permission.INTERNET",
              "android.permission.ACCESS_COARSE_LOCATION",
              "android.permission.ACCESS_FINE_LOCATION"
            ];
            for (const p of perms) {
              if (!xml.includes(p)) {
                xml = xml.replace(
                  "<application",
                  `    <uses-permission android:name="${p}" />\n    <application`
                );
              }
            }
            fs.writeFileSync(manifestPath, xml, "utf8");
          '

      - name: Sync Capacitor Android project
        run: npx cap sync android

      - name: Build Debug APK
        run: |
          cd android
          chmod +x gradlew
          ./gradlew assembleDebug

      - name: Upload APK Artifact
        uses: actions/upload-artifact@v4
        with:
          name: garom-garom-chicken-soup-apk
          path: android/app/build/outputs/apk/debug/app-debug.apk
          if-no-files-found: error
```

## ধাপ ৩: Google Maps API Key (Secret) যোগ করুন
- আপনার GitHub রিপোজিটরিতে যান: **Settings → Secrets and variables → Actions → New repository secret**।
- Name: `VITE_GOOGLE_MAPS_API_KEY`
- Value: আপনার Google Maps API Key দিন।
- *(যদি Google Cloud Console-এ API Key-তে HTTP Referrer restriction থাকে, তাহলে APK-এর জন্য `https://localhost/*` যোগ করুন।)*

## ধাপ ৪: APK বিল্ড ও ডাউনলোড করুন
- GitHub রিপোজিটরির **Actions** ট্যাবে যান।
- **Build Android APK** ওয়ার্কফ্লোটি চালান (**Run workflow** বা অটো চলবে)।
- বিল্ড শেষ হলে **Artifacts** সেকশন থেকে `garom-garom-chicken-soup-apk` ডাউনলোড করে জিপ খুললেই `app-debug.apk` পেয়ে যাবেন এবং অ্যান্ড্রয়েড ফোনে ইনস্টল করতে পারবেন।

## ৫. অ্যাডমিন লগইন (APK-এর ভেতর)
- APK ওয়েবভিউয়ের ভেতর পপআপ লগইন ব্লক হতে পারে, তাই **Firebase Console → Authentication → Sign-in method** থেকে **Email/Password** চালু করে আপনার প্রি-সেট অ্যাডমিন ইমেইল ও পাসওয়ার্ড তৈরি করে নিন। এরপর ফুটারের কোণার আনমার্কড বাটনে ক্লিক করে ইমেইল-পাসওয়ার্ড দিয়ে সরাসরি লগইন করতে পারবেন।
