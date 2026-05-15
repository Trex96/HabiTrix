# HabiTrix - Discipline OS

A high-performance, ritual-based habit tracking application built with **Tauri v2**, **React**, and **TypeScript**. Designed with a premium "Discipline" aesthetic, featuring persistence via LocalStorage and dynamic analytics.

---

## 🏗 Project Architecture

- **Frontend**: [React 19](https://react.dev/) + [Vite](https://vitejs.dev/)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/) + [Framer Motion](https://www.framer.com/motion/) (for cinematic animations)
- **State Management**: [Zustand](https://docs.pmnd.rs/zustand/)
- **Database/Persistence**: `window.localStorage` (Environment agnostic)
- **Backend/Native**: [Tauri v2](https://v2.tauri.app/) (Rust)
- **Icons/UI**: Lucide React + Radix UI

---

## 🚀 Getting Started

### Prerequisites

- **Node.js**: `v20+`
- **Rust**: `v1.75+` (via [rustup](https://rustup.rs/))
- **Android SDK & NDK**: (Required for Android builds)
- **Java**: JDK 17 (Required for Android Gradle)

---

## 💻 Desktop Development

### Run in Development
```bash
npm run tauri dev
```

### Build Desktop Installer (macOS, Windows, Linux)
```bash
npm run tauri build
```
*Output: `src-tauri/target/release/bundle/`*

---

## 📱 Android Development

### Setup Environment
Make sure your environment variables are set:
```bash
export JAVA_HOME="/opt/homebrew/opt/openjdk@17"
export ANDROID_HOME="$HOME/Library/Android/sdk"
export NDK_HOME="$ANDROID_HOME/ndk/27.2.12479018"
```

### Run on Device / Emulator
```bash
npm run tauri android dev
```

### Build Android APK
```bash
npm run tauri android build
```
*Output: `src-tauri/gen/android/app/build/outputs/apk/universal/release/`*

---

## 🎨 Asset Management

### Changing the App Icon
Replace `app-icon.png` in the root directory and run:
```bash
npm run tauri icon app-icon.png
```
This will automatically generate all required sizes for Desktop, Android, and iOS.

---

## 🛠 Project Structure

- `src/` - React frontend code
  - `components/` - Reusable UI elements
  - `db/` - LocalStorage adapter logic
  - `store/` - Zustand state management
  - `pages/` - Main view (Dashboard)
- `src-tauri/` - Rust backend & mobile configuration
- `public/` - Static assets (logos, etc.)
