# Deployment Checklist

Use this checklist to ensure everything is set up correctly.

## Pre-Deployment

- [ ] Firebase project created
- [ ] Firestore database enabled
- [ ] Firebase config copied
- [ ] `.env.local` file created with all variables
- [ ] Firestore security rules deployed
- [ ] Local build works: `npm run build`
- [ ] Local preview works: `npm run preview`

## Vercel Deployment

- [ ] Code pushed to GitHub
- [ ] Vercel account created
- [ ] Repository imported to Vercel
- [ ] All environment variables added to Vercel:
  - [ ] `VITE_FIREBASE_API_KEY`
  - [ ] `VITE_FIREBASE_AUTH_DOMAIN`
  - [ ] `VITE_FIREBASE_PROJECT_ID`
  - [ ] `VITE_FIREBASE_STORAGE_BUCKET`
  - [ ] `VITE_FIREBASE_MESSAGING_SENDER_ID`
  - [ ] `VITE_FIREBASE_APP_ID`
- [ ] Build successful on Vercel
- [ ] Deployment URL saved

## Telegram Bot Setup

- [ ] Bot created with BotFather
- [ ] Bot token saved securely
- [ ] Mini App created with `/newapp`
- [ ] Vercel URL added as Web App URL
- [ ] Mini App link received: `https://t.me/your_bot/app`
- [ ] Menu button configured (optional)

## Testing

- [ ] Mini App opens in Telegram
- [ ] Game loads correctly
- [ ] Can create a game
- [ ] Can join a game with link
- [ ] Real-time updates work
- [ ] Ship placement works
- [ ] Battle mode works
- [ ] Win condition works

## Security

- [ ] `.env.local` is in `.gitignore` ✅ (already done)
- [ ] No secrets in code
- [ ] Firestore rules published
- [ ] HTTPS enabled (automatic on Vercel)

## Post-Deployment

- [ ] Tested with friend/another account
- [ ] Shared bot link
- [ ] Monitored Firebase usage
- [ ] Checked Vercel analytics

---

## Quick Commands

```bash
# Build locally
npm run build

# Test production build
npm run preview

# Check git status (make sure .env.local is not tracked)
git status

# Push to GitHub
git add .
git commit -m "Ready for deployment"
git push
```

---

## Important URLs

- **Vercel Dashboard:** https://vercel.com/dashboard
- **Firebase Console:** https://console.firebase.google.com/
- **BotFather:** https://t.me/BotFather
- **Your Mini App:** `https://t.me/your_bot/app`

---

## Need Help?

1. Check `TELEGRAM_SETUP.md` for detailed instructions
2. Check browser console for errors
3. Check Vercel build logs
4. Check Firebase Console for errors

