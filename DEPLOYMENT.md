# Deployment Guide

## Quick Start (5 minutes)

### Step 1: Firebase Setup

1. Go to https://console.firebase.google.com/
2. Click "Add project"
3. Enter project name (e.g., "sea-battle-game")
4. Disable Google Analytics (optional)
5. Click "Create project"

6. In Firebase Console:
   - Click "Firestore Database" in left menu
   - Click "Create database"
   - Select "Start in test mode" (we'll update rules)
   - Choose a location (closest to your users)
   - Click "Enable"

7. Go to Project Settings (gear icon) > General tab
8. Scroll to "Your apps" section
9. Click the `</>` icon (Web)
10. Register app with nickname (e.g., "web")
11. Copy the `firebaseConfig` object

12. Create `.env.local` in project root:
```env
VITE_FIREBASE_API_KEY=your-api-key-here
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789
VITE_FIREBASE_APP_ID=1:123456789:web:abcdef
```

13. Deploy Firestore Rules:
   - In Firebase Console, go to Firestore Database > Rules
   - Copy contents of `firestore.rules` file
   - Paste into Rules editor
   - Click "Publish"

### Step 2: Vercel Deployment

1. Push code to GitHub:
```bash
git init
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/yourusername/sea-battle-game.git
git push -u origin main
```

2. Go to https://vercel.com
3. Sign in with GitHub
4. Click "Add New" > "Project"
5. Import your repository
6. Configure:
   - Framework Preset: Vite
   - Root Directory: ./
   - Build Command: `npm run build`
   - Output Directory: `dist`
7. Add Environment Variables (same as `.env.local`):
   - Click "Environment Variables"
   - Add each variable from `.env.local`
8. Click "Deploy"

9. Wait for deployment (1-2 minutes)
10. Copy your deployment URL (e.g., `your-app.vercel.app`)

### Step 3: Telegram Bot Setup (Optional)

1. Open Telegram, search for @BotFather
2. Send `/newbot`
3. Follow instructions to create bot
4. Send `/newapp` to BotFather
5. Select your bot
6. Enter app title: "Морський Бій"
7. Enter short description: "Гра в морський бій"
8. Upload app photo (optional)
9. When asked for Web App URL, paste your Vercel URL
10. BotFather will give you a link like `https://t.me/your_bot/app`

### Step 4: Test

1. Open your Vercel URL in browser
2. Create a game
3. Share the link with a friend
4. Play!

## Troubleshooting

### "Firebase: Error (auth/...)"

- Check that all environment variables are set correctly
- Make sure Firestore is enabled
- Verify project ID matches

### "Game not found"

- Check that game code is correct
- Verify Firestore rules allow read access
- Check browser console for errors

### Build fails on Vercel

- Check build logs in Vercel dashboard
- Ensure all dependencies are in `package.json`
- Verify Node.js version (should be 18+)

### Real-time updates not working

- Check Firestore rules allow read/write
- Verify Firebase config is correct
- Check browser console for connection errors

## Cost

**Total: $0/month**

- Vercel Hobby: Free forever
- Firebase Spark: Free forever (generous limits)

## Next Steps

- Add game history
- Add player statistics
- Add rematch functionality
- Customize UI colors
- Add sound effects

