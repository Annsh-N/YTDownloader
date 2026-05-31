"use client";

import { Download, Link2, ShieldCheck, Video } from "lucide-react";
import { FormEvent, useMemo, useState } from "react";

type Status = "idle" | "checking" | "downloading" | "ready" | "error";

function getFileNameFromDisposition(value: string | null) {
  const fallback = "youtube-video.mp4";

  if (!value) {
    return fallback;
  }

  const match = value.match(/filename="([^"]+)"/i);
  return match?.[1] || fallback;
}

export default function Home() {
  const [url, setUrl] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [message, setMessage] = useState("");
  const [progress, setProgress] = useState(0);
  const [hasProgressEstimate, setHasProgressEstimate] = useState(false);

  const downloadUrl = useMemo(() => {
    const trimmed = url.trim();
    return trimmed ? `/api/download?url=${encodeURIComponent(trimmed)}` : "";
  }, [url]);

  const isBusy = status === "checking" || status === "downloading";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = url.trim();

    if (!trimmed) {
      setStatus("error");
      setMessage("Paste a YouTube URL first.");
      return;
    }

    setStatus("checking");
    setProgress(0);
    setHasProgressEstimate(false);
    setMessage("Preparing your download...");

    try {
      const response = await fetch(`/api/validate?url=${encodeURIComponent(trimmed)}`);
      const result = (await response.json()) as { ok: boolean; message?: string };

      if (!response.ok || !result.ok) {
        setStatus("error");
        setMessage(result.message ?? "That URL could not be prepared.");
        return;
      }

      setStatus("downloading");
      setMessage("Downloading MP4...");

      const downloadResponse = await fetch(downloadUrl);

      if (!downloadResponse.ok) {
        const error = (await downloadResponse.json().catch(() => null)) as { message?: string } | null;
        setStatus("error");
        setMessage(error?.message ?? "The MP4 could not be downloaded.");
        return;
      }

      if (!downloadResponse.body) {
        setStatus("error");
        setMessage("The server did not return a downloadable file.");
        return;
      }

      const totalBytes = Number(
        downloadResponse.headers.get("content-length") ||
          downloadResponse.headers.get("x-file-size-approx") ||
          0,
      );
      const canEstimateProgress = Number.isFinite(totalBytes) && totalBytes > 0;
      setHasProgressEstimate(canEstimateProgress);

      const reader = downloadResponse.body.getReader();
      const chunks: BlobPart[] = [];
      let receivedBytes = 0;

      while (true) {
        const { done, value } = await reader.read();

        if (done) {
          break;
        }

        if (value) {
          chunks.push(value.buffer.slice(value.byteOffset, value.byteOffset + value.byteLength));
          receivedBytes += value.length;

          if (canEstimateProgress) {
            setProgress(Math.min(100, Math.round((receivedBytes / totalBytes) * 100)));
          }
        }
      }

      const blob = new Blob(chunks, { type: "video/mp4" });
      const fileName = getFileNameFromDisposition(downloadResponse.headers.get("content-disposition"));
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(objectUrl);

      setProgress(100);
      setHasProgressEstimate(true);
      setStatus("ready");
      setMessage("Download complete.");
    } catch {
      setStatus("error");
      setMessage("The downloader could not reach the server. Try again.");
    }
  }

  return (
    <main className="page">
      <section className="workspace" aria-labelledby="page-title">
        <div className="header">
          <div>
            <p className="eyebrow">MP4 video tool</p>
            <h1 id="page-title">Veer&apos;s Youtube Downloader</h1>
          </div>
          <div className="brand-mark" aria-hidden="true">
            <Video size={32} strokeWidth={2.2} />
          </div>
        </div>

        <form className="download-form" onSubmit={handleSubmit}>
          <label htmlFor="youtube-url">YouTube URL</label>
          <div className="input-row">
            <div className="input-wrap">
              <Link2 size={20} aria-hidden="true" />
              <input
                id="youtube-url"
                name="url"
                type="url"
                placeholder="https://www.youtube.com/watch?v=..."
                value={url}
                onChange={(event) => {
                  setUrl(event.target.value);
                  setStatus("idle");
                  setMessage("");
                  setProgress(0);
                  setHasProgressEstimate(false);
                }}
                autoComplete="url"
              />
            </div>
            <button type="submit" disabled={isBusy}>
              <Download size={19} aria-hidden="true" />
              <span>{isBusy ? "Working" : "Download MP4"}</span>
            </button>
          </div>
        </form>

        {isBusy || status === "ready" ? (
          <div className="progress-wrap" aria-label="Download progress">
            <div className={`progress-track ${hasProgressEstimate ? "" : "indeterminate"}`}>
              <div className="progress-fill" style={{ width: `${progress}%` }} />
            </div>
            <span>{hasProgressEstimate ? `${progress}%` : "Preparing stream"}</span>
          </div>
        ) : null}

        <div className={`status ${status}`} role="status" aria-live="polite">
          {message || "Paste a public video URL you have permission to download."}
        </div>

        <div className="details">
          <div>
            <ShieldCheck size={18} aria-hidden="true" />
            <span>Use only for your own videos, licensed videos, or videos you have permission to save.</span>
          </div>
        </div>
      </section>
    </main>
  );
}
