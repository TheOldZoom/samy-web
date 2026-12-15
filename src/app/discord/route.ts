import { NextResponse } from "next/server";
export async function GET() {
  const url = process.env.NEXT_PUBLIC_SUPPORT_URL;
  return url
    ? NextResponse.redirect(url)
    : NextResponse.redirect("https://github.com/TheOldZoom/samy/issues");
}
