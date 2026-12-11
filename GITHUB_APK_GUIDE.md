# GitHub থেকে Android APK এবং ওয়েবসাইট (GitHub Pages) একসাথে প্রকাশের নির্দেশিকা

## ধাপ ১: AI Studio থেকে GitHub-এ কোড পুশ করুন
- এই প্রজেক্টটি আপনার GitHub রিপোজিটরিতে (`main` ব্রাঞ্চে) পুশ করুন।

## ধাপ ২: GitHub রিপোজিটরি Public ও GitHub Pages চালু করুন
1. আপনার GitHub রিপোজিটরির **Settings → General → Danger Zone → Change repository visibility** থেকে রিপোজিটরিটি **Public** করুন *(ফ্রি GitHub অ্যাকাউন্টে ওয়েবসাইট লাইভ করতে Public হওয়া প্রয়োজন)*।
2. **Settings → Pages → Build and deployment → Source** থেকে **GitHub Actions** সিলেক্ট করুন।

## ধাপ ৩: `.github/workflows/build-apk.yml` আপডেট করুন
আপনার GitHub রিপোজিটরিতে `.github/workflows/build-apk.yml` ফাইলটি খুলে **Edit (পেনসিল)** বাটনে ক্লিক করে নিচের কোডটি পেস্ট করে **Commit changes** দিন:

```yaml
name: Build Android APK & Deploy Website

on:
  push:
    branches: [main, master]
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: pages
  cancel-in-progress: false

jobs:
  build-apk-and-site:
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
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

      - name: Build web assets for APK
        env:
          VITE_APK_DOWNLOAD: 'false'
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

      - name: Build website with direct APK download
        env:
          VITE_APK_DOWNLOAD: 'true'
        run: |
          npm run build
          rm -rf dist/assets/aistudio
          cp android/app/build/outputs/apk/debug/app-debug.apk dist/garom-garom-chicken-soup.apk

      - name: Setup Pages
        uses: actions/configure-pages@v5

      - name: Upload Pages artifact
        uses: actions/upload-pages-artifact@v3
        with:
          path: dist

      - name: Deploy to GitHub Pages
        id: deployment
        uses: actions/deploy-pages@v4
```

## ধাপ ৪: আপনার লাইভ ওয়েবসাইট লিংক
- বিল্ড শেষ হলে আপনার ওয়েবসাইট **`https://<username>.github.io/<repo-name>/`** ঠিকানায় লাইভ হয়ে যাবে।
- কাস্টমাররা ওয়েবসাইট থেকেই সরাসরি মেনু দেখে অর্ডার দিতে পারবেন, লাইভ লোকেশন দেখতে পারবেন, এবং **"অ্যান্ড্রয়েড অ্যাপ (APK) ডাউনলোড"** বাটনে চাপ দিয়ে সরাসরি `.apk` ডাউনলোড করতে পারবেন।
