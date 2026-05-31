# Veer's Youtube Downloader

A small Next.js app that accepts a YouTube video URL and streams an MP4 download through a Vercel API route.

Use this only for videos you own, videos that are licensed for download, or videos you have permission to save.

## Local setup

1. Install Node.js 20 or newer.
2. Install dependencies:

   ```bash
   npm install
   ```

3. Start the development server:

   ```bash
   npm run dev
   ```

4. Open [http://localhost:3000](http://localhost:3000).

## Deploy to Vercel

### Option 1: Vercel dashboard

1. Push this project to GitHub, GitLab, or Bitbucket.
2. In Vercel, choose **Add New Project** and import the repo.
3. Keep the framework preset as **Next.js**.
4. Use these defaults:
   - Build command: `npm run build`
   - Install command: `npm install`
   - Output directory: leave blank
5. Click **Deploy**.

### Option 2: Vercel CLI

```bash
npm install -g vercel
vercel login
vercel
vercel --prod
```

The `vercel.json` file sets a longer serverless timeout for the download API route. Very large videos may still exceed Vercel's function duration or bandwidth limits, depending on your Vercel plan.

## Commands

```bash
npm run dev
npm run build
npm start
```

## Notes

- The app downloads the best MP4 format that contains both audio and video.
- Some YouTube videos may be unavailable because of age restrictions, private status, region restrictions, or upstream YouTube changes.
- For production use, consider adding rate limiting to prevent abuse.
