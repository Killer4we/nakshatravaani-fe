import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import type { AddressInfo } from "node:net";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import type { DecodedIdToken } from "firebase-admin/auth";
import { ApiError, createApiClient } from "../src/lib/api/client";
import { endpoints } from "../src/lib/api/endpoints";
import {
  FirebaseAdminConfigError,
  FirebaseAdminNotConfiguredError,
  getAdminAuth,
  resetAdminAuthForTests,
  resolveAdminCredentialConfig,
} from "../src/lib/firebase/admin";
import {
  deleteKundali,
  generateAnalysis,
  generateChartImage,
  generateDivisionalChart,
  generateDomainReport,
  generateFullReportPdf,
  generateKundali,
  generateMatchingReport,
  getKundaliById,
  getKundaliHistory,
  getSavedDomainReport,
  getSavedDomainReportPdf,
  getSavedMatchingReport,
  listKundalis,
  updateKundali,
} from "../src/lib/server/astro-engine-client";
import {
  authenticateBffRequest,
  BffAuthError,
  type BffAuthVerifier,
} from "../src/lib/server/bff-auth";
import {
  getAstroEngineBaseUrl,
  getOrchestratorBaseUrl,
} from "../src/lib/server/env";
import {
  generateMatchingNarrative,
  generateOrchestratorReport,
  generateReportNarrative,
  getChatSession,
  getMatchingNarrative,
  getReportNarrative,
  listChatSessions,
  regenerateMatchingNarrative,
  regenerateReportNarrative,
  sendChatMessage,
  startChatSession,
  streamChatMessage,
  updateChatSession,
} from "../src/lib/server/orchestrator-client";
import {
  assertSameOriginRequest,
  BffValidationError,
  getCorrelationId,
  parseJsonObject,
} from "../src/lib/server/route-helpers";
import { callUpstreamJson, proxyUpstreamBinary, UpstreamServiceError } from "../src/lib/server/upstream-client";

function makeDecodedToken(uid: string, email?: string): DecodedIdToken {
  return {
    aud: "nakshatravaani-test",
    auth_time: 1_700_000_000,
    exp: 1_900_000_000,
    firebase: { identities: {}, sign_in_provider: "google.com" },
    iat: 1_700_000_000,
    iss: "https://securetoken.google.com/nakshatravaani-test",
    sub: uid,
    uid,
    email,
  };
}

async function startMockServer(
  handler: (req: http.IncomingMessage, res: http.ServerResponse, bodyText: string) => void | Promise<void>,
): Promise<{ url: string; close: () => Promise<void> }> {
  const server = http.createServer((req, res) => {
    const chunks: Buffer[] = [];
    req.on("data", (c: Buffer) => chunks.push(c));
    req.on("end", () => {
      const bodyText = Buffer.concat(chunks).toString("utf-8");
      void Promise.resolve(handler(req, res, bodyText));
    });
  });

  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const addr = server.address() as AddressInfo;
  return {
    url: `http://127.0.0.1:${addr.port}`,
    close: () =>
      new Promise<void>((resolve, reject) => {
        server.close((e) => (e ? reject(e) : resolve()));
        server.closeAllConnections();
      }),
  };
}

test("authenticateBffRequest enforces cookie + ID token parity and never treats cookie as ID token", async () => {
  const verifier: BffAuthVerifier = {
    async verifySessionCookie(cookie) {
      if (cookie === "valid-cookie-alice") return makeDecodedToken("uid-alice", "alice@test.local");
      throw new Error("invalid cookie");
    },
    async verifyIdToken(token) {
      if (token === "valid-token-alice") return makeDecodedToken("uid-alice", "alice@test.local");
      if (token === "valid-token-bob") return makeDecodedToken("uid-bob", "bob@test.local");
      throw new Error("invalid token");
    },
  };

  // 1. Missing session cookie -> 401
  await assert.rejects(
    authenticateBffRequest(
      new Request("http://localhost:3000/api/chat/message", {
        method: "POST",
        headers: { Authorization: "Bearer valid-token-alice" },
      }),
      { getSessionCookie: async () => undefined, verifier },
    ),
    (err: unknown) => err instanceof BffAuthError && err.status === 401 && err.code === "SESSION_MISSING",
  );

  // 2. Missing Bearer token -> 401
  await assert.rejects(
    authenticateBffRequest(new Request("http://localhost:3000/api/chat/message", { method: "POST" }), {
      getSessionCookie: async () => "valid-cookie-alice",
      verifier,
    }),
    (err: unknown) => err instanceof BffAuthError && err.status === 401 && err.code === "TOKEN_MISSING",
  );

  // 3. Session cookie stuffed into Authorization Bearer -> rejected immediately
  await assert.rejects(
    authenticateBffRequest(
      new Request("http://localhost:3000/api/chat/message", {
        method: "POST",
        headers: { Authorization: "Bearer valid-cookie-alice" },
      }),
      { getSessionCookie: async () => "valid-cookie-alice", verifier },
    ),
    (err: unknown) =>
      err instanceof BffAuthError && err.status === 401 && err.code === "COOKIE_AS_TOKEN_FORBIDDEN",
  );

  // 4. Expired/invalid session cookie -> 401
  await assert.rejects(
    authenticateBffRequest(
      new Request("http://localhost:3000/api/chat/message", {
        method: "POST",
        headers: { Authorization: "Bearer valid-token-alice" },
      }),
      { getSessionCookie: async () => "expired-cookie", verifier },
    ),
    (err: unknown) => err instanceof BffAuthError && err.status === 401 && err.code === "SESSION_INVALID",
  );

  // 5. Expired/invalid ID token -> 401
  await assert.rejects(
    authenticateBffRequest(
      new Request("http://localhost:3000/api/chat/message", {
        method: "POST",
        headers: { Authorization: "Bearer expired-token" },
      }),
      { getSessionCookie: async () => "valid-cookie-alice", verifier },
    ),
    (err: unknown) => err instanceof BffAuthError && err.status === 401 && err.code === "TOKEN_INVALID",
  );

  // 6. UID mismatch between session cookie and ID token -> 401
  await assert.rejects(
    authenticateBffRequest(
      new Request("http://localhost:3000/api/chat/message", {
        method: "POST",
        headers: { Authorization: "Bearer valid-token-bob" },
      }),
      { getSessionCookie: async () => "valid-cookie-alice", verifier },
    ),
    (err: unknown) => err instanceof BffAuthError && err.status === 401 && err.code === "IDENTITY_MISMATCH",
  );

  // 7. Missing Firebase Admin config -> 503
  await assert.rejects(
    authenticateBffRequest(
      new Request("http://localhost:3000/api/chat/message", {
        method: "POST",
        headers: { Authorization: "Bearer valid-token-alice" },
      }),
      {
        getSessionCookie: async () => "valid-cookie-alice",
        verifier: {
          async verifySessionCookie() {
            throw new FirebaseAdminNotConfiguredError();
          },
          async verifyIdToken() {
            return makeDecodedToken("uid-alice");
          },
        },
      },
    ),
    (err: unknown) => err instanceof BffAuthError && err.status === 503 && err.code === "AUTH_NOT_CONFIGURED",
  );

  // 8. Matching verified session + ID token -> succeeds
  const identity = await authenticateBffRequest(
    new Request("http://localhost:3000/api/chat/message", {
      method: "POST",
      headers: { Authorization: "Bearer valid-token-alice" },
    }),
    { getSessionCookie: async () => "valid-cookie-alice", verifier },
  );
  assert.deepEqual(identity, {
    uid: "uid-alice",
    email: "alice@test.local",
    idToken: "valid-token-alice",
  });
});

