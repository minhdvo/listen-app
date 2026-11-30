# My YouTube Music Library

A small browser app that stores song names and YouTube URLs in localStorage and plays them through the official YouTube IFrame Player API.

## Run locally

YouTube embeds work best from an HTTP origin, not by double-clicking `index.html`.

### Python
```bash
python3 -m http.server 8080
```
Then open http://localhost:8080

### Node.js
```bash
npx serve .
```

## Deploy
Upload these files to GitHub Pages, Cloudflare Pages, Netlify, or Vercel as a static site.

## Data
Songs remain in the current browser's localStorage. Clearing site data removes them. No backend or API key is required.

Use **Import JSON** and select `songs.json` to add the included examples, even when opening the HTML file directly. Import adds entries without replacing the existing library and skips exact duplicate URLs. JSON files must contain an array of objects with `name` and `url` strings.

Use **Export JSON** to download the current library. Changes are saved in browser storage, not automatically written back to the JSON file; export again to keep a file backup. An exported file can be imported later.

## Important
This app uses the visible official YouTube embedded player. It does not extract, download, or proxy audio. Opening the HTML file directly can cause YouTube error 153; use an HTTP server as described above for playback. Some videos may block embedding. Browser autoplay rules may require a user click before playback.
