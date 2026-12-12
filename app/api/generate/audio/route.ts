import { NextRequest, NextResponse } from "next/server";

export async function POST(_req: NextRequest) {
  return NextResponse.json({
    success: false,
    error: "Audio generation adapter is not enabled yet. Configure a licensed TTS or audio provider before enabling this feature."
  }, { status: 501 });
}