test("Orchestrator BFF client propagates identity securely, streams SSE unbuffered, and enforces timeouts/403", async () => {
  const seenHeaders: Array<Record<string, string | string[] | undefined>> = [];
  const seenBodies: Array<Record<string, unknown>> = [];

  const mockOrchestrator = await startMockServer(async (req, res, bodyText) => {
    seenHeaders.push(req.headers);
    const parsed = bodyText ? (JSON.parse(bodyText) as Record<string, unknown>) : {};
    seenBodies.push(parsed);

    if (req.url === "/api/v1/chat/session/start") {
      if (parsed.session_id === "sess-alice-only" && req.headers.authorization === "Bearer tok-bob") {
        res.writeHead(403, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ detail: "Forbidden: session belongs to another user." }));
        return;
      }
      res.writeHead(201, { "Content-Type": "application/json" });
      res.end(
        JSON.stringify({
          status: "success",
          session: {
            session_id: parsed.session_id,
            user_id: parsed.user_id,
            pinned_snapshot_id: "snap-1",
            snapshot_version: 1,
          },
        }),
      );
      return;
    }

    if (req.url === "/api/v1/chat/message") {
      if (parsed.message === "hang-forever") {
        // Stay open beyond client timeout without responding
        return;
      }
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(
        JSON.stringify({
          status: "success",
          response: "Astro response",
          session_state: "ACTIVE",
          correlation_id: parsed.correlation_id,
        }),
      );
      return;
    }

    if (req.url === "/api/v1/chat/message/stream") {
      res.writeHead(200, {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
      });
      res.write('event: token\ndata: {"text":"Namaste"}\n\n');
      setTimeout(() => {
        res.write('event: done\ndata: {"ok":true}\n\n');
        res.end();
      }, 120);
      return;
    }

    if (req.url === "/api/v1/reports/career") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ status: "success", report_type: "career", content: "# Career" }));
      return;
    }

    res.writeHead(404);
    res.end();
  });

  try {
    const alice = { uid: "uid-alice", email: "alice@test.local", idToken: "tok-alice" };
    const bob = { uid: "uid-bob", email: "bob@test.local", idToken: "tok-bob" };

    // 1. Spoofed user_id in request body is overridden by verified identity.uid, while kundali_id forwards cleanly
    const startRes = await startChatSession(
      alice,
      { session_id: "sess-alice-only", user_id: "uid-victim", kundali_id: "kid-stage24-1" },
      { baseUrl: mockOrchestrator.url, correlationId: "cid-1" },
    );
    assert.equal(startRes.session.user_id, "uid-alice");
    assert.equal(seenBodies[0].user_id, "uid-alice");
    assert.equal(seenBodies[0].kundali_id, "kid-stage24-1");
    assert.equal(seenHeaders[0].authorization, "Bearer tok-alice");
    assert.equal(seenHeaders[0]["x-internal-token"], undefined);
    assert.equal(seenHeaders[0].cookie, undefined);

    // 2. Cross-user 403 returned faithfully
    await assert.rejects(
      startChatSession(
        bob,
        { session_id: "sess-alice-only" },
        { baseUrl: mockOrchestrator.url, correlationId: "cid-2" },
      ),
      (err: unknown) => err instanceof UpstreamServiceError && err.status === 403 && err.code === "UPSTREAM_FORBIDDEN",
    );

    // 3. Unbuffered SSE streaming delivers first chunk immediately before upstream closes
    const sseRes = await streamChatMessage(
      alice,
      { session_id: "sess-alice-only", message: "Hello" },
      { baseUrl: mockOrchestrator.url, correlationId: "cid-sse" },
    );
    assert.equal(sseRes.headers.get("content-type"), "text/event-stream; charset=utf-8");
    const reader = sseRes.body!.getReader();
    const decoder = new TextDecoder();
    const t0 = Date.now();
    const firstRead = await reader.read();
    const elapsedFirstChunk = Date.now() - t0;
    assert.equal(firstRead.done, false);
    assert.match(decoder.decode(firstRead.value), /Namaste/);
    assert.ok(elapsedFirstChunk < 100, `Expected immediate first chunk (<100ms), got ${elapsedFirstChunk}ms`);
    while (!(await reader.read()).done) {
      // drain
    }

    // 4. Orchestrator report allowlist + verified UID enforcement + optional kundali_id
    const repRes = await generateOrchestratorReport(
      alice,
      "career",
      {
        baseUrl: mockOrchestrator.url,
        correlationId: "cid-rep",
      },
      { user_id: "spoof-victim", kundali_id: "kid-stage24-2" },
    );
    assert.equal(repRes.report_type, "career");
    assert.equal(seenBodies.at(-1)?.user_id, "uid-alice");
    assert.equal(seenBodies.at(-1)?.kundali_id, "kid-stage24-2");

    await assert.rejects(
      generateOrchestratorReport(alice, "invalid-type", {
        baseUrl: mockOrchestrator.url,
        correlationId: "cid-rep-bad",
      }),
      (err: unknown) => err instanceof BffValidationError && err.status === 404,
    );

    // 5. Upstream timeout triggers 504 cleanly
    await assert.rejects(
      sendChatMessage(
        alice,
        { session_id: "sess-alice-only", message: "hang-forever" },
        { baseUrl: mockOrchestrator.url, correlationId: "cid-timeout", timeoutMs: 80 },
      ),
      (err: unknown) => err instanceof UpstreamServiceError && err.status === 504 && err.code === "UPSTREAM_TIMEOUT",
    );

    // 6. Client AbortController cancellation triggers 499 cleanly
    const ac = new AbortController();
    setTimeout(() => ac.abort(), 30);
    await assert.rejects(
      sendChatMessage(
        alice,
        { session_id: "sess-alice-only", message: "hang-forever" },
        { baseUrl: mockOrchestrator.url, correlationId: "cid-abort", signal: ac.signal, timeoutMs: 5000 },
      ),
      (err: unknown) => err instanceof UpstreamServiceError && err.status === 499 && err.code === "CLIENT_ABORTED",
    );
  } finally {
    await mockOrchestrator.close();
  }
});

