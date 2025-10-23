# API Architecture - iPod Cover Flow App

## 📡 Complete API Integration Flow

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                                 USER INTERFACE                               │
│                                   App.tsx                                    │
└─────────────────────────────────────┬───────────────────────────────────────┘
                                      │
                                      ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                              HOOKS LAYER                                     │
│                                                                              │
│  ┌────────────────────────────────────────────────────────────────────┐    │
│  │  useFastAlbumCovers.ts                                              │    │
│  │  • Manages album cover loading with priority queue                  │    │
│  │  • Preloads 4 songs around center index                            │    │
│  │  • Returns: getCover(), isLoading(), loadingProgress               │    │
│  └────────────────────────────────┬───────────────────────────────────┘    │
│                                   │                                         │
└───────────────────────────────────┼─────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                            SERVICES LAYER                                    │
│                                                                              │
│  ┌────────────────────────────────────────────────────────────────────┐    │
│  │  fastItunesService.ts  (PRIMARY - CURRENTLY ACTIVE)                 │    │
│  │  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━  │    │
│  │  • ONLY source for album covers (no fallbacks)                      │    │
│  │  • Batch loading with controlled concurrency                        │    │
│  │  • Returns high-quality 600x600 artwork or null                     │    │
│  │                                                                      │    │
│  │  Methods:                                                           │    │
│  │  ✓ getAlbumCover(artist, track) → string | null                   │    │
│  │  ✓ loadCoversBatch(requests[], maxConcurrent) → Map               │    │
│  │  ✓ clearCache() → void                                             │    │
│  └────────────────────────────────┬───────────────────────────────────┘    │
│                                   │                                         │
│  ┌────────────────────────────────┼───────────────────────────────────┐    │
│  │  itunesApiService.ts  (LEGACY - NOT USED)                          │    │
│  │  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━  │    │
│  │  • Has fallback artwork generation (unused)                        │    │
│  │  • More complex matching algorithm                                 │    │
│  └────────────────────────────────┼───────────────────────────────────┘    │
│                                   │                                         │
│  ┌────────────────────────────────┼───────────────────────────────────┐    │
│  │  audioDbService.ts  (LEGACY - NOT USED)                            │    │
│  │  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━  │    │
│  │  • Multi-strategy search (unused)                                  │    │
│  │  • Placeholder generation (unused)                                 │    │
│  └────────────────────────────────┼───────────────────────────────────┘    │
│                                   │                                         │
└───────────────────────────────────┼─────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                          EXTERNAL API                                        │
│                                                                              │
│  ┌────────────────────────────────────────────────────────────────────┐    │
│  │  iTunes Search API                                                  │    │
│  │  https://itunes.apple.com/search                                   │    │
│  │  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━  │    │
│  │  • Free, no API key required                                       │    │
│  │  • Returns album artwork URLs                                      │    │
│  │  • Upgraded from 100x100 to 600x600                                │    │
│  │                                                                      │    │
│  │  Request:                                                           │    │
│  │  GET /search?term={artist}+{track}&media=music&entity=song&limit=3│    │
│  │                                                                      │    │
│  │  Response:                                                          │    │
│  │  {                                                                  │    │
│  │    "results": [{                                                    │    │
│  │      "trackName": "Song Name",                                      │    │
│  │      "artistName": "Artist Name",                                   │    │
│  │      "artworkUrl100": "https://...100x100bb.jpg"                   │    │
│  │    }]                                                               │    │
│  │  }                                                                  │    │
│  └────────────────────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────────────────┘
```

## 🔄 Data Flow Example

### When a user opens the app:

```
1. App.tsx renders
   └─> Loads songs from localAlbumService (instant, no API)
   
2. Songs loaded with metadata (artist, title, youtubeId)
   └─> Sets middle song as selected
   
