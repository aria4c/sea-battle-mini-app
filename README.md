# Sea Battle Telegram Mini App

A multiplayer Sea Battle (Battleship) game for Telegram Mini Apps with real-time synchronization using Firebase.

## Features

- ✅ Real-time multiplayer gameplay
- ✅ Ukrainian UI
- ✅ Touch-friendly drag & drop ship placement
- ✅ Real ship set: 4x1, 3x2, 2x3, 1x4
- ✅ 1-cell gap rule (including diagonals)
- ✅ Auto-switching battle views based on turn
- ✅ Telegram WebApp integration

## Tech Stack

- **Frontend**: React + Vite
- **Backend**: Firebase Firestore
- **Deployment**: Vercel (frontend) + Firebase (backend)
- **UI**: Tailwind CSS + shadcn/ui components
- **Animations**: Framer Motion

## Setup Instructions

### 1. Clone and Install

```bash
npm install
```

### 2. Firebase Setup

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Create a new project
3. Enable Firestore Database (start in test mode)
4. Go to Project Settings > General
5. Copy your Firebase config
6. Create `.env.local` file:

```env
VITE_FIREBASE_API_KEY=your-api-key
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789
VITE_FIREBASE_APP_ID=1:123456789:web:abcdef
```

7. Deploy Firestore security rules:
```bash
firebase deploy --only firestore:rules
```

Or copy the contents of `firestore.rules` to Firebase Console > Firestore Database > Rules

### 3. Local Development

```bash
npm run dev
```

### 4. Build for Production

```bash
npm run build
```

## Deployment

### Frontend (Vercel) - FREE FOREVER

1. Push your code to GitHub
2. Go to [Vercel](https://vercel.com)
3. Import your GitHub repository
4. Add environment variables (same as `.env.local`)
5. Deploy!

Vercel will automatically:
- Build your app
- Deploy on every push
- Provide HTTPS
- Give you a URL like `your-app.vercel.app`

### Backend (Firebase) - FREE FOREVER

Firebase Spark Plan includes:
- 1GB Firestore storage
- 50K reads/day, 20K writes/day
- 10GB/month bandwidth

Perfect for small multiplayer games!

### Telegram Bot Setup (Optional)

1. Create a bot via [@BotFather](https://t.me/BotFather)
2. Use `/newapp` command
3. Set your Vercel URL as the Web App URL
4. Share the bot link with friends!

## Project Structure

```
├── src/
│   ├── components/
│   │   └── ui/          # shadcn/ui components
│   ├── hooks/
│   │   ├── useGameState.js    # Firebase game state hook
│   │   └── useTelegram.js     # Telegram WebApp hook
│   ├── lib/
│   │   ├── firebase.js        # Firebase initialization
│   │   └── utils.js           # Utility functions
│   ├── services/
│   │   └── gameService.js     # Game logic & Firebase operations
│   ├── App.jsx                # Main app component
│   ├── main.jsx               # Entry point
│   └── index.css              # Global styles
├── firestore.rules            # Firestore security rules
├── vercel.json                # Vercel configuration
└── package.json
```

## How It Works

1. **Game Creation**: Player creates a game → Firebase document created with game code
2. **Joining**: Second player joins using game code → Updates Firebase document
3. **Ship Placement**: Ships synced to Firebase in real-time
4. **Battle**: Shots synced via Firebase → Real-time updates for both players
5. **Win Condition**: Detected in Firebase → Both players see result

## Environment Variables

All Firebase config variables must be prefixed with `VITE_` for Vite to expose them to the client.

## Free Tier Limits

### Vercel Hobby Plan
- ✅ Unlimited deployments
- ✅ 100GB bandwidth/month
- ✅ Automatic HTTPS
- ✅ No credit card required

### Firebase Spark Plan
- ✅ 1GB Firestore storage
- ✅ 50K reads/day, 20K writes/day
- ✅ 10GB/month bandwidth

## Troubleshooting

### Firebase connection errors
- Check that `.env.local` has all required variables
- Verify Firestore is enabled in Firebase Console
- Check Firestore security rules

### Build errors
- Run `npm install` to ensure all dependencies are installed
- Check Node.js version (should be 18+)

### Deployment issues
- Make sure environment variables are set in Vercel
- Check build logs in Vercel dashboard

## License

MIT