test("Astro Engine BFF client covers permitted routes, blocks predictive/admin routes, and sanitizes 500s", async () => {
  const calledPaths: string[] = [];

  const mockAstro = await startMockServer(async (req, res, bodyText) => {
    calledPaths.push(req.url || "");
    const parsed = bodyText ? (JSON.parse(bodyText) as Record<string, unknown>) : {};

    if (req.url === "/api/generate_kundali") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ meta: { _id: "kid-1" }, planets: {}, houses: {} }));
      return;
    }
    if (req.url === "/api/generate_d9" || req.url === "/api/generate_d60") {
      if (parsed.kundali_id === "kid-alice" && req.headers.authorization === "Bearer tok-bob") {
        res.writeHead(403, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ detail: "Forbidden: you do not have access to this kundali." }));
        return;
      }
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ meta: { kundali_id: parsed.kundali_id }, planets: {}, houses: {} }));
      return;
    }
    if (req.url === "/api/career_report" || req.url === "/api/general_yogas" || req.url === "/api/matching_report") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ meta: {}, overall_score: 78 }));
      return;
    }
    if (req.url === "/api/chart_image") {
      res.writeHead(200, { "Content-Type": "image/svg+xml" });
      res.end("<svg></svg>");
      return;
    }
    if (req.url === "/api/full_report_pdf") {
      res.writeHead(200, {
        "Content-Type": "application/pdf",
        "Content-Disposition": 'attachment; filename="kundali.pdf"',
      });
      res.end("%PDF-1.4");
      return;
    }
    if (req.url === "/api/life_overview") {
      res.writeHead(500, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ detail: "SECRET Traceback mongodb://user:pass@host Bearer abcdefghijklmnopqrstuvwxyz123456" }));
      return;
    }
    res.writeHead(404);
    res.end();
  });

  try {
    const alice = { uid: "uid-alice", idToken: "tok-alice" };
    const bob = { uid: "uid-bob", idToken: "tok-bob" };

    const k = await generateKundali(
      alice,
      { name: "Native", dob: "1990-05-15", time: "14:30", place: "Mumbai, India" },
      { baseUrl: mockAstro.url, correlationId: "c1" },
    );
    assert.equal(k.meta._id, "kid-1");

    await assert.rejects(
      generateKundali(
        alice,
        { name: "Native", dob: "15-05-1990", time: "14:30", place: "Mumbai, India" },
        { baseUrl: mockAstro.url, correlationId: "c1b" },
      ),
      (err: unknown) => err instanceof BffValidationError && err.status === 400,
    );

    await generateDivisionalChart(alice, "d9", { kundali_id: "kid-alice" }, { baseUrl: mockAstro.url, correlationId: "c2" });
    await generateDivisionalChart(alice, "d60", { kundali_id: "kid-alice" }, { baseUrl: mockAstro.url, correlationId: "c3" });

    // Cross-user D9 rejection preserves 403
    await assert.rejects(
      generateDivisionalChart(bob, "d9", { kundali_id: "kid-alice" }, { baseUrl: mockAstro.url, correlationId: "c4" }),
      (err: unknown) => err instanceof UpstreamServiceError && err.status === 403,
    );

    // Non-allowlisted charts / admin routes never touch upstream
    const beforeBlocked = calledPaths.length;
    for (const badChart of ["d99", "../backtest", "backtest"]) {
      await assert.rejects(
        generateDivisionalChart(alice, badChart, { kundali_id: "kid-alice" }, { baseUrl: mockAstro.url, correlationId: "c5" }),
        (err: unknown) => err instanceof BffValidationError && err.status === 404,
      );
    }
    for (const badReport of ["soul_partner_blueprint", "daily_guidance", "backtest", "forecast"]) {
      await assert.rejects(
        generateDomainReport(alice, badReport, { kundali_id: "kid-alice" }, { baseUrl: mockAstro.url, correlationId: "c6" }),
        (err: unknown) => err instanceof BffValidationError && err.status === 404,
      );
    }
    assert.equal(calledPaths.length, beforeBlocked);

    await generateDomainReport(alice, "career", { kundali_id: "kid-alice" }, { baseUrl: mockAstro.url, correlationId: "c7" });
    await generateAnalysis(alice, "general-yogas", { kundali_id: "kid-alice" }, { baseUrl: mockAstro.url, correlationId: "c8" });
    await generateMatchingReport(
      alice,
      { kundali_id_1: "kid-alice", kundali_id_2: "kid-partner" },
      { baseUrl: mockAstro.url, correlationId: "c9" },
    );

    await assert.rejects(
      generateMatchingReport(
        alice,
        { kundali_id_1: "kid-alice", kundali_id_2: "kid-alice" },
        { baseUrl: mockAstro.url, correlationId: "c10" },
      ),
      (err: unknown) => err instanceof BffValidationError && err.status === 400,
    );

    const svgRes = await generateChartImage(
      alice,
      { kundali_id: "kid-alice", style: "south_indian" },
      { baseUrl: mockAstro.url, correlationId: "c11" },
    );
    assert.equal(svgRes.headers.get("content-type"), "image/svg+xml");
    assert.equal(svgRes.headers.get("x-content-type-options"), "nosniff");

    const pdfRes = await generateFullReportPdf(
      alice,
      { kundali_id: "kid-alice", target_year: 2026 },
      { baseUrl: mockAstro.url, correlationId: "c12" },
    );
    assert.equal(pdfRes.headers.get("content-type"), "application/pdf");
    assert.equal(pdfRes.headers.get("content-disposition"), 'attachment; filename="kundali.pdf"');

    // Verify CR/LF injection stripping on proxyUpstreamBinary directly
    const crlfRes = await proxyUpstreamBinary({
      service: "astro_engine",
      baseUrl: "http://mock-astro.local",
      path: "/api/full_report_pdf",
      idToken: "tok-alice",
      body: { kundali_id: "kid-alice" },
      timeoutMs: 5000,
      correlationId: "c12-crlf",
      fallbackContentType: "application/pdf",
      fetchImpl: async () =>
        ({
          ok: true,
          status: 200,
          body: new ReadableStream({
            start(c) {
              c.enqueue(new Uint8Array([37, 80, 68, 70]));
              c.close();
            },
          }),
          headers: {
            get: (name: string) =>
              name.toLowerCase() === "content-disposition"
                ? 'attachment; filename="a.pdf"\r\nX-Injected: evil'
                : "application/pdf",
          },
        }) as unknown as Response,
    });
    assert.equal(/[\r\n]/.test(crlfRes.headers.get("content-disposition") || ""), false);

    // 500 error masking: no stack traces, URIs, or Bearer tokens exposed to browser caller
    await assert.rejects(
      generateDomainReport(alice, "life-overview", { kundali_id: "kid-alice" }, { baseUrl: mockAstro.url, correlationId: "c13" }),
      (err: unknown) =>
        err instanceof UpstreamServiceError &&
        err.status === 500 &&
        err.message === "Upstream service error." &&
        !err.message.includes("mongodb://"),
    );
  } finally {
    await mockAstro.close();
  }
});

test("browser apiClient enforces same-origin /api/* paths, attaches ID tokens, retries once on 401, and streams SSE", async () => {
  const seenCalls: Array<{ url: string; auth: string | null; internal: string | null; creds: RequestCredentials | undefined }> = [];
  let tokenVersion = 1;

  const client = createApiClient({
    getIdToken: async (forceRefresh = false) => {
      if (forceRefresh) tokenVersion += 1;
      return `id-tok-v${tokenVersion}`;
    },
    fetchImpl: async (input, init) => {
      const headers = new Headers(init?.headers);
      const url = typeof input === "string" ? input : input.toString();
      seenCalls.push({
        url,
        auth: headers.get("Authorization"),
        internal: headers.get("X-Internal-Token"),
        creds: init?.credentials,
      });

      if (url === endpoints.chat.message && headers.get("Authorization") === "Bearer id-tok-v1") {
        return new Response(JSON.stringify({ error: "Expired", code: "TOKEN_INVALID" }), { status: 401 });
      }
      if (url === endpoints.chat.stream) {
        const encoder = new TextEncoder();
        const stream = new ReadableStream<Uint8Array>({
          start(controller) {
            controller.enqueue(encoder.encode('event: token\ndata: {"part":1}\n\n'));
            controller.enqueue(encoder.encode('event: done\ndata: {"part":2}\n\n'));
            controller.close();
          },
        });
        return new Response(stream, { status: 200, headers: { "Content-Type": "text/event-stream" } });
      }
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    },
  });

  // External / protocol-relative URLs blocked
  for (const badPath of ["http://localhost:8001/api/v1/chat/message", "https://evil.test/steal", "//evil.test/api"]) {
    await assert.rejects(
      client.post(badPath, {}),
      (err: unknown) => err instanceof ApiError && err.code === "INVALID_BFF_PATH",
    );
  }

  // Automatic 401 refresh & retry + strips any caller X-Internal-Token
  const res = await client.post<{ ok: boolean }>(
    endpoints.chat.message,
    { session_id: "s1", message: "Hi" },
    { headers: { "X-Internal-Token": "must-be-stripped" } },
  );
  assert.equal(res.ok, true);
  assert.equal(seenCalls.length, 2);
  assert.equal(seenCalls[0].auth, "Bearer id-tok-v1");
  assert.equal(seenCalls[1].auth, "Bearer id-tok-v2");
  assert.equal(seenCalls[0].internal, null);
  assert.equal(seenCalls[0].creds, "same-origin");

  // Incremental SSE frame parsing
  const events: Array<{ event: string; data: string }> = [];
  for await (const ev of client.streamSse(endpoints.chat.stream, { session_id: "s1", message: "Hi" })) {
    events.push(ev);
  }
  assert.deepEqual(events, [
    { event: "token", data: '{"part":1}' },
    { event: "done", data: '{"part":2}' },
  ]);

  // Repeated 401 after refresh still fails cleanly with ApiError(401) without infinite loop
  const always401Client = createApiClient({
    getIdToken: async () => "expired-forever",
    fetchImpl: async () =>
      new Response(JSON.stringify({ error: "Session expired", code: "TOKEN_INVALID" }), { status: 401 }),
  });
  await assert.rejects(
    always401Client.post(endpoints.chat.message, { session_id: "s1", message: "Hi" }),
    (err: unknown) => err instanceof ApiError && err.status === 401 && err.code === "TOKEN_INVALID",
  );
});

