import { requestOrigin } from "@/lib/request-origin";
import { NextRequest, NextResponse } from "next/server";
import { botPrivate } from "@/lib/bot";
export async function POST(request: NextRequest) {
  if (request.headers.get("origin") !== requestOrigin(request))
    return NextResponse.json(
      { error: { message: "Invalid request origin" } },
      { status: 403 },
    );
  const { script } = await request.json();
  if (typeof script !== "string" || script.length > 16000)
    return NextResponse.json(
      { error: { message: "Script is too long" } },
      { status: 400 },
    );
  const result = await botPrivate("messages/preview", {
    method: "POST",
    body: JSON.stringify({ script }),
  });
  return NextResponse.json(result.body, { status: result.status });
}
