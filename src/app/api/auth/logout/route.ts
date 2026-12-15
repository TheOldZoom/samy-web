import { requestOrigin } from "@/lib/request-origin";
import { NextRequest, NextResponse } from "next/server";
export async function POST(request: NextRequest) {
  const response = NextResponse.redirect(
    new URL("/", requestOrigin(request)),
    303,
  );
  response.cookies.delete("samy_session");
  return response;
}