test("session cookie route and BFF route handler enforce auth & cookie semantics", async () => {
  const { POST: sessionPost, DELETE: sessionDelete } = await import("../src/app/api/auth/session/route");
  const { POST: startRoutePost } = await import("../src/app/api/chat/session/start/route");

  const cookieStore = (globalThis as Record<string, unknown>).__TEST_COOKIE_STORE__ as
    | { clear: () => void; get: (k: string) => { value: string } | undefined }
    | undefined;
  cookieStore?.clear();

  // Missing / non-JSON Content-Type -> 415
  const rWrongCt = await sessionPost(
    new Request("http://localhost:3000/api/auth/session", {
      method: "POST",
      headers: { "Content-Type": "text/plain" },
      body: "{}",
    }),
  );
  assert.equal(rWrongCt.status, 415);

  // Malformed JSON body -> 400
  const rBadJson = await sessionPost(
    new Request("http://localhost:3000/api/auth/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{",
    }),
  );
  assert.equal(rBadJson.status, 400);

  // Cross-origin POST & DELETE blocked -> 403
  const rCrossPost = await sessionPost(
    new Request("http://localhost:3000/api/auth/session", {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: "https://evil.example" },
      body: JSON.stringify({ idToken: "tok" }),
    }),
  );
  assert.equal(rCrossPost.status, 403);

  const rCrossDel = await sessionDelete(
    new Request("http://localhost:3000/api/auth/session", {
      method: "DELETE",
      headers: { "Sec-Fetch-Site": "cross-site" },
    }),
  );
  assert.equal(rCrossDel.status, 403);

  const rMissingTok = await sessionPost(
    new Request("http://localhost:3000/api/auth/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    }),
  );
  assert.equal(rMissingTok.status, 400);

  // Valid token without Admin SDK env configured -> fails closed cleanly with 503
  const prevPid = process.env.FIREBASE_PROJECT_ID;
  const prevEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const prevKey = process.env.FIREBASE_PRIVATE_KEY;
  const prevCredPath = process.env.FIREBASE_CREDENTIALS_PATH;
  const prevGac = process.env.GOOGLE_APPLICATION_CREDENTIALS;
  delete process.env.FIREBASE_PROJECT_ID;
  delete process.env.FIREBASE_CLIENT_EMAIL;
  delete process.env.FIREBASE_PRIVATE_KEY;
  delete process.env.FIREBASE_CREDENTIALS_PATH;
  delete process.env.GOOGLE_APPLICATION_CREDENTIALS;
  try {
    const rUnconfigured = await sessionPost(
      new Request("http://localhost:3000/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken: "tok-test" }),
      }),
    );
    assert.equal(rUnconfigured.status, 503);
    assert.equal(rUnconfigured.headers.get("cache-control"), "no-store");

    // DELETE session clears cookie cleanly on same-origin request
    const rDel = await sessionDelete(
      new Request("http://localhost:3000/api/auth/session", {
        method: "DELETE",
        headers: { Origin: "http://localhost:3000" },
      }),
    );
    assert.equal(rDel.status, 200);
    assert.equal(rDel.headers.get("cache-control"), "no-store");
    assert.equal(
      (globalThis as Record<string, unknown>).__TEST_LAST_COOKIE_DELETED__,
      "__session",
    );

    // BFF Route Handler /api/chat/session/start rejects unauthenticated call -> 401 JSON
    const rUnauthRoute = await startRoutePost(
      new Request("http://localhost:3000/api/chat/session/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ session_id: "s1" }),
      }),
    );
    assert.equal(rUnauthRoute.status, 401);
    const body = (await rUnauthRoute.json()) as { code?: string };
    assert.equal(body.code, "SESSION_MISSING");
  } finally {
    if (prevPid !== undefined) process.env.FIREBASE_PROJECT_ID = prevPid;
    if (prevEmail !== undefined) process.env.FIREBASE_CLIENT_EMAIL = prevEmail;
    if (prevKey !== undefined) process.env.FIREBASE_PRIVATE_KEY = prevKey;
    if (prevCredPath !== undefined) process.env.FIREBASE_CREDENTIALS_PATH = prevCredPath;
    if (prevGac !== undefined) process.env.GOOGLE_APPLICATION_CREDENTIALS = prevGac;
  }
});

test("Phase 3 BFF security guards enforce CSRF/Origin, internal-token block, size cap, correlation ID sanitization, and 4xx redaction", async () => {
  const verifier: BffAuthVerifier = {
    async verifySessionCookie() {
      return makeDecodedToken("uid-alice");
    },
    async verifyIdToken() {
      return makeDecodedToken("uid-alice");
    },
  };

  // 1. CSRF Origin + Sec-Fetch-Site checks
  await assert.rejects(
    authenticateBffRequest(
      new Request("http://localhost:3000/api/chat/message", {
        method: "POST",
        headers: {
          Authorization: "Bearer tok-a",
          Origin: "https://attacker.example",
        },
      }),
      { getSessionCookie: async () => "cookie-a", verifier },
    ),
    (err: unknown) => err instanceof BffValidationError && err.status === 403 && err.code === "CSRF_ORIGIN_REJECTED",
  );

  await assert.rejects(
    authenticateBffRequest(
      new Request("http://localhost:3000/api/chat/message", {
        method: "POST",
        headers: {
          Authorization: "Bearer tok-a",
          "Sec-Fetch-Site": "cross-site",
        },
      }),
      { getSessionCookie: async () => "cookie-a", verifier },
    ),
    (err: unknown) => err instanceof BffValidationError && err.status === 403 && err.code === "CSRF_ORIGIN_REJECTED",
  );

  // Explicit allowlisted origin permitted
  assertSameOriginRequest(
    new Request("http://internal-next:3000/api/chat/message", {
      method: "POST",
      headers: { Origin: "https://app.nakshatravaani.example" },
    }),
    new Set(["https://app.nakshatravaani.example"]),
  );

  // 2. Browser callers cannot pass X-Internal-Token to BFF
  await assert.rejects(
    authenticateBffRequest(
      new Request("http://localhost:3000/api/chat/message", {
        method: "POST",
        headers: {
          Authorization: "Bearer tok-a",
          Origin: "http://localhost:3000",
          "X-Internal-Token": "spoofed-internal-secret",
        },
      }),
      { getSessionCookie: async () => "cookie-a", verifier },
    ),
    (err: unknown) =>
      err instanceof BffAuthError && err.status === 403 && err.code === "INTERNAL_TOKEN_FORBIDDEN",
  );

  // 3. Body size cap enforced both by Content-Length and streaming reader
  await assert.rejects(
    parseJsonObject(
      new Request("http://localhost:3000/api/chat/message", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Content-Length": "999999",
        },
        body: "{}",
      }),
      1024,
    ),
    (err: unknown) => err instanceof BffValidationError && err.status === 413 && err.code === "PAYLOAD_TOO_LARGE",
  );

  const oversizedBody = JSON.stringify({ pad: "x".repeat(2048) });
  await assert.rejects(
    parseJsonObject(
      new Request("http://localhost:3000/api/chat/message", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: oversizedBody,
      }),
      1024,
    ),
    (err: unknown) => err instanceof BffValidationError && err.status === 413 && err.code === "PAYLOAD_TOO_LARGE",
  );

  // 4. Unsafe X-Correlation-Id replaced with fresh UUID
  const dirtyCid = getCorrelationId(
    new Request("http://localhost:3000/api/chat/message", {
      headers: { "X-Correlation-Id": "bad cid; drop table" },
    }),
  );
  assert.match(dirtyCid, /^[0-9a-f-]{36}$/);

  const cleanCid = getCorrelationId(
    new Request("http://localhost:3000/api/chat/message", {
      headers: { "X-Correlation-Id": "req_trace-123" },
    }),
  );
  assert.equal(cleanCid, "req_trace-123");

  // 5. Upstream 4xx error secret/Bearer/key redaction
  await assert.rejects(
    callUpstreamJson({
      service: "orchestrator",
      baseUrl: "http://mock-orch.local",
      path: "/api/v1/chat/message",
      idToken: "tok-a",
      body: { session_id: "s1", message: "hi" },
      timeoutMs: 5000,
      correlationId: "cid-redact",
      fetchImpl: async () =>
        new Response(
          JSON.stringify({ detail: "Failed with Bearer secretToken1234567890 and AIzaSyFakeSecretKeyValue" }),
          { status: 400, headers: { "Content-Type": "application/json" } },
        ),
    }),
    (err: unknown) =>
      err instanceof UpstreamServiceError &&
      err.status === 400 &&
      !err.message.includes("secretToken1234567890") &&
      !err.message.includes("AIzaSyFakeSecretKeyValue") &&
      err.message.includes("[REDACTED]"),
  );
});

test("server env validation requires explicit backend URLs in production", () => {
  const prevEnv = process.env.NODE_ENV;
  const prevOrch = process.env.ORCHESTRATOR_API_URL;
  const prevAstro = process.env.ASTRO_ENGINE_API_URL;
  try {
    Object.assign(process.env, { NODE_ENV: "production" });
    delete process.env.ORCHESTRATOR_API_URL;
    delete process.env.ASTRO_ENGINE_API_URL;

    assert.throws(() => getOrchestratorBaseUrl(), /ORCHESTRATOR_API_URL/);
    assert.throws(() => getAstroEngineBaseUrl(), /ASTRO_ENGINE_API_URL/);

    process.env.ORCHESTRATOR_API_URL = "ftp://invalid";
    assert.throws(() => getOrchestratorBaseUrl(), /Unsupported protocol/);

    process.env.ORCHESTRATOR_API_URL = "http://localhost:8001";
    assert.throws(() => getOrchestratorBaseUrl(), /Localhost URL not permitted/);

    process.env.ASTRO_ENGINE_API_URL = "http://127.0.0.1:8002";
    assert.throws(() => getAstroEngineBaseUrl(), /Localhost URL not permitted/);

    process.env.ORCHESTRATOR_API_URL = "https://orch.example.com/";
    process.env.ASTRO_ENGINE_API_URL = "https://astro.example.com/";
    assert.equal(getOrchestratorBaseUrl(), "https://orch.example.com");
    assert.equal(getAstroEngineBaseUrl(), "https://astro.example.com");
  } finally {
    Object.assign(process.env, { NODE_ENV: prevEnv });
    if (prevOrch === undefined) delete process.env.ORCHESTRATOR_API_URL;
    else process.env.ORCHESTRATOR_API_URL = prevOrch;
    if (prevAstro === undefined) delete process.env.ASTRO_ENGINE_API_URL;
    else process.env.ASTRO_ENGINE_API_URL = prevAstro;
  }
});

