# Home A Way

A small, mobile-first web app with no sign-in, no cookies, and no analytics.

## Files

- `content.json`: all editable words, links, articles, clips, button labels and footer lines. Owners edit this file only.
- `public/clips/`: weekly audio files, named to match `audioFile` in `content.json` (for example `week-01.mp3`).
- `api/guide.js`: the server function behind the "tell us in your own words" box. It holds the AI key.
- `index.html`, `styles.css`, `app.js`: the front end.
- `vercel.json`: maps `/clips/` to `public/clips/`.

## Deploy on Vercel

1. Push this folder to a GitHub repository and import it into Vercel. No build settings are needed.
2. In the project settings, add an environment variable named `ANTHROPIC_API_KEY`. Redeploy after adding it.
3. Add a rate limit for `/api/guide` using Vercel's rate limiting (Firewall). A limit of around 10 requests per minute per visitor is a reasonable start. Menu names change, so follow Vercel's current rate limiting docs, and check what your plan allows.
4. Upload the first clip to `public/clips/week-01.mp3`, and replace the `[OWNER: ...]` fields in `content.json`.

## Before launch

- Check the local 211 listing for your area. Coverage and text options vary by region.
- Check each article summary and study type against the paper itself. These were supplied as written.
- Play the first clip and check that it matches the transcript.
- The code does not log typed text. Vercel keeps its own request logs according to your plan, so check the log retention setting.
- The crisis check in `api/guide.js` is a keyword backstop. It is not a full safety system, so review it from time to time.

## Local testing

Run `npx vercel dev`. For the routing box, put `ANTHROPIC_API_KEY=...` in a `.env.local` file. Do not commit that file.



