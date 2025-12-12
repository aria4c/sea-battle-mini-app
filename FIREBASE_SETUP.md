# Firebase Setup & Testing Guide

## Step 1: Create Firebase Project

1. Go to https://console.firebase.google.com/
2. Click **"Add project"** (or "Create a project")
3. Enter project name: `sea-battle-game` (or any name you like)
4. Click **"Continue"**
5. **Disable Google Analytics** (optional, not needed for this project)
6. Click **"Create project"**
7. Wait for project creation (10-20 seconds)
8. Click **"Continue"**

## Step 2: Enable Firestore Database

1. In Firebase Console, click **"Firestore Database"** in the left menu
2. Click **"Create database"**
3. Select **"Start in test mode"** (we'll update rules later)
4. Click **"Next"**
5. Choose a **location** (pick the closest to you, e.g., `us-central` or `europe-west`)
6. Click **"Enable"**
7. Wait for database creation (30-60 seconds)

## Step 3: Get Firebase Configuration

1. In Firebase Console, click the **gear icon** (⚙️) next to "Project Overview"
2. Click **"Project settings"**
3. Scroll down to **"Your apps"** section
4. Click the **`</>`** icon (Web app)
5. Register app:
   - App nickname: `web` (or any name)
   - Check "Also set up Firebase Hosting" (optional, we won't use it)
   - Click **"Register app"**
6. **Copy the `firebaseConfig` object** - it looks like this:
   ```javascript
   const firebaseConfig = {
     apiKey: "AIzaSy...",
     authDomain: "your-project.firebaseapp.com",
     projectId: "your-project-id",
     storageBucket: "your-project.appspot.com",
     messagingSenderId: "123456789",
     appId: "1:123456789:web:abcdef123456"
   };
   ```

## Step 4: Create .env.local File

1. In your project root (`/Users/illyaarefiev/Sites/Personal/SeaBattleTgGame`), create `.env.local` file
2. Add your Firebase config values:

```env
VITE_FIREBASE_API_KEY=AIzaSy...your-actual-key
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789
VITE_FIREBASE_APP_ID=1:123456789:web:abcdef123456
```

**Important:** Replace all values with your actual Firebase config values!

## Step 5: Deploy Firestore Security Rules

1. In Firebase Console, go to **"Firestore Database"** > **"Rules"** tab
2. Copy the contents of `firestore.rules` file from your project
3. Paste into the Rules editor (replace the existing rules)
4. Click **"Publish"**
5. You should see "Rules published successfully"

## Step 6: Restart Dev Server

1. Stop the current dev server (Ctrl+C in terminal)
2. Start it again:
   ```bash
   npm run dev
   ```
3. The app will now load with Firebase connected!

## Step 7: Test with 2 Browser Tabs

### Tab 1 - Player 1 (Create Game):

1. Open http://localhost:5173 in your browser
2. Click **"Створити гру"** (Create Game)
3. Wait a moment - a game code will appear (e.g., `ABC123`)
4. **Copy the game code** (or the full link shown)
5. You'll see "Очікуємо суперника…" (Waiting for opponent)

### Tab 2 - Player 2 (Join Game):

1. Open a **new browser tab** (or incognito window)
2. Go to: `http://localhost:5173#game=YOUR_GAME_CODE`
   - Replace `YOUR_GAME_CODE` with the code from Tab 1
   - Example: `http://localhost:5173#game=ABC123`
3. The app should automatically join the game
4. In Tab 1, you should see "Суперник підключився!" (Opponent connected)

### Both Players - Place Ships:

1. **Tab 1**: Click **"Готово"** (Ready) button
2. **Tab 2**: You'll automatically go to ship placement screen
3. Both players can now place ships:
   - Drag ships from palette to board
   - Click rotate button to change orientation
   - Click "Рандом" for random placement
4. When all ships are placed, click **"Готово"** (Ready)

### Start Battle:

1. When both players are ready, battle starts automatically
2. **Player 1** goes first (you'll see "Твій хід — стріляй!")
3. Click on enemy field to shoot
4. Turns alternate automatically
5. First to sink all enemy ships wins!

## Troubleshooting

### "Firebase is not configured" error:
- Check that `.env.local` file exists
- Verify all environment variables start with `VITE_`
- Restart dev server after creating `.env.local`

### "Game not found" error:
- Make sure game code is correct
- Check that both tabs are using the same game code
- Verify Firestore rules are published

### Ships not syncing:
- Check browser console (F12) for errors
- Verify Firebase config is correct
- Make sure Firestore is enabled

### Can't join game:
- Check that game code matches exactly
- Verify URL format: `http://localhost:5173#game=CODE`
- Make sure Player 1 created the game first

## Quick Test Checklist

- [ ] Firebase project created
- [ ] Firestore enabled
- [ ] Config copied to `.env.local`
- [ ] Firestore rules published
- [ ] Dev server restarted
- [ ] Tab 1: Game created, code visible
- [ ] Tab 2: Joined game successfully
- [ ] Both players can place ships
- [ ] Ships sync between tabs
- [ ] Battle starts when both ready
- [ ] Shots sync in real-time
- [ ] Win condition works

## Tips

- **Use incognito mode** for Tab 2 to simulate different users
- **Open browser console** (F12) to see real-time updates
- **Check Firestore Console** to see game documents being created/updated
- **Game codes expire** - create new games for each test session

Happy testing! 🎮

