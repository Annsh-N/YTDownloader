import { NextRequest, NextResponse } from "next/server";
import {
  createDownloadStream,
  getApproximateFileSize,
  getUserFacingErrorMessage,
  getVideoInfo,
  isSupportedYouTubeUrl,
} from "../youtube";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

function cleanFileName(value: string) {
  return value
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 120) || "youtube-video";
}

export async function GET(request: NextRequest) {
  const url = request.nextUrl.searchParams.get("url")?.trim();

  if (!url || !isSupportedYouTubeUrl(url)) {
    return NextResponse.json({ message: "Enter a valid YouTube video URL." }, { status: 400 });
  }

  try {
    const info = await getVideoInfo(url);
    const title = cleanFileName(info.title ?? "youtube-video");
    const approximateFileSize = getApproximateFileSize(info);

    return new NextResponse(createDownloadStream(url), {
      headers: {
        "Content-Type": "video/mp4",
        "Content-Disposition": `attachment; filename="${title}.mp4"`,
        "Cache-Control": "no-store",
        ...(approximateFileSize ? { "X-File-Size-Approx": String(approximateFileSize) } : {}),
      },
    });
  } catch (error) {
    console.error("Download failed:", error);

    return NextResponse.json({ message: getUserFacingErrorMessage(error) }, { status: 500 });
  }
}