test("Firebase Admin credential loader resolution order, conflict checks, validation, and singleton safety", () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "nv-fb-admin-test-"));
  const saPrimary = path.join(tmpDir, "primary-sa.json");
  const saSecondary = path.join(tmpDir, "secondary-sa.json");
  const saBadJson = path.join(tmpDir, "bad.json");
  const saWrongType = path.join(tmpDir, "wrong-type.json");

  fs.writeFileSync(
    saPrimary,
    JSON.stringify({
      type: "service_account",
      project_id: "proj-primary",
      client_email: "sa@proj-primary.iam.gserviceaccount.com",
      private_key: "-----BEGIN PRIVATE KEY-----\nPRIMARY_MOCK_KEY\n-----END PRIVATE KEY-----\n",
    }),
    "utf-8",
  );
  fs.writeFileSync(
    saSecondary,
    JSON.stringify({
      type: "service_account",
      project_id: "proj-secondary",
      client_email: "sa@proj-secondary.iam.gserviceaccount.com",
      private_key: "-----BEGIN PRIVATE KEY-----\nSECONDARY_MOCK_KEY\n-----END PRIVATE KEY-----\n",
    }),
    "utf-8",
  );
  fs.writeFileSync(saBadJson, "{not-valid-json", "utf-8");
  fs.writeFileSync(saWrongType, JSON.stringify({ type: "authorized_user", project_id: "proj-primary" }), "utf-8");

  try {
    // 1. FIREBASE_CREDENTIALS_PATH resolution
    const resPrimary = resolveAdminCredentialConfig({
      NODE_ENV: "test",
      FIREBASE_PROJECT_ID: "proj-primary",
      FIREBASE_CREDENTIALS_PATH: saPrimary,
    });
    assert.equal(resPrimary.source, "credentials_path");
    assert.equal(resPrimary.projectId, "proj-primary");
    assert.equal(resPrimary.serviceAccount.clientEmail, "sa@proj-primary.iam.gserviceaccount.com");

    // 2. GOOGLE_APPLICATION_CREDENTIALS fallback when FIREBASE_CREDENTIALS_PATH unset
    const resGac = resolveAdminCredentialConfig({
      NODE_ENV: "test",
      FIREBASE_PROJECT_ID: "proj-secondary",
      GOOGLE_APPLICATION_CREDENTIALS: saSecondary,
    });
    assert.equal(resGac.source, "google_application_credentials");
    assert.equal(resGac.projectId, "proj-secondary");

    // 3. Matching normalized paths in both variables accepted; conflicting paths rejected cleanly without leaking paths
    const resSame = resolveAdminCredentialConfig({
      NODE_ENV: "test",
      FIREBASE_CREDENTIALS_PATH: saPrimary,
      GOOGLE_APPLICATION_CREDENTIALS: path.join(tmpDir, ".", "primary-sa.json"),
    });
    assert.equal(resSame.source, "credentials_path");

    assert.throws(
      () =>
        resolveAdminCredentialConfig({
          NODE_ENV: "test",
          FIREBASE_CREDENTIALS_PATH: saPrimary,
          GOOGLE_APPLICATION_CREDENTIALS: saSecondary,
        }),
      (err: unknown) =>
        err instanceof FirebaseAdminConfigError &&
        !err.message.includes(tmpDir) &&
        !err.message.includes("PRIMARY_MOCK_KEY"),
    );

    // 4. Inline env fallback + \\n newline restoration
    const resInline = resolveAdminCredentialConfig({
      NODE_ENV: "test",
      FIREBASE_PROJECT_ID: "proj-inline",
      FIREBASE_CLIENT_EMAIL: "inline@proj-inline.iam.gserviceaccount.com",
      FIREBASE_PRIVATE_KEY: "-----BEGIN PRIVATE KEY-----\\nINLINE_MOCK_KEY\\n-----END PRIVATE KEY-----\\n",
    });
    assert.equal(resInline.source, "inline_env");
    assert.equal(resInline.projectId, "proj-inline");
    assert.equal(
      resInline.serviceAccount.privateKey,
      "-----BEGIN PRIVATE KEY-----\nINLINE_MOCK_KEY\n-----END PRIVATE KEY-----\n",
    );

    // 5. Project ID mismatch rejected
    assert.throws(
      () =>
        resolveAdminCredentialConfig({
          NODE_ENV: "test",
          FIREBASE_PROJECT_ID: "other-project",
          FIREBASE_CREDENTIALS_PATH: saPrimary,
        }),
      (err: unknown) =>
        err instanceof FirebaseAdminConfigError && err.message.includes("does not match"),
    );

    // 6. Missing -> FirebaseAdminNotConfiguredError; missing/malformed/wrong-type file -> sanitized FirebaseAdminConfigError
    assert.throws(
      () => resolveAdminCredentialConfig({ NODE_ENV: "test" }),
      (err: unknown) => err instanceof FirebaseAdminNotConfiguredError,
    );

    for (const badPath of [path.join(tmpDir, "nonexistent.json"), saBadJson, saWrongType]) {
      assert.throws(
        () => resolveAdminCredentialConfig({ NODE_ENV: "test", FIREBASE_CREDENTIALS_PATH: badPath }),
        (err: unknown) =>
          err instanceof FirebaseAdminConfigError &&
          !err.message.includes(tmpDir) &&
          !err.message.includes("nonexistent.json"),
      );
    }

    // 7. Singleton caching prevents duplicate initializeApp across calls
    resetAdminAuthForTests();
    let initCalls = 0;
    const appsRegistry: Array<{ name: string }> = [];
    const fakeAuthObj = { marker: "singleton-auth" };

    const makeDeps = () => ({
      env: { NODE_ENV: "test" as const, FIREBASE_PROJECT_ID: "proj-primary", FIREBASE_CREDENTIALS_PATH: saPrimary },
      getAppsFn: () => appsRegistry as never,
      initializeAppFn: (_opts: unknown, name?: string) => {
        initCalls += 1;
        const app = { name: name || "[DEFAULT]" };
        appsRegistry.push(app);
        return app as never;
      },
      certFn: (sa: unknown) => sa as never,
      getAuthFn: () => fakeAuthObj as never,
    });

    const a1 = getAdminAuth(makeDeps());
    const a2 = getAdminAuth(makeDeps());
    assert.equal(initCalls, 1);
    assert.equal(a1, a2);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});


test("startChatSession validates matching_id format, forwards valid matching_id, and preserves upstream 403", async () => {
  const identity = {
    uid: "uid-owner-a",
    idToken: "id-token-a",
    decodedToken: makeDecodedToken("uid-owner-a"),
  };

  // Invalid matching_id rejected locally before calling upstream
  await assert.rejects(
    startChatSession(
      identity,
      { session_id: "sess_1", matching_id: "../bad/path?hack=1" },
      { correlationId: "cid-1", baseUrl: "http://127.0.0.1:1" },
    ),
    (err: unknown) => err instanceof BffValidationError && err.status === 400,
  );

  // Valid matching_id forwarded with verified user_id; unauthorized 403 preserved cleanly
  const receivedBodies: Array<Record<string, unknown>> = [];
  const mockOrch = await startMockServer((req, res, bodyText) => {
    const parsed = JSON.parse(bodyText) as Record<string, unknown>;
    receivedBodies.push(parsed);
    if (parsed.matching_id === "match_forbidden_99") {
      res.writeHead(403, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ detail: "Forbidden: matching record access denied." }));
      return;
    }
    res.writeHead(201, { "Content-Type": "application/json" });
    res.end(
      JSON.stringify({
        status: "ok",
        session: {
          session_id: parsed.session_id,
          user_id: parsed.user_id,
          matching_id: parsed.matching_id,
          pinned_snapshot_id: "snap_1",
          snapshot_version: 1,
        },
      }),
    );
  });

  try {
    const okRes = await startChatSession(
      identity,
      { session_id: "sess_match_ok", matching_id: "match_123_abc", kundali_id: "k_1" },
      { correlationId: "cid-2", baseUrl: mockOrch.url },
    );
    assert.equal(okRes.session.matching_id, "match_123_abc");
    assert.equal(receivedBodies[0]?.user_id, "uid-owner-a");

    await assert.rejects(
      startChatSession(
        identity,
        { session_id: "sess_match_denied", matching_id: "match_forbidden_99" },
        { correlationId: "cid-3", baseUrl: mockOrch.url },
      ),
      (err: unknown) => err instanceof UpstreamServiceError && err.status === 403,
    );
  } finally {
    await mockOrch.close();
  }
});