3. useFastAlbumCovers hook activated
   ├─> Identifies center index (middle song)
   ├─> Creates priority queue:
   │   • Song 25 (center) - PRIORITY 1
   │   • Song 24, 26 (±1) - PRIORITY 2
   │   • Song 23, 27 (±2) - PRIORITY 3
   │   • Song 22, 28 (±3) - PRIORITY 4
   │   • Song 21, 29 (±4) - PRIORITY 5
   └─> Calls fastItunesService for each song
   
4. fastItunesService.getAlbumCover(artist, track)
   ├─> Check cache (Map<string, string>)
   ├─> If cached: return immediately
   └─> If not cached:
       ├─> Clean search terms (remove special chars)
       ├─> Encode URI: "artist track"
       ├─> Call iTunes API
       ├─> GET https://itunes.apple.com/search?term=...
       ├─> Parse JSON response
       ├─> Extract artworkUrl100
       ├─> Upgrade to 600x600: .replace('100x100bb', '600x600bb')
       ├─> Cache result
       └─> Return URL or null
   
5. Hook updates state
   ├─> loadedCovers Map updated
   ├─> Component re-renders with new cover
   └─> CoverFlow.tsx displays image

6. Background loading continues
   └─> Remaining 42 songs loaded in batches of 3
       └─> 200ms delay between batches
```

## 🎯 Current Active API Stack

### ✅ ACTIVE (In Use):

1. **fastItunesService.ts** → iTunes Search API
   - Direct, simple, NO fallbacks
   - Only returns iTunes URLs or null
   - Used by: `useFastAlbumCovers.ts`

2. **localAlbumService.ts** → Local database
   - Instant song metadata (no API calls)
   - Contains: artist, title, album, year, youtubeId
   - Used by: `App.tsx`

3. **YouTube IFrame API**
   - Player.tsx for audio playback
   - SimpleBackgroundVideo.tsx for visual background
   - No searching, only embedding by videoId

### ❌ INACTIVE (Not Used):

1. **itunesApiService.ts** - Has fallback generation, not imported
2. **audioDbService.ts** - Legacy multi-API service, not imported
3. **useLazyAlbumCovers.ts** - Alternative hook, not used
4. **useProgressiveAlbumCovers.ts** - Alternative hook, not used

## 📊 API Request Flow Chart

```
User Action          Hook                  Service               External API
═══════════         ═══════               ════════              ════════════

[Open App]
    │
    │               [useFastAlbum         
    │                Covers Init]
    │                    │
    │                    ├─> [Priority Queue]
    │                    │   • Center: Song 25
    │                    │   • Ring 1: Songs 24,26
    │                    │   • Ring 2: Songs 23,27
    │                    │   • Ring 3: Songs 22,28
    │                    │   • Ring 4: Songs 21,29
    │                    │
    │                    ├─> Call Service ──> [fastItunes        ──> [iTunes API]
    │                    │                      Service]              GET /search
    │                    │                          │                     │
    │                    │                      [Cache Check]            │
    │                    │                          │                     │
    │                    │   <────── Hit ──────────┤                     │
    │                    │                          │                     │
    │                    │                      Miss│                     │
    │                    │                          └──> Fetch ──────────>│
    │                    │                                                │
    │                    │   <────────────────── 600x600 URL ────────────┘
    │                    │                          │
    │                    │   <────── Update ───────┤
    │   <── Re-render ──┤
    │
[Display Cover]


[Scroll Carousel]
    │
    │               [Center Index
    │                Changes]
    │                    │
    │                    ├─> [New Priority Queue]
    │                    │
    │                    ├─> Load Around ──────> [Batch Load]    ──> [iTunes API]
    │                    │   New Center              3 at a time      Multiple
    │                    │                           200ms delay      Requests
    │                    │
    │   <── Update ─────┤
    │
[Show New Covers]


[Select Song]
    │
    │               [Player Component]
    │                    │
    │                    ├─> YouTube API ────────────────────────> [YouTube IFrame]
    │                    │   (No search, direct embed)               Embed Player
    │                    │
    │   <── Audio ──────┤
    │
