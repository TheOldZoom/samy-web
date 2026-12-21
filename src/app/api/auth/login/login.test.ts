import assert from "node:assert/strict";
import { test } from "node:test";
import { NextRequest } from "next/server";
import { GET } from "./route";

test("the shared Discord sign-in requests command permission updates", async () => {
  const previous = process.env.DISCORD_CLIENT_ID;
  process.env.DISCORD_CLIENT_ID = "560000000000000001";
  try {
    const response = await GET(
      new NextRequest("http://localhost:3000/api/auth/login"),
    );
    const authorization = new URL(response.headers.get("location")!);
    assert.equal(authorization.origin, "https://discord.com");
    assert.equal(
      authorization.searchParams.get("redirect_uri"),
      "http://localhost:3000/api/auth/callback",
    );
    assert.deepEqual(authorization.searchParams.get("scope")?.split(" "), [
      "identify",
      "guilds",
      "applications.commands.permissions.update",
    ]);
    assert.equal(
      authorization.searchParams.get("state"),
      response.cookies.get("samy_oauth_state")?.value,
    );
  } finally {
    if (previous === undefined) delete process.env.DISCORD_CLIENT_ID;
    else process.env.DISCORD_CLIENT_ID = previous;
  }
});
