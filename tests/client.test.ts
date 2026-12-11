// Unit tests with an injected fake fetch: no network.
import { test } from "node:test";
import assert from "node:assert/strict";
import { IGamingToolsClient, IGamingToolsError } from "../mod.ts";

interface Call {
  url: URL;
  init: RequestInit;
}

function fake(status: number, body: unknown, calls: Call[] = []): typeof fetch {
  return (async (input: string | URL | Request, init?: RequestInit) => {
    calls.push({ url: new URL(String(input)), init: init ?? {} });
    const text = typeof body === "string" ? body : JSON.stringify(body);
    return new Response(text, { status, statusText: status >= 400 ? "Bad" : "OK" });
  }) as typeof fetch;
}

const PAGE = {
  next: "https://i-gaming.tools/api/v1/x/?cursor=cD00ODY%3D&page_size=2",
  previous: null,
  results: [{ slug: "a" }, { slug: "b" }],
};

function client(status: number, body: unknown, calls: Call[] = []) {
  return new IGamingToolsClient({ apiKey: " k3y ", fetch: fake(status, body, calls) });
}

test("auth and accept headers", async () => {
  const calls: Call[] = [];
  await client(200, PAGE, calls).listProviders();
  const headers = new Headers(calls[0].init.headers);
  assert.equal(headers.get("authorization"), "Token k3y");
  assert.equal(headers.get("accept"), "application/json");
  assert.equal(calls[0].init.method, "GET");
});

test("missing key is rejected", () => {
  assert.throws(() => new IGamingToolsClient({ apiKey: "  " }), TypeError);
});

test("searchSlots: endpoint, params, pagination", async () => {
  const calls: Call[] = [];
  const page = await client(200, PAGE, calls).searchSlots({
    search: "book",
    provider: "",
    volatility: "high",
    has_bonus_buy: false,
    rtp_min: 96,
    released_after: undefined,
    page_size: 2,
    cursor: "abc",
  });
  const url = calls[0].url;
  assert.equal(url.origin + url.pathname, "https://i-gaming.tools/api/v1/slots/");
  assert.deepEqual(Object.fromEntries(url.searchParams), {
    search: "book",
    volatility: "high",
    has_bonus_buy: "false",
    rtp_min: "96",
    page_size: "2",
    cursor: "abc",
  });
  assert.deepEqual(page, { results: PAGE.results, nextCursor: "cD00ODY=" });
});

test("bool true is sent as 'true', no params gives no query string", async () => {
  const calls: Call[] = [];
  const c = client(200, { ...PAGE, next: null }, calls);
  const page = await c.searchSlots({ has_bonus_buy: true });
  assert.equal(calls[0].url.searchParams.get("has_bonus_buy"), "true");
  assert.equal(page.nextCursor, null);
  await c.listNews();
  assert.equal(calls[1].url.search, "");
});

test("listProviders, listRegulators, listNews endpoints", async () => {
  const calls: Call[] = [];
  const c = client(200, PAGE, calls);
  await c.listProviders({ search: "pragmatic", country: "Malta" });
  await c.listRegulators({ country: "Malta", page_size: 5 });
  await c.listNews({ brand_slug: "mga", language: "en", published_after: "2026-01-01T00:00:00Z" });
  assert.deepEqual(calls.map((x) => x.url.pathname), ["/api/v1/providers/", "/api/v1/regulators/", "/api/v1/news/"]);
  assert.equal(calls[0].url.searchParams.get("country"), "Malta");
  assert.equal(calls[1].url.searchParams.get("page_size"), "5");
  assert.equal(calls[2].url.searchParams.get("published_after"), "2026-01-01T00:00:00Z");
});

test("next without cursor gives null", async () => {
  const page = await client(200, { ...PAGE, next: "https://i-gaming.tools/api/v1/x/?page=2" }).listNews();
  assert.equal(page.nextCursor, null);
});

test("list answer without results array is an error", async () => {
  await assert.rejects(client(200, { detail: "?" }).listNews(), IGamingToolsError);
});

test("getSlot unwraps data", async () => {
  const calls: Call[] = [];
  const slot = await client(200, { data: { slug: "s", name: "S" }, spec_sheet: {}, assets: {} }, calls).getSlot("s");
  assert.equal(calls[0].url.pathname, "/api/v1/slots/s/");
  assert.deepEqual(slot, { slug: "s", name: "S" });
});

test("getProvider returns the profile", async () => {
  const calls: Call[] = [];
  const p = await client(200, { slug: "p", name: "P" }, calls).getProvider(" p ");
  assert.equal(calls[0].url.pathname, "/api/v1/providers/p/");
  assert.equal(p.name, "P");
});

test("slug validation", async () => {
  const calls: Call[] = [];
  const c = client(200, {}, calls);
  for (const bad of ["", "  ", ".", "..", "a/b", "/a", "../x"]) {
    await assert.rejects(c.getSlot(bad), IGamingToolsError, bad);
    await assert.rejects(c.getProvider(bad), IGamingToolsError, bad);
  }
  assert.equal(calls.length, 0);
});

test("DRF detail is mapped to the error", async () => {
  const err = await client(404, { detail: "Not found." }).getSlot("x").catch((e) => e);
  assert.ok(err instanceof IGamingToolsError);
  assert.equal(err.status, 404);
  assert.equal(err.detail, "Not found.");
  assert.match(err.message, /HTTP 404: Not found\./);
  assert.deepEqual(err.body, { detail: "Not found." });
});

test("field errors are joined", async () => {
  const err = await client(400, { page_size: ["Too big."], cursor: "Invalid" }).listNews().catch((e) => e);
  assert.equal(err.status, 400);
  assert.equal(err.detail, "page_size: Too big.; cursor: Invalid");
});

test("non-JSON error and non-JSON success", async () => {
  const e1 = await client(502, "<html>gateway</html>").listNews().catch((e) => e);
  assert.equal(e1.status, 502);
  assert.equal(e1.detail, "Bad");
  const e2 = await client(200, "<html></html>").listNews().catch((e) => e);
  assert.ok(e2 instanceof IGamingToolsError);
  assert.match(e2.message, /not JSON/);
});

test("network failure maps to status 0 and never echoes the key", async () => {
  const c = new IGamingToolsClient({
    apiKey: "secret-key",
    fetch: (async () => {
      throw new TypeError("fetch failed");
    }) as typeof fetch,
  });
  const err = await c.listNews().catch((e) => e);
  assert.ok(err instanceof IGamingToolsError);
  assert.equal(err.status, 0);
  assert.doesNotMatch(err.message, /secret-key/);
});

test("custom baseUrl, trailing slash trimmed", async () => {
  const calls: Call[] = [];
  const c = new IGamingToolsClient({ apiKey: "k", baseUrl: "http://localhost:8000/api/v1/", fetch: fake(200, PAGE, calls) });
  await c.listRegulators();
  assert.equal(calls[0].url.href, "http://localhost:8000/api/v1/regulators/");
});
