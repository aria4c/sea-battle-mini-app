# Complete Telegram Mini App Setup Guide

This guide will walk you through deploying your Sea Battle game and configuring it as a Telegram Mini App.

## Prerequisites

- ✅ Firebase project set up (if not done, see Step 1)
- ✅ GitHub account (free)
- ✅ Telegram account

---

## Step 1: Firebase Setup (If Not Already Done)

### 1.1 Create Firebase Project

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Click **"Add project"**
3. Enter project name: `sea-battle-game` (or your choice)
4. **Disable Google Analytics** (optional, to keep it simple)
5. Click **"Create project"**

### 1.2 Enable Firestore Database

1. In Firebase Console, click **"Firestore Database"** in left menu
2. Click **"Create database"**
3. Select **"Start in test mode"** (we'll update rules)
4. Choose a location (closest to your users, e.g., `us-central`)
5. Click **"Enable"**

### 1.3 Get Firebase Config

1. Click the **gear icon** ⚙️ (Project Settings)
2. Scroll to **"Your apps"** section
3. Click the **`</>`** icon (Web)
4. Register app with nickname: `web`
5. **Copy the `firebaseConfig` object**

### 1.4 Create Environment File

Create `.env.local` in your project root:

```env
VITE_FIREBASE_API_KEY=AIzaSyXXXXXXXXXXXXXXXXXXXXXXXXXXXXX
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789012
VITE_FIREBASE_APP_ID=1:123456789012:web:abcdef123456
```

**Important:** Replace all values with your actual Firebase config values.

### 1.5 Deploy Firestore Security Rules

1. In Firebase Console, go to **Firestore Database** > **Rules**
2. Copy the contents of `firestore.rules` file from your project
3. Paste into the Rules editor
4. Click **"Publish"**

---

## Step 2: Build and Test Locally

### 2.1 Test Build

```bash
npm run build
```

This creates a `dist` folder with your production build.

### 2.2 Test Production Build Locally

```bash
npm run preview
```

Visit `http://localhost:4173` to test your production build.

---

## Step 3: Deploy to Vercel (FREE)

### 3.1 Push Code to GitHub

If you haven't already:

```bash
# Initialize git (if not done)
git init

# Add all files
git add .

# Commit
git commit -m "Ready for deployment"

# Create a new repository on GitHub, then:
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git
git branch -M main
git push -u origin main
```

### 3.2 Deploy on Vercel

1. Go to [Vercel](https://vercel.com)
2. Click **"Sign Up"** → Sign in with **GitHub**
3. Click **"Add New"** → **"Project"**
4. **Import** your GitHub repository
5. Configure project:
   - **Framework Preset:** `Vite` (auto-detected)
   - **Root Directory:** `./` (default)
   - **Build Command:** `npm run build` (default)
   - **Output Directory:** `dist` (default)
6. Click **"Environment Variables"**
7. Add all variables from `.env.local`:
   - `VITE_FIREBASE_API_KEY`
   - `VITE_FIREBASE_AUTH_DOMAIN`
   - `VITE_FIREBASE_PROJECT_ID`
   - `VITE_FIREBASE_STORAGE_BUCKET`
   - `VITE_FIREBASE_MESSAGING_SENDER_ID`
   - `VITE_FIREBASE_APP_ID`
8. Click **"Deploy"**

### 3.3 Get Your Deployment URL

After deployment (1-2 minutes), you'll get a URL like:
- `your-app-name.vercel.app`

**Save this URL** - you'll need it for Telegram setup!

---

## Step 4: Create Telegram Bot

### 4.1 Create Bot with BotFather

1. Open Telegram
2. Search for **[@BotFather](https://t.me/BotFather)**
3. Start a chat and send: `/newbot`
4. Follow instructions:
   - **Bot name:** `Sea Battle Game` (or your choice)
   - **Bot username:** `your_sea_battle_bot` (must end with `bot`)
5. **Save the bot token** (looks like: `123456789:ABCdefGHIjklMNOpqrsTUVwxyz`)

### 4.2 Create Mini App

1. In BotFather chat, send: `/newapp`
2. Select your bot from the list
3. Follow the prompts:
   - **App title:** `Морський Бій` (or "Sea Battle")
   - **Short description:** `Гра в морський бій з другом` (or "Play Sea Battle with a friend")
   - **Photo:** Upload a game screenshot (optional, recommended)
   - **Animation:** Skip (optional)
   - **Web App URL:** Paste your Vercel URL: `https://your-app-name.vercel.app`
   - **Short name:** `seabattle` (for deep links)

### 4.3 Get Your Mini App Link

BotFather will give you a link like:
```
https://t.me/your_sea_battle_bot/seabattle
```

**This is your Mini App link!** Share it with friends to play.

---

## Step 5: Configure Bot Menu Button (Optional)

### 5.1 Add Menu Button

In BotFather chat:
1. Send: `/mybots`
2. Select your bot
3. Choose **"Bot Settings"** → **"Menu Button"**
4. Choose **"Configure menu button"**
5. Set button text: `🎮 Play Game`
6. Set Web App URL: `https://your-app-name.vercel.app`

Now users will see a button in your bot chat to launch the game!

---

## Step 6: Test Your Mini App

### 6.1 Test in Telegram

1. Open the Mini App link: `https://t.me/your_sea_battle_bot/seabattle`
2. Or open your bot and click the menu button
3. The game should load in Telegram's in-app browser
4. Test creating a game and sharing the link

### 6.2 Test Multiplayer

1. Open the Mini App in two different Telegram accounts (or use a friend)
2. Create a game in one account
3. Share the game link with the other account
4. Join the game
5. Play a full game to verify everything works

---

## Step 7: Custom Domain (Optional)

### 7.1 Add Custom Domain in Vercel

1. Go to Vercel dashboard → Your project → **Settings** → **Domains**
2. Add your domain (e.g., `seabattle.yourdomain.com`)
3. Follow DNS configuration instructions
4. Update Telegram Mini App URL with your custom domain

---

## Troubleshooting

### ❌ "Firebase: Error (auth/...)"

**Solution:**
- Check that all environment variables are set in Vercel
- Verify Firebase config values are correct
- Make sure Firestore is enabled

### ❌ "Game not found" or real-time not working

**Solution:**
- Check Firestore security rules are published
- Verify Firebase config in Vercel environment variables
- Check browser console for errors

### ❌ Mini App doesn't load in Telegram

**Solution:**
- Verify your Vercel URL is accessible (open in browser)
- Check that URL uses HTTPS (required for Telegram)
- Make sure you used the correct URL in BotFather

### ❌ Build fails on Vercel

**Solution:**
- Check build logs in Vercel dashboard
- Ensure all dependencies are in `package.json`
- Verify Node.js version (should be 18+)

### ❌ Environment variables not working

**Solution:**
- Make sure all variables start with `VITE_`
- Redeploy after adding environment variables
- Check Vercel logs for variable errors

---

## Security Checklist

Before going live:

- [ ] Firestore security rules are published (not in test mode)
- [ ] Environment variables are set in Vercel (not in code)
- [ ] `.env.local` is in `.gitignore` (check this!)
- [ ] Firebase project has proper access controls
- [ ] HTTPS is enabled (Vercel does this automatically)

---

## Cost Summary

**Total: $0/month** 🎉

- ✅ **Vercel Hobby Plan:** Free forever
  - Unlimited deployments
  - 100GB bandwidth/month
  - Automatic HTTPS
  
- ✅ **Firebase Spark Plan:** Free forever
  - 1GB Firestore storage
  - 50K reads/day, 20K writes/day
  - 10GB/month bandwidth

Perfect for small multiplayer games!

---

## Next Steps

1. ✅ Test with friends
2. ✅ Monitor Firebase usage in Firebase Console
3. ✅ Check Vercel analytics
4. ✅ Share your bot link!

---

## Quick Reference

- **Vercel Dashboard:** https://vercel.com/dashboard
- **Firebase Console:** https://console.firebase.google.com/
- **BotFather:** https://t.me/BotFather
- **Your Mini App Link:** `https://t.me/your_sea_battle_bot/seabattle`

---

## Support

If you encounter issues:
1. Check browser console for errors
2. Check Vercel build logs
3. Check Firebase Console for errors
4. Verify all environment variables are set correctly

Good luck with your deployment! 🚀

