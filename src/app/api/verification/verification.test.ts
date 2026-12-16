import assert from "node:assert/strict";
import { afterEach, describe, test } from "node:test";
import { NextRequest } from "next/server";
import { POST } from "./start/route";
import { GET } from "./callback/route";
import { sealVerificationState } from "@/lib/verification";
import { sealSession } from "@/lib/auth";

const originalEnv = {
  BOT_API_URL: process.env.BOT_API_URL,
  BOT_API_SECRET: process.env.BOT_API_SECRET,
  DISCORD_CLIENT_ID: process.env.DISCORD_CLIENT_ID,
  TURNSTILE_SECRET_KEY: process.env.TURNSTILE_SECRET_KEY,
  SESSION_SECRET: process.env.SESSION_SECRET,
};
let restoreFetch: (() => void) | undefined;

afterEach(() => {
  restoreFetch?.();
  restoreFetch = undefined;
  for (const [key, value] of Object.entries(originalEnv)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

function mockFetch(implementation: typeof fetch) {
  const previous = globalThis.fetch;
  globalThis.fetch = implementation;
  restoreFetch = () => {
    globalThis.fetch = previous;
  };
}

function configure() {
  process.env.BOT_API_URL = "http://bot.test";
  delete process.env.BOT_API_SECRET;
  process.env.DISCORD_CLIENT_ID = "test-client";
  process.env.TURNSTILE_SECRET_KEY = "server-only-turnstile-secret";
  process.env.SESSION_SECRET =
    "test-session-secret-with-more-than-32-characters";
}

function verificationRequest(
  body: Record<string, string>,
  origin = "https://samy.test",
) {
  return new NextRequest("https://samy.test/api/verification/start", {
    method: "POST",
    headers: {
      Origin: origin,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
}

describe("website verification flow", () => {
  test("requires a same-origin request before contacting verification services", async () => {
    configure();
    const response = await POST(
      verificationRequest(
        { token: "x".repeat(43), turnstileToken: "challenge" },
        "https://attacker.test",
      ),
    );
    assert.equal(response.status, 403);
  });

  test("requires a successful Turnstile proof before starting Discord login", async () => {
    configure();
    mockFetch(async (input) => {
      if (String(input).includes("/internal/v1/verification/inspect"))
        return Response.json({
          data: {
            guildId: "123456789012345678",
            userId: "234567890123456789",
          },
        });
      return Response.json({ success: false }, { status: 200 });
    });
    const response = await POST(
      verificationRequest({
        token: "x".repeat(43),
        turnstileToken: "invalid-challenge",
      }),
    );
    assert.equal(response.status, 400);
    assert.deepEqual(await response.json(), {
      error: { message: "Cloudflare security check failed; try again" },
    });
  });

  test("starts identify-only OAuth after valid Turnstile and seals the one-time token", async () => {
    configure();
    mockFetch(async (input) => {
      if (String(input).includes("/internal/v1/verification/inspect"))
        return Response.json({
          data: { guildId: "123456789012345678", userId: "234567890123456789" },
        });
      return Response.json({
        success: true,
        hostname: "samy.test",
        action: "member_verification",
      });
    });
    const token = "x".repeat(43);
    const response = await POST(
      verificationRequest({ token, turnstileToken: "valid-challenge" }),
    );
    assert.equal(response.status, 200);
    const body = (await response.json()) as { authorizationUrl: string };
    const authorization = new URL(body.authorizationUrl);
    assert.equal(authorization.searchParams.get("scope"), "identify");
    assert.equal(
      authorization.searchParams.get("redirect_uri"),
      "https://samy.test/api/verification/callback",
    );
    const cookie = response.headers.get("set-cookie") ?? "";
    assert.match(cookie, /samy_verification=/);
    assert.match(cookie, /HttpOnly/);
    assert.match(cookie, /Path=\/api\/verification/);
    assert.doesNotMatch(cookie, new RegExp(token));
  });

  for (const [sessionId, skips] of [
    ["234567890123456789", true],
    ["345678901234567890", false],
  ] as const) {
    test(`${skips ? "skips" : "keeps"} OAuth for a ${skips ? "matching" : "different"} signed-in account`, async () => {
      configure();
      mockFetch(async (input) => {
        const url = String(input);
        if (url.includes("/verification/inspect"))
          return Response.json({ data: { userId: "234567890123456789" } });
        if (url.includes("/verification/complete"))
          return Response.json({ data: { verified: true } });
        return Response.json({
          success: true,
          hostname: "samy.test",
          action: "member_verification",
        });
      });
      const session = await sealSession({
        user: { id: sessionId, username: "zoom", avatar: null },
        accessToken: "access",
        expiresAt: Date.now() + 60_000,
      });
      const request = verificationRequest({
        token: "x".repeat(43),
        turnstileToken: "valid-challenge",
      });
      request.cookies.set("samy_session", session);
      const body = (await (await POST(request)).json()) as {
        authorizationUrl: string;
      };
      assert.equal(body.authorizationUrl === "/verify?result=success", skips);
    });
  }

  test("rejects a Discord identity that does not match the token owner", async () => {
    configure();
    const state = "random-oauth-state";
    const encrypted = await sealVerificationState({
      token: "x".repeat(43),
      state,
    });
    mockFetch(async (input) => {
      if (String(input).includes("/verification/discord/exchange"))
        return Response.json({
          data: { user: { id: "345678901234567890" } },
        });
      return Response.json(
        { error: { message: "Identity does not match" } },
        { status: 403 },
      );
    });
    const response = await GET(
      new NextRequest(
        `https://samy.test/api/verification/callback?code=oauth-code&state=${state}`,
        {
          headers: { Cookie: `samy_verification=${encrypted}` },
        },
      ),
    );
    assert.equal(
      response.headers.get("location"),
      "https://samy.test/verify?result=account",
    );
  });
});
