# 🎵 iPad Music Cover Flow Clone

A beautiful music player with an iPad-style cover flow interface, featuring YouTube video playback and album art from iTunes API.

![Music Cover Flow](https://img.shields.io/badge/React-18.2.0-blue) ![TypeScript](https://img.shields.io/badge/TypeScript-5.0.2-blue) ![Vite](https://img.shields.io/badge/Vite-4.4.5-purple)

## ✨ Features

- 🎨 **3D Cover Flow Interface** - Smooth, interactive album carousel inspired by iPad
- 🎵 **YouTube Integration** - Play music videos directly in the app
- 🎨 **Dynamic Album Covers** - Fetches high-quality artwork from iTunes API
- 🔍 **Artist Search** - Search through 50+ trending songs
- 📱 **Responsive Design** - Works on desktop and mobile
- ⚡ **Fast Performance** - Built with Vite for lightning-fast development and builds

## 🚀 Getting Started

### Prerequisites

- Node.js (v16 or higher)
- npm or yarn

### Installation

1. Clone the repository:
```bash
git clone https://github.com/YOUR_USERNAME/music-coverflow.git
cd music-coverflow
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env` file in the root directory and add your YouTube API key:
```env
VITE_YOUTUBE_API_KEY=your_youtube_api_key_here
```

4. Start the development server:
```bash
npm run dev
```

5. Open [http://localhost:3000](http://localhost:3000) in your browser

## 🛠️ Build for Production

```bash
npm run build
npm run preview
```

## 📦 Project Structure

```
music-coverflow/
├── components/          # React components
│   ├── CoverFlow.tsx   # 3D album carousel
│   ├── Player.tsx      # YouTube player
│   ├── SearchBar.tsx   # Search functionality
│   └── ui/             # Reusable UI components
├── data/               # Static song database
├── hooks/              # Custom React hooks
├── services/           # API services (iTunes, YouTube)
├── styles/             # Global styles and Tailwind config
└── types/              # TypeScript type definitions
```

## 🎮 Usage

1. **Browse Music** - Scroll through the cover flow to see album artwork
2. **Select a Song** - Click on any album cover to play
3. **Search Artists** - Use the search bar to find specific artists
4. **Control Playback** - Use the play/pause button to control music

## 🌐 Deployment

### Deploy to GitHub Pages

1. Update `vite.config.ts` to set the base path:
```typescript
export default defineConfig({
  base: '/music-coverflow/',
  // ... other config
});
```

2. Install gh-pages:
```bash
npm install --save-dev gh-pages
```

3. Add deploy scripts to `package.json`:
```json
"scripts": {
  "deploy": "npm run build && gh-pages -d dist"
}
```

4. Deploy:
```bash
npm run deploy
```

### Deploy to Vercel

1. Install Vercel CLI:
```bash
npm install -g vercel
```

2. Deploy:
```bash
vercel
```

### Deploy to Netlify

1. Build the project:
```bash
npm run build
```

2. Drag and drop the `dist` folder to [Netlify Drop](https://app.netlify.com/drop)

Or use Netlify CLI:
```bash
npm install -g netlify-cli
netlify deploy --prod --dir=dist
```

## 🔑 API Keys

This project uses:
- **iTunes API** - No key required (public API)
- **YouTube IFrame Player API** - No key required for video embedding

## 📝 License

MIT License - feel free to use this project for your own purposes!

## 🤝 Contributing

Contributions, issues, and feature requests are welcome!

## 🙏 Acknowledgments

- Inspired by the classic iPad Cover Flow interface
- Album artwork provided by iTunes API
- Music playback powered by YouTube

---

Made with ❤️ by [Your Name]