test("sendChatMessage validates event_location schema, strips unexpected fields, and omits when absent", async () => {
  const identity = {
    uid: "uid-owner-a",
    idToken: "id-token-a",
    decodedToken: makeDecodedToken("uid-owner-a"),
  };

  // Out-of-bounds latitude rejected with 400
  await assert.rejects(
    sendChatMessage(
      identity,
      {
        session_id: "sess_loc_1",
        message: "How is my week?",
        event_location: { place: "Invalid", latitude: 120, longitude: 72.8, timezone: "Asia/Kolkata" },
      },
      { correlationId: "cid-loc-1", baseUrl: "http://127.0.0.1:1" },
    ),
    (err: unknown) => err instanceof BffValidationError && err.status === 400,
  );

  // Missing timezone rejected with 400
  await assert.rejects(
    sendChatMessage(
      identity,
      {
        session_id: "sess_loc_2",
        message: "How is my week?",
        event_location: { place: "Mumbai", latitude: 19.076, longitude: 72.8777 },
      },
      { correlationId: "cid-loc-2", baseUrl: "http://127.0.0.1:1" },
    ),
    (err: unknown) => err instanceof BffValidationError && err.status === 400,
  );

  const capturedPayloads: Array<Record<string, unknown>> = [];
  const mockOrch = await startMockServer((_req, res, bodyText) => {
    capturedPayloads.push(JSON.parse(bodyText) as Record<string, unknown>);
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(
      JSON.stringify({
        status: "ok",
        response: "Guidance response",
        session_state: "active",
        correlation_id: "cid-ok",
      }),
    );
  });

  try {
    // 1. Valid event_location strips spoofed keys such as user_id/owner_uid
    await sendChatMessage(
      identity,
      {
        session_id: "sess_loc_ok",
        message: "What is Muhurta today?",
        event_location: {
          place: "Mumbai, India",
          latitude: 19.076,
          longitude: 72.8777,
          timezone: "Asia/Kolkata",
          elevation_m: 0,
          user_id: "spoofed-user",
          owner_uid: "spoofed-owner",
        },
      },
      { correlationId: "cid-loc-3", baseUrl: mockOrch.url },
    );

    // 2. Ordinary message without event_location omits event_location entirely
    await sendChatMessage(
      identity,
      { session_id: "sess_plain", message: "Tell me about my Lagna" },
      { correlationId: "cid-loc-4", baseUrl: mockOrch.url },
    );

    assert.equal(capturedPayloads.length, 2);
    const withLoc = capturedPayloads[0].event_location as Record<string, unknown>;
    assert.equal(withLoc.place, "Mumbai, India");
    assert.equal(withLoc.timezone, "Asia/Kolkata");
    assert.equal("user_id" in withLoc, false);
    assert.equal("owner_uid" in withLoc, false);
    assert.equal("event_location" in capturedPayloads[1], false);
  } finally {
    await mockOrch.close();
  }
});


test("browser apiClient.postBlob rejects JSON error/unexpected content-type and empty blobs, accepting valid PDF bytes", async () => {
  const client = createApiClient({
    getIdToken: async () => "valid-token",
    fetchImpl: async (input) => {
      const url = String(input);
      if (url.endsWith("/api/astro/json-mislabel")) {
        return new Response(JSON.stringify({ error: "not pdf" }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      if (url.endsWith("/api/astro/empty-pdf")) {
        return new Response(new Uint8Array(0), {
          status: 200,
          headers: { "Content-Type": "application/pdf" },
        });
      }
      return new Response(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x33]), {
        status: 200,
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": 'attachment; filename="kundali_test.pdf"',
        },
      });
    },
  });

  await assert.rejects(
    client.postBlob("/api/astro/json-mislabel", { kundali_id: "k1" }),
    (err: unknown) => err instanceof ApiError && err.code === "INVALID_PDF_CONTENT_TYPE",
  );

  await assert.rejects(
    client.postBlob("/api/astro/empty-pdf", { kundali_id: "k1" }),
    (err: unknown) => err instanceof ApiError && err.code === "EMPTY_PDF_RESPONSE",
  );

  const validBlob = await client.postBlob("/api/astro/full-report-pdf", { kundali_id: "k1" });
  assert.equal(validBlob.size, 8);
  const textPrefix = await validBlob.text();
  assert.equal(textPrefix.startsWith("%PDF-"), true);
});


test("Astro Engine BFF Kundali CRUD & history methods enforce HTTP methods, reject owner spoofing, and forward Bearer ID token only", async () => {
  const seenRequests: Array<{ method?: string; url: string; headers: Record<string, string>; body: string | null }> = [];
  const server = await startMockServer((req, res, bodyText) => {
    const hdrs: Record<string, string> = {};
    for (const [k, v] of Object.entries(req.headers)) {
      if (typeof v === "string") hdrs[k.toLowerCase()] = v;
    }
    seenRequests.push({
      method: req.method,
      url: req.url ?? "",
      headers: hdrs,
      body: bodyText ? bodyText : null,
    });

    if (req.url === "/api/kundalis/kid-forbidden") {
      res.writeHead(403, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ detail: "Forbidden: you do not have access to this kundali." }));
      return;
    }
    if (req.url?.startsWith("/api/kundalis?")) {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ items: [{ kundali_id: "kid-1", name: "Synth" }], total: 1, limit: 10, offset: 0 }));
      return;
    }
    if (req.url === "/api/kundalis/kid-1" && req.method === "GET") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ kundali_id: "kid-1", meta: { _id: "kid-1", name: "Synth" }, planets: {}, houses: {} }));
      return;
    }
    if (req.url === "/api/kundalis/kid-1" && req.method === "PATCH") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ kundali_id: "kid-1", meta: { _id: "kid-1", name: "Updated Synth" }, planets: {}, houses: {}, recomputed: false }));
      return;
    }
    if (req.url === "/api/kundalis/kid-1" && req.method === "DELETE") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ deleted: true, kundali_id: "kid-1", cascade_deleted: { astro_d9s: 1 } }));
      return;
    }
    if (req.url === "/api/kundalis/kid-1/history" && req.method === "GET") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ kundali_id: "kid-1", summary: { kundali_id: "kid-1" }, divisional_charts: [], reports: [], matchings: [] }));
      return;
    }
    res.writeHead(404, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ detail: "Not found" }));
  });

  const identity = { uid: "fb-alice", idToken: "id-tok-alice" };
  try {
    const listed = await listKundalis(identity, { limit: "10", offset: "0" }, { correlationId: "crud-1", baseUrl: server.url });
    assert.equal(listed.total, 1);

    const fetched = await getKundaliById(identity, "kid-1", { correlationId: "crud-2", baseUrl: server.url });
    assert.equal(fetched.kundali_id, "kid-1");

    const updated = await updateKundali(identity, "kid-1", { name: "Updated Synth" }, { correlationId: "crud-3", baseUrl: server.url });
    assert.equal((updated.meta as Record<string, unknown>).name, "Updated Synth");

    const deleted = await deleteKundali(identity, "kid-1", { correlationId: "crud-4", baseUrl: server.url });
    assert.equal(deleted.deleted, true);

    const history = await getKundaliHistory(identity, "kid-1", { correlationId: "crud-5", baseUrl: server.url });
    assert.equal(history.kundali_id, "kid-1");

    await assert.rejects(
      getKundaliById(identity, "kid-forbidden", { correlationId: "crud-403", baseUrl: server.url }),
      (err: unknown) => err instanceof UpstreamServiceError && err.status === 403 && err.code === "UPSTREAM_FORBIDDEN",
    );

    await assert.rejects(
      updateKundali(identity, "kid-1", { owner_uid: "fb-evil", name: "Hacker" }, { correlationId: "crud-spoof", baseUrl: server.url }),
      (err: unknown) => err instanceof BffValidationError && err.status === 400,
    );

    assert.equal(seenRequests[0].method, "GET");
    assert.equal(seenRequests[0].body, null);
    assert.equal(seenRequests[2].method, "PATCH");
    assert.equal(seenRequests[3].method, "DELETE");
    for (const r of seenRequests) {
      assert.equal(r.headers.authorization, "Bearer id-tok-alice");
      assert.equal("x-internal-token" in r.headers, false);
    }
  } finally {
    await server.close();
  }
});


