# Quick Local Setup Guide

## ✅ Step 1: Dependencies Installed
Dependencies are already installed!

## ⚠️ Step 2: Firebase Setup Required

To test multiplayer features, you need Firebase credentials:

1. **Create Firebase Project** (if you don't have one):
   - Go to https://console.firebase.google.com/
   - Click "Add project"
   - Enter project name
   - Click "Create project"

2. **Enable Firestore**:
   - In Firebase Console, click "Firestore Database"
   - Click "Create database"
   - Select "Start in test mode"
   - Choose location
   - Click "Enable"

3. **Get Firebase Config**:
   - Go to Project Settings (gear icon) > General
   - Scroll to "Your apps" section
   - Click `</>` (Web icon)
   - Register app with nickname
   - Copy the `firebaseConfig` values

4. **Create `.env.local` file** in project root:
```env
VITE_FIREBASE_API_KEY=your-api-key-here
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789
VITE_FIREBASE_APP_ID=1:123456789:web:abcdef
```

5. **Deploy Firestore Rules**:
   - In Firebase Console > Firestore Database > Rules
   - Copy contents of `firestore.rules` file
   - Paste and click "Publish"

## 🚀 Step 3: Run Dev Server

The dev server is already running at: **http://localhost:5173**

Open it in your browser to test!

## 🧪 Step 4: Testing

### Without Firebase (UI Only):
- You can see the UI and navigate screens
- Game creation/joining won't work
- Ship placement won't sync

### With Firebase (Full Features):
1. Open http://localhost:5173
2. Click "Створити гру" (Create Game)
3. Copy the game code
4. Open another browser/incognito window
5. Go to http://localhost:5173#game=YOUR_CODE
6. Test multiplayer!

## 📝 Notes

- The app will work in "Web режим" (Web mode) without Telegram
- For Telegram testing, you'll need to deploy first
- Check browser console (F12) for any errors

