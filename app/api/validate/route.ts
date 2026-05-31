import { NextRequest, NextResponse } from "next/server";
import { getUserFacingErrorMessage, getVideoInfo, isSupportedYouTubeUrl } from "../youtube";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const url = request.nextUrl.searchParams.get("url")?.trim();

  if (!url || !isSupportedYouTubeUrl(url)) {
    return NextResponse.json(
      { ok: false, message: "Enter a valid YouTube video URL." },
      { status: 400 },
    );
  }

  try {
    await getVideoInfo(url);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Validation failed:", error);

    return NextResponse.json(
      { ok: false, message: getUserFacingErrorMessage(error) },
      { status: 422 },
    );
  }
}
