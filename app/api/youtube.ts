import { execFile, spawn } from "child_process";
import { existsSync, writeFileSync } from "fs";
import os from "os";
import path from "path";
import { Readable } from "stream";

const YT_DLP_FILE = process.env.YOUTUBE_DL_FILENAME || "yt-dlp";
const YT_DLP_PATH =
  process.env.YOUTUBE_DL_PATH || path.join(process.cwd(), "node_modules", "youtube-dl-exec", "bin", YT_DLP_FILE);

const VIDEO_FORMAT =
  "best[ext=mp4][protocol=https][vcodec!=none][acodec!=none]/18/best[ext=mp4][vcodec!=none][acodec!=none]";
const COOKIE_FILE_PATH = path.join(os.tmpdir(), "youtube-cookies.txt");
const DEFAULT_YOUTUBE_EXTRACTOR_ARGS = "youtube:player-client=default,mweb";

type VideoInfo = {
  title?: string;
  filesize?: number | null;
  filesize_approx?: number | null;
  requested_downloads?: Array<{
    filesize?: number | null;
    filesize_approx?: number | null;
  }>;
};

export function isSupportedYouTubeUrl(value: string) {
  try {
    const url = new URL(value);
    const host = url.hostname.replace(/^www\./, "");

    return (
      host === "youtube.com" ||
      host === "m.youtube.com" ||
      host === "music.youtube.com" ||
      host === "youtu.be"
    );
  } catch {
    return false;
  }
}

function getCookieArgs() {
  const cookieFile = process.env.YOUTUBE_COOKIES_FILE;

  if (cookieFile) {
    return ["--cookies", cookieFile];
  }

  const encodedCookies = process.env.YOUTUBE_COOKIES_BASE64;

  if (!encodedCookies) {
    return [];
  }

  if (!existsSync(COOKIE_FILE_PATH)) {
    writeFileSync(COOKIE_FILE_PATH, Buffer.from(encodedCookies, "base64").toString("utf8"), {
      mode: 0o600,
    });
  }

  return ["--cookies", COOKIE_FILE_PATH];
}

function getExtractorArgs() {
  const extractorArgs = [
    process.env.YOUTUBE_EXTRACTOR_ARGS || DEFAULT_YOUTUBE_EXTRACTOR_ARGS,
    process.env.YOUTUBE_POT_PROVIDER_BASE_URL
      ? `youtubepot-bgutilhttp:base_url=${process.env.YOUTUBE_POT_PROVIDER_BASE_URL}`
      : "",
  ].filter(Boolean);

  return extractorArgs.flatMap((value) => ["--extractor-args", value]);
}

function getCommonYtDlpArgs() {
  return [
    "--no-playlist",
    "--no-warnings",
    "--no-check-certificates",
    "--js-runtimes",
    "node",
    ...getExtractorArgs(),
    "--format",
    VIDEO_FORMAT,
    ...getCookieArgs(),
  ];
}

export function getApproximateFileSize(info: VideoInfo) {
  return (
    info.filesize ??
    info.filesize_approx ??
    info.requested_downloads?.[0]?.filesize ??
    info.requested_downloads?.[0]?.filesize_approx ??
    null
  );
}

export function getUserFacingErrorMessage(error: unknown) {
  const message = error instanceof Error ? error.message : String(error);

  if (message.includes("Sign in to confirm") || message.includes("not a bot")) {
    return "YouTube is blocking the processing server. Refresh the YouTube cookies on the VPS, then rebuild and restart the app.";
  }

  if (message.includes("Private video")) {
    return "This video is private. The server can only download videos it has access to.";
  }

  if (message.includes("Video unavailable")) {
    return "This video is unavailable to the server.";
  }

  if (message.includes("No video formats found")) {
    return "YouTube did not return downloadable formats. Check that the VPS cookies are fresh and the PO-token provider is running.";
  }

  return "This video is unavailable or cannot be downloaded by the server.";
}

export function getVideoInfo(url: string) {
  return new Promise<VideoInfo>((resolve, reject) => {
    execFile(
      YT_DLP_PATH,
      [
        url,
        "--dump-single-json",
        "--skip-download",
        ...getCommonYtDlpArgs(),
      ],
      { timeout: 45000, maxBuffer: 20 * 1024 * 1024 },
      (error, stdout, stderr) => {
        if (error) {
          reject(new Error(stderr.trim() || error.message));
          return;
        }

        try {
          resolve(JSON.parse(stdout) as VideoInfo);
        } catch (parseError) {
          reject(parseError);
        }
      },
    );
  });
}

export function createDownloadStream(url: string) {
  const process = spawn(
    YT_DLP_PATH,
    [
      url,
      "--no-progress",
      ...getCommonYtDlpArgs(),
      "--output",
      "-",
    ],
    { stdio: ["ignore", "pipe", "pipe"] },
  );

  process.stderr.on("data", (chunk) => {
    console.error("yt-dlp:", chunk.toString());
  });

  process.on("error", (error) => {
    console.error("yt-dlp failed to start:", error);
  });

  return Readable.toWeb(process.stdout) as BodyInit;
}