test("Astro Engine BFF saved domain and matching report GET helpers enforce contracts, propagate 403/404, and strip internal headers", async () => {
  const seenRequests: Array<{ method?: string; url: string; headers: Record<string, string> }> = [];
  const server = await startMockServer((req, res) => {
    const hdrs: Record<string, string> = {};
    for (const [k, v] of Object.entries(req.headers)) {
      if (typeof v === "string") hdrs[k.toLowerCase()] = v;
    }
    seenRequests.push({ method: req.method, url: req.url ?? "", headers: hdrs });

    if (req.url === "/api/reports/life_overview/rep-lo-1" && req.method === "GET") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ record_id: "rep-lo-1", report_type: "life_overview", overall_score: 74.2 }));
      return;
    }
    if (req.url === "/api/reports/career/rep-forbidden" && req.method === "GET") {
      res.writeHead(403, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ detail: "Forbidden: you do not have access to this report." }));
      return;
    }
    if (req.url === "/api/matchings/match-1" && req.method === "GET") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ matching_id: "match-1", total_score: 78.5, verdict: "Good Match" }));
      return;
    }
    res.writeHead(404, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ detail: "Not found" }));
  });

  const identity = { uid: "fb-alice", idToken: "id-tok-alice" };
  try {
    const rep = await getSavedDomainReport(identity, "life-overview", "rep-lo-1", {
      correlationId: "rep-read-1",
      baseUrl: server.url,
    });
    assert.equal(rep.record_id, "rep-lo-1");
    assert.equal(rep.overall_score, 74.2);

    const match = await getSavedMatchingReport(identity, "match-1", {
      correlationId: "match-read-1",
      baseUrl: server.url,
    });
    assert.equal(match.matching_id, "match-1");
    assert.equal(match.total_score, 78.5);

    await assert.rejects(
      getSavedDomainReport(identity, "career", "rep-forbidden", {
        correlationId: "rep-read-403",
        baseUrl: server.url,
      }),
      (err: unknown) => err instanceof UpstreamServiceError && err.status === 403 && err.code === "UPSTREAM_FORBIDDEN",
    );

    await assert.rejects(
      getSavedDomainReport(identity, "soulmate", "rep-1", {
        correlationId: "rep-read-unsupported",
        baseUrl: server.url,
      }),
      (err: unknown) => err instanceof BffValidationError && err.status === 404 && err.code === "REPORT_TYPE_NOT_FOUND",
    );

    await assert.rejects(
      getSavedMatchingReport(identity, "bad/id", {
        correlationId: "match-read-bad-id",
        baseUrl: server.url,
      }),
      (err: unknown) => err instanceof BffValidationError && err.status === 400,
    );

    assert.equal(seenRequests.length, 3);
    for (const r of seenRequests) {
      assert.equal(r.method, "GET");
      assert.equal(r.headers.authorization, "Bearer id-tok-alice");
      assert.equal("x-internal-token" in r.headers, false);
    }
  } finally {
    await server.close();
  }
});


test("Phase 2A Saved Report PDF & Phase 2B Narrative BFF helpers enforce GET/POST contracts, spoof checks, and error sanitization", async () => {
  const seenRequests: Array<{ method?: string; url: string; headers: Record<string, string>; body: string | null }> = [];
  const sampleNarrative = {
    narrative_id: "narr-1",
    report_id: "rep-career-1",
    report_type: "career",
    source_report_version: "1.0",
    source_report_hash: "abc123",
    engine_version: "1.0",
    prompt_version: "narrative_v1.0",
    model_id: "gemini-2.5-flash",
    language: "en",
    style_mode: "plain_english",
    safety_policy_version: "safety_v1.0",
    schema_version: "1.0",
    cache_key: "ck-1",
    cache_hit: false,
    regenerated: false,
    regeneration_seq: 1,
    generation_status: "completed",
    narrative: {
      headline: "Career Interpretation",
      deterministic_facts: ["Score is 68.5/100"],
      astrological_interpretation: ["Steady growth indicated."],
      practical_guidance: ["Build portfolio steadily."],
      uncertainty_and_limitations: ["Probabilistic tendency only."],
      summary: "Grounded career interpretation without certainty claims.",
    },
    token_usage: { prompt_tokens: 100, completion_tokens: 80, total_tokens: 180 },
    generation_duration_ms: 42.1,
    created_at: "2026-12-10T18:00:00Z",
    updated_at: "2026-12-10T18:00:00Z",
  };

  const server = await startMockServer((req, res, bodyText) => {
    const hdrs: Record<string, string> = {};
    for (const [k, v] of Object.entries(req.headers)) {
      if (typeof v === "string") hdrs[k.toLowerCase()] = v;
    }
    seenRequests.push({ method: req.method, url: req.url ?? "", headers: hdrs, body: bodyText || null });

    if (req.url === "/api/reports/career/rep-career-1/pdf" && req.method === "GET") {
      res.writeHead(200, { "Content-Type": "application/pdf", "Content-Disposition": 'attachment; filename="report_career.pdf"' });
      res.end(Buffer.from("%PDF-1.4\n%ok"));
      return;
    }
    if (req.url === "/api/reports/life_overview/rep-lo-1/narrative?language=hi&style_mode=with_astrology" && req.method === "GET") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ ...sampleNarrative, report_id: "rep-lo-1", report_type: "life_overview", language: "hi", style_mode: "with_astrology", cache_hit: true }));
      return;
    }
    if (req.url === "/api/reports/career/rep-career-1/narrative" && req.method === "POST") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify(sampleNarrative));
      return;
    }
    if (req.url === "/api/reports/career/rep-career-1/narrative/regenerate" && req.method === "POST") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ ...sampleNarrative, regenerated: true, regeneration_seq: 2 }));
      return;
    }
    if (req.url === "/api/reports/career/rep-503/narrative" && req.method === "POST") {
      res.writeHead(503, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ detail: "Narrative provider unavailable", error_category: "provider_unreachable", retryable: true }));
      return;
    }
    res.writeHead(404, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ detail: "Not found" }));
  });

  const identity = { uid: "fb-alice", idToken: "id-tok-alice" };
  try {
    const pdfRes = await getSavedDomainReportPdf(identity, "career", "rep-career-1", { correlationId: "p2-pdf", baseUrl: server.url });
    assert.equal(pdfRes.status, 200);
    const pdfText = await pdfRes.text();
    assert.equal(pdfText.startsWith("%PDF-"), true);

    const cachedGet = await getReportNarrative(identity, "life-overview", "rep-lo-1", { language: "hi", style_mode: "with_astrology" }, { correlationId: "p2-get", baseUrl: server.url });
    assert.equal(cachedGet.cache_hit, true);
    assert.equal(cachedGet.language, "hi");

    const generated = await generateReportNarrative(identity, "career", "rep-career-1", { language: "en", style_mode: "plain_english" }, { correlationId: "p2-post", baseUrl: server.url });
    assert.equal(generated.regeneration_seq, 1);

    const regenerated = await regenerateReportNarrative(identity, "career", "rep-career-1", { language: "en", style_mode: "plain_english" }, { correlationId: "p2-regen", baseUrl: server.url });
    assert.equal(regenerated.regenerated, true);
    assert.equal(regenerated.regeneration_seq, 2);

    await assert.rejects(
      generateReportNarrative(identity, "career", "rep-503", {}, { correlationId: "p2-503", baseUrl: server.url }),
      (err: unknown) => err instanceof UpstreamServiceError && err.status === 503,
    );

    await assert.rejects(
      generateReportNarrative(identity, "career", "rep-1", { owner_uid: "fb-evil" }, { correlationId: "p2-spoof", baseUrl: server.url }),
      (err: unknown) => err instanceof BffValidationError && err.status === 400,
    );

    await assert.rejects(
      generateReportNarrative(identity, "unknown_domain", "rep-1", {}, { correlationId: "p2-badtype", baseUrl: server.url }),
      (err: unknown) => err instanceof BffValidationError && err.status === 404,
    );

    const healthNarrative = await generateReportNarrative(
      identity,
      "health",
      "rep-health-1",
      { language: "en", style_mode: "plain_english" },
      { correlationId: "p3-health", baseUrl: server.url },
    ).catch((err) => err);
    assert.equal(healthNarrative instanceof UpstreamServiceError && healthNarrative.status === 404, true);

    assert.equal(seenRequests[0].method, "GET");
    assert.equal(seenRequests[0].body, null);
    for (const r of seenRequests) {
      assert.equal(r.headers.authorization, "Bearer id-tok-alice");
      assert.equal("x-internal-token" in r.headers, false);
    }
  } finally {
    await server.close();
  }
});

