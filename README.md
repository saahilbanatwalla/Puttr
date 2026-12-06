# Puttr: golf swing coach

Film your swing face-on with your phone. Puttr tracks your body with Google's MediaPipe pose model (it runs in your browser), scores your setup, backswing, downswing and finish, and saves every swing on your phone.

- **Pick up where you left off:** the Analyse screen shows your latest swing (or the latest for a chosen club) and the tips to remember, which is handy after a break.
- **Practice plan:** no schedule. Puttr picks your 3 weakest areas per club and lists drills to tick off whenever you practise. Ticks reset when your focus areas change.
- **Lies:** a quick guide for fairway, rough, greenside bunker, uphill and downhill shots.
- **Sourced:** every ideal range, drill and lie tip links to the published coaching article it comes from (see `lib/sources.ts`).

- **Free to run:** no database, no API keys, no paid services. Everything runs in the browser.
- **Private:** videos and results stay on the phone that recorded them (in the browser's IndexedDB storage).
- **Installable:** add it to your home screen and it opens like a normal app.

## Design
"Night Range": floodlit fairway greens with mown stripes, white cards for reading, electric lime `#C8F94A` for the main action and scores, sky cyan `#6FE3F0` for data, amber `#FF8A3D` for things to work on, set in Space Grotesk. All colours are CSS variables in `app/globals.css`. A bottom tab bar (Analyse, My swings, Plan, Lies) keeps everything within thumb reach.

## What it measures (face-on view)

| Setup | Backswing | Downswing | Finish |
|---|---|---|---|
| Stance width · Shoulder tilt · Spine tilt · Weight centre | Tempo · Shoulder turn · Hip turn · X-factor · Hip sway · Lead arm · Arc width | Head movement · Weight shift at impact | Finish balance |

It also estimates hand speed and club speed, using your height as the calibration.

## Deploy to Vercel (free, about 10 minutes)

You need free accounts at **github.com** and **vercel.com**. Sign up for Vercel with your GitHub account.

1. **Unzip** `puttr.zip` on your computer.
2. **Create a GitHub repo:** on GitHub click **+ → New repository**, name it `puttr`, choose Public or Private, and click **Create repository** without adding a README.
3. **Upload the code:** on the new repo's page click **uploading an existing file**. Drag in *everything inside* the unzipped `puttr` folder (`app`, `components`, `lib`, `public`, `scripts`, `package.json` and the rest; you need the folder's contents, not the folder itself). Click **Commit changes**.
   - Hidden files like `.gitignore` may not show in your file browser. That's fine.
4. **Import into Vercel:** go to vercel.com → **Add New… → Project** → find `puttr` → **Import**. Leave all settings as they are (Vercel detects Next.js) → **Deploy**.
5. After about a minute you get a free address like `https://puttr-yourname.vercel.app`. Open it on your phone.
6. **Install it:** iPhone (Safari): **Share → Add to Home Screen**. Android (Chrome): **⋮ → Install app**.

From now on, every change you commit to the GitHub repo redeploys automatically.

### Alternative: the command line
```bash
npm install
npx vercel        # first time: log in and accept the defaults
npx vercel --prod
```

## Run it on your computer
```bash
npm install
npm run dev       # open http://localhost:3000
```
The camera works on `localhost` and on the HTTPS Vercel address. It won't work over plain `http://` on your local network, so test on your phone using the Vercel link.

## How to film
- Phone at hip height, 3–4 m in front of you, facing your chest (face-on).
- Whole body in the frame, with room above your head for your hands.
- Start still at address, and keep filming until you hold your finish.
- Use good light. Slow-mo (120/240 fps) from your camera app gives the most accurate tempo and speed. Choose the matching **Video speed** option before analysing.

## Project structure
```
app/                 pages: / (analyse), /library, /swing?id=…, /plan, manifest
components/          Analyse, Replay (video + overlay), Results, Library, ProgressChart (Recharts), PlanView, Nav
lib/metrics.ts       swing maths: key positions, the 14 metrics, ideal ranges, coaching tips
lib/plan.ts          drill library + per-club practice plan
lib/lies.ts          lie guide content
lib/sources.ts       every coaching source used, with links
lib/pose.ts          MediaPipe pose detection over the video
lib/db.ts            on-phone storage (IndexedDB) + profile
public/sw.js         service worker (offline app shell, caches the pose model)
scripts/copy-wasm.mjs  copies MediaPipe's engine files into /public on install
```

## Limits to know
- The analysis uses a flat 2-D video, so turn angles and speeds are **estimates**. They're best for tracking your own progress over time.
- Swings live on one phone and one browser. Clearing the browser's site data deletes them.
- The first analysis downloads the pose model (about 9 MB). After that it's cached.

## Ideas for later
Cloud sync with login (Neon + Clerk + Vercel Blob), a down-the-line camera view, and side-by-side swing comparison.