[Music Plays]
```

## 🔧 API Configuration

### iTunes Search API

```typescript
// Endpoint
const baseURL = 'https://itunes.apple.com/search';

// Parameters
{
  term: string,        // "artist track" (cleaned)
  media: 'music',
  entity: 'song',
  limit: 3             // Small limit for speed
}

// Response Structure
interface iTunesSearchResult {
  results: [{
    trackId: number,
    artistName: string,
    trackName: string,
    artworkUrl100: string  // Upgraded to 600x600
  }]
}

// Rate Limiting
- No official limit
- We implement: 3 concurrent requests max
- 50ms delay between priority loads
- 200ms delay between background batches
```

### YouTube IFrame API

```typescript
// Loaded via script tag
src: 'https://www.youtube.com/iframe_api'

// Player Configuration
{
  videoId: string,     // From Song.youtubeId
  playerVars: {
    autoplay: 1,
    mute: 0,           // Audio player (unmuted)
    controls: 0,
    loop: 1
  }
}

// Background Video
{
  autoplay: 1,
  mute: 1,             // Muted background
  controls: 0,
  loop: 1
}
```

## 🎨 No Fallback Policy

**IMPORTANT:** The app uses NO fallback images.

```typescript
// What happens when iTunes API returns no cover:

1. getCover(song) → returns null
2. CoverFlow.tsx renders:
   - IF cover exists: <img src={cover} />
   - IF no cover: Loading spinner or music icon placeholder
3. Reflection: Only renders if cover exists
4. NO generic placeholder images
5. NO SVG fallbacks
6. NO data:image URLs
```

## 📈 Performance Metrics

### Album Cover Loading:
- **Cache Hit**: < 1ms (instant)
- **API Call**: 100-500ms per request
- **Batch of 3**: ~150ms (parallel)
- **Full 50 songs**: ~5-8 seconds (background)

### Priority Loading Strategy:
```
Time    Action                           Covers Loaded
────    ──────                           ─────────────
0ms     App starts                       0/50
100ms   Center song loaded               1/50 (2%)
250ms   ±1 songs loaded                  3/50 (6%)
400ms   ±2 songs loaded                  5/50 (10%)
550ms   ±3 songs loaded                  7/50 (14%)
700ms   ±4 songs loaded                  9/50 (18%)
1000ms  Background batch 1               12/50 (24%)
1200ms  Background batch 2               15/50 (30%)
...
8000ms  All songs loaded                 50/50 (100%)
```

## 🔍 API Error Handling

```typescript
// fastItunesService error handling:

try {
  const response = await fetch(url);
  if (!response.ok) return null;  // API error → return null
  
  const data = await response.json();
  if (!data.results.length) return null;  // No results → return null
  
  return artwork;
} catch (error) {
  console.error(error);
  return null;  // Network error → return null
}

// Hook error handling:

try {
  const cover = await service.getAlbumCover(artist, title);
  if (cover) {
    setLoadedCovers(prev => new Map([...prev, [key, cover]]));
  }
  // If null, don't add to Map → component shows placeholder
} finally {
  setAttemptedLoads(prev => new Set([...prev, key]));
  // Always mark as attempted for progress tracking
}
```

## 🎯 Summary

### API Line (Simplified):

```
App.tsx 
  ↓
useFastAlbumCovers
  ↓
fastItunesService
  ↓
iTunes Search API (https://itunes.apple.com/search)
  ↓
Returns: 600x600 album artwork URL or null
  ↓
CoverFlow.tsx renders image or placeholder
```

### Key Points:

1. **Single API**: Only iTunes Search API for covers
2. **No Fallbacks**: Returns null if not found
3. **Smart Loading**: Priority-based with caching
4. **No API Key**: iTunes API is free
5. **High Quality**: 600x600 album artwork
6. **Fast**: Cached results, parallel batching
7. **Clean**: No placeholder generation, pure API-driven