test("Phase 3 BFF client supports all 9 narratives, matching narratives, and chat history/styles cleanly", async () => {
  const seenRequests: Array<{ method?: string; url: string; headers: Record<string, string>; body: string | null }> = [];
  const sampleNarrative = {
    narrative_id: "narr-match-1",
    report_id: "match-1",
    report_type: "matching",
    matching_id: "match-1",
    kundali_id_1: "k1",
    kundali_id_2: "k2",
    source_report_version: "1.0",
    source_report_hash: "h-match",
    engine_version: "2.0.0",
    prompt_version: "narrative_v1.0",
    model_id: "gemini-2.5-flash",
    language: "en",
    style_mode: "with_astrology",
    safety_policy_version: "safety_v1.0",
    schema_version: "1.0",
    cache_key: "ck-match",
    cache_hit: false,
    regenerated: false,
    regeneration_seq: 1,
    generation_status: "completed",
    narrative: {
      headline: "Couple Compatibility Overview",
      deterministic_facts: ["Score 74/100"],
      astrological_interpretation: ["Strong emotional alignment"],
      practical_guidance: ["Discuss goals openly"],
      uncertainty_and_limitations: ["Symbolic tendencies only"],
      summary: "Summary.",
    },
    token_usage: { prompt_tokens: 100, completion_tokens: 70, total_tokens: 170 },
    generation_duration_ms: 42.0,
    created_at: "2026-12-10T00:00:00Z",
    updated_at: "2026-12-10T00:00:00Z",
  };

  const server = await startMockServer((req, res, bodyText) => {
    const hdrs: Record<string, string> = {};
    for (const [k, v] of Object.entries(req.headers)) {
      if (typeof v === "string") hdrs[k.toLowerCase()] = v;
    }
    seenRequests.push({ method: req.method, url: req.url ?? "", headers: hdrs, body: bodyText || null });

    if (req.url === "/api/v1/chat/sessions?limit=20&offset=0" && req.method === "GET") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(
        JSON.stringify({
          status: "success",
          total: 1,
          limit: 20,
          offset: 0,
          sessions: [
            {
              session_id: "sess-p3",
              kundali_id: "k1",
              response_style: "plain_english",
              title: "Career timing",
              last_message_preview: "Steady momentum",
              turn_count: 1,
            },
          ],
        }),
      );
      return;
    }
    if (req.url === "/api/v1/chat/sessions/sess-p3?limit=50&offset=0" && req.method === "GET") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(
        JSON.stringify({
          status: "success",
          session: {
            session_id: "sess-p3",
            response_style: "plain_english",
            title: "Career timing",
            last_message_preview: "Steady momentum",
            turn_count: 1,
          },
          messages: [{ seq: 1, role: "user", content: "Career timing?", response_style: "plain_english" }],
          total_messages: 1,
          limit: 50,
          offset: 0,
        }),
      );
      return;
    }
    if (req.url === "/api/v1/chat/sessions/sess-p3" && req.method === "PATCH") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(
        JSON.stringify({
          status: "success",
          session: { session_id: "sess-p3", response_style: "with_astrology", title: "Career timing", last_message_preview: "", turn_count: 1 },
        }),
      );
      return;
    }
    if (req.url === "/api/matchings/match-1/narrative" && req.method === "POST") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify(sampleNarrative));
      return;
    }
    if (req.url === "/api/matchings/match-1/narrative?language=en&style_mode=with_astrology" && req.method === "GET") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ ...sampleNarrative, cache_hit: true }));
      return;
    }
    if (req.url === "/api/matchings/match-1/narrative/regenerate" && req.method === "POST") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ ...sampleNarrative, regenerated: true, regeneration_seq: 2 }));
      return;
    }
    res.writeHead(404, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ detail: "Not found" }));
  });

  const identity = { uid: "fb-alice", idToken: "id-tok-alice" };
  try {
    const listed = await listChatSessions(identity, {}, { correlationId: "p3-list", baseUrl: server.url });
    assert.equal(listed.total, 1);

    const detail = await getChatSession(identity, "sess-p3", {}, { correlationId: "p3-detail", baseUrl: server.url });
    assert.equal(detail.session.response_style, "plain_english");
    assert.equal(detail.messages.length, 1);

    const updated = await updateChatSession(
      identity,
      "sess-p3",
      { response_style: "with_astrology" },
      { correlationId: "p3-patch", baseUrl: server.url },
    );
    assert.equal(updated.session.response_style, "with_astrology");

    const mGen = await generateMatchingNarrative(
      identity,
      "match-1",
      { language: "en", style_mode: "with_astrology" },
      { correlationId: "p3-mgen", baseUrl: server.url },
    );
    assert.equal(mGen.report_type, "matching");

    const mGet = await getMatchingNarrative(
      identity,
      "match-1",
      { language: "en", style_mode: "with_astrology" },
      { correlationId: "p3-mget", baseUrl: server.url },
    );
    assert.equal(mGet.cache_hit, true);

    const mRegen = await regenerateMatchingNarrative(
      identity,
      "match-1",
      { language: "en", style_mode: "with_astrology" },
      { correlationId: "p3-mregen", baseUrl: server.url },
    );
    assert.equal(mRegen.regeneration_seq, 2);

    await assert.rejects(
      listChatSessions(identity, { owner_uid: "spoof" }, { correlationId: "p3-spoof1", baseUrl: server.url }),
      (err: unknown) => err instanceof BffValidationError && err.status === 400,
    );
    await assert.rejects(
      generateMatchingNarrative(identity, "match-1", { owner_uid: "spoof" }, { correlationId: "p3-spoof2", baseUrl: server.url }),
      (err: unknown) => err instanceof BffValidationError && err.status === 400,
    );

    for (const r of seenRequests) {
      assert.equal(r.headers.authorization, "Bearer id-tok-alice");
      assert.equal("x-internal-token" in r.headers, false);
    }
  } finally {
    await server.close();
  }
});

test("All 23 BFF route handlers forbid runtime override under cacheComponents and declare workload-bounded maxDuration", () => {
  const nextConfigSrc = fs.readFileSync(path.join(process.cwd(), "next.config.ts"), "utf8");
  assert.match(nextConfigSrc, /cacheComponents:\s*true/);

  const apiRoot = path.join(process.cwd(), "src", "app", "api");
  const routeFiles: string[] = [];
  const walk = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name === "route.ts") routeFiles.push(full);
    }
  };
  walk(apiRoot);
  assert.equal(routeFiles.length, 23);

  const expectedDurations: Record<string, number> = {
    "astro/analysis/[kind]/route.ts": 30,
    "astro/chart-image/route.ts": 30,
    "astro/divisional/[chart]/route.ts": 30,
    "astro/full-report-pdf/route.ts": 60,
    "astro/kundali/[kundaliId]/history/route.ts": 15,
    "astro/kundali/[kundaliId]/route.ts": 15,
    "astro/kundali/route.ts": 30,
    "astro/matching/[matchingId]/narrative/regenerate/route.ts": 60,
    "astro/matching/[matchingId]/narrative/route.ts": 60,
    "astro/matching/[matchingId]/route.ts": 15,
    "astro/matching/route.ts": 30,
    "astro/reports/[reportType]/[recordId]/narrative/regenerate/route.ts": 60,
    "astro/reports/[reportType]/[recordId]/narrative/route.ts": 60,
    "astro/reports/[reportType]/[recordId]/pdf/route.ts": 60,
    "astro/reports/[reportType]/[recordId]/route.ts": 15,
    "astro/reports/[reportType]/route.ts": 30,
    "auth/session/route.ts": 15,
    "chat/message/route.ts": 60,
    "chat/message/stream/route.ts": 60,
    "chat/session/start/route.ts": 30,
    "chat/sessions/[sessionId]/route.ts": 15,
    "chat/sessions/route.ts": 15,
    "reports/[reportType]/route.ts": 60,
  };

  for (const rf of routeFiles) {
    const rel = path.relative(apiRoot, rf).replaceAll("\\", "/");
    const src = fs.readFileSync(rf, "utf8");
    assert.doesNotMatch(src, /export\s+const\s+runtime\b/, `Forbidden runtime export under cacheComponents in ${rel}`);
    const match = src.match(/export\s+const\s+maxDuration\s*=\s*(\d+);/);
    assert.ok(match, `Missing maxDuration in ${rel}`);
    const dur = Number.parseInt(match[1], 10);
    assert.equal(dur, expectedDurations[rel], `Unexpected maxDuration=${dur} in ${rel}`);
  }
});
