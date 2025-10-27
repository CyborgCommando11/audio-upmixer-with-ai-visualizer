# Audio Upmixer - Deployment Guide

## Quick Deploy Options

### 1. Netlify (Easiest)
1. Go to https://netlify.com
2. Drag the entire audio-upmixer folder to the deploy area
3. Get instant URL: https://your-app-name.netlify.app

### 2. Vercel
1. Go to https://vercel.com
2. Sign up with GitHub
3. Import repository or drag & drop files
4. Deploy automatically

### 3. GitHub Pages
1. Create GitHub repository
2. Upload all files
3. Go to Settings > Pages
4. Select source branch
5. Access at: https://username.github.io/audio-upmixer

### 4. Firebase Hosting
1. Go to https://firebase.google.com
2. Create project
3. Install Firebase CLI
4. Run: firebase init hosting
5. Run: firebase deploy

## Files to Upload
- index.html
- styles.css
- script.js
- package.json
- README.md

## Important Notes
- The app uses external CDN for FFmpeg (no server needed)
- Works in any modern browser
- No backend required
- All processing happens client-side

## Testing Locally
Current local URL: http://localhost:8000
