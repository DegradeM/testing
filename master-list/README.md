# Master List

A private, code-gated video library. Search-only browsing — nothing is listed until you search for it. No match, no problem: a request form pops up automatically.

## Access codes

Set in `js/app.js` at the top (`ACCESS_CODES`):

- **User code:** `ML-6PNLE-9N9TP-AAYJI-YNMXQ`
- **Admin code:** `ML-ADMIN-TSXXR-ZXVRX-120HE-C5A7S`

Change these to your own values whenever you like — just edit that one object in `js/app.js`. Keep them long; that's the only thing standing between a stranger and your library, since this is a client-side gate, not real authentication. Anyone who opens the site's source code can read whatever codes you put there.

## Running it

No build step, no server required for basic use:

1. Open `index.html` directly in a browser, **or**
2. Serve the folder with any static file server, e.g.:
   ```
   npx serve .
   ```
   or
   ```
   python3 -m http.server 8000
   ```

To put it on the actual internet, upload this whole folder to any static host — Netlify, Vercel, GitHub Pages, Cloudflare Pages all work by just dragging the folder in.

## How it works

- **Login** — one code field. The admin code unlocks the "Manage" tab; the user code doesn't.
- **Search** — the only way to find anything. There's no browse grid on purpose.
- **No results** — swaps in a request form (pre-filled with your search) so admin can see what's missing.
- **Admin → Manage** — upload titles (Movie or Episode, with season/episode fields for TV) and review/resolve/delete requests.
- **Playback** — click a result to open it in a modal. Plays inline if the URL ends in a video file extension (`.mp4`, `.webm`, etc.); otherwise gives an "Open source" link (handy for YouTube, Vimeo, Drive links).

## Storage

Everything (videos + requests) is saved in the browser's `localStorage`. That means:

- Data persists across reloads on the **same browser**.
- It does **not** sync between devices or browsers — if you and someone else both open the site, you each see your own separate library.

If you want everyone who visits the site to see the same shared library (multiple people, multiple devices), you'll need a real backend (a small database + API) instead of `localStorage`. Happy to build that layer if you want it — just say the word and tell me what you'd want to host it on.

## Uploading actual video files

There's no file upload here — admin adds a title by pasting a **URL** to a video that's already hosted somewhere (S3, a CDN, Google Drive direct-link, YouTube, etc.). If you need real file uploads (drag a file in, it gets stored), that also needs a backend with file storage — let me know and I'll wire it up.
