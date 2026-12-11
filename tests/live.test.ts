// Live tests against the real API. Run only when IGT_API_KEY is set; the key is never printed.
import { test } from "node:test";
import assert from "node:assert/strict";
import { IGamingToolsClient, IGamingToolsError } from "../mod.ts";

const apiKey = process.env.IGT_API_KEY ?? "";
const skip = apiKey ? false : "IGT_API_KEY is not set";

test("live: every method answers", { skip }, async () => {
  const igt = new IGamingToolsClient({ apiKey });

  const slots = await igt.searchSlots({ page_size: 2 });
  assert.ok(slots.results.length > 0);
  assert.equal(typeof slots.nextCursor, "string");
  const next = await igt.searchSlots({ page_size: 2, cursor: slots.nextCursor! });
  assert.notEqual(next.results[0].slug, slots.results[0].slug);

  const slot = await igt.getSlot(slots.results[0].slug);
  assert.equal(slot.slug, slots.results[0].slug);

  const filtered = await igt.searchSlots({ has_bonus_buy: true, rtp_min: 96, page_size: 3 });
  assert.ok(filtered.results.every((s) => s.rtp_default === null || Number(s.rtp_default) >= 96));

  const providers = await igt.listProviders({ page_size: 2 });
  assert.ok(providers.results.length > 0);
  const provider = await igt.getProvider(providers.results[0].slug);
  assert.equal(provider.slug, providers.results[0].slug);

  const regulators = await igt.listRegulators({ page_size: 2 });
  assert.ok(regulators.results.length > 0);

  const news = await igt.listNews({ page_size: 2, language: "en" });
  assert.ok(Array.isArray(news.results));

  const missing = await igt.getSlot("no-such-slot-igt-sdk-test").catch((e) => e);
  assert.ok(missing instanceof IGamingToolsError);
  assert.equal(missing.status, 404);
});
