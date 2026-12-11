# @igamingtools/igaming-tools

A TypeScript client for the [iGaming Tools](https://i-gaming.tools/) REST API.

Use it to query slot specifications (RTP versions, volatility, max win, bet
limits, bonus buys), slot studios and their licence numbers, gambling
regulators, and industry news. Slot data is taken from each game's live demo
and checked with OCR. iGaming Tools is a data provider, not a casino.

The client has zero dependencies, uses the global `fetch`, and runs in Deno,
Node 18+ and Bun. Every method is a single read-only request.

## Install

```sh
deno add jsr:@igamingtools/igaming-tools
```

```sh
npx jsr add @igamingtools/igaming-tools
```

(`pnpm dlx jsr add` and `bunx jsr add` work too.)

## Get a free API key

1. Sign up at <https://i-gaming.tools/>.
2. Confirm your email address.
3. Create a key on <https://i-gaming.tools/account/>. The key is shown once, at creation.

## Quick start

```ts
import { IGamingToolsClient, IGamingToolsError } from "@igamingtools/igaming-tools";

const igt = new IGamingToolsClient({ apiKey: process.env.IGT_API_KEY! });
// Deno: Deno.env.get("IGT_API_KEY")!

// High-volatility slots with a default RTP of 96% or more
const { results, nextCursor } = await igt.searchSlots({
  volatility: "high",
  rtp_min: 96,
  page_size: 20,
});
for (const slot of results) {
  console.log(slot.name, slot.provider.name, slot.rtp_default);
}

// Next page: same filters plus the cursor
if (nextCursor) {
  const more = await igt.searchSlots({ volatility: "high", rtp_min: 96, page_size: 20, cursor: nextCursor });
  console.log(more.results.length, "more");
}

// One slot's full record
try {
  const slot = await igt.getSlot(results[0].slug);
  console.log(slot.name);
} catch (err) {
  if (err instanceof IGamingToolsError) console.error(err.status, err.detail);
  else throw err;
}
```

## Methods

| Method | Endpoint | What it returns |
|---|---|---|
| `searchSlots(params)` | `GET /slots/` | Slots filtered by name, studio, game category, volatility, mechanic, bonus buy, default RTP range and release date |
| `getSlot(slug)` | `GET /slots/{slug}/` | One slot: RTP versions, volatility, max win, bet limits, bonus buy options and cost, features, themes |
| `listProviders(params)` | `GET /providers/` | Slot studios, filtered by name or country |
| `getProvider(slug)` | `GET /providers/{slug}/` | One studio: headquarters and offices, licences, public company contacts, counts of slots, news and jobs |
| `listRegulators(params)` | `GET /regulators/` | Gambling regulators, filtered by name or country |
| `listNews(params)` | `GET /news/` | Industry news from studio and regulator websites, newest first, by studio or regulator, language and publication time |

List methods return `{ results, nextCursor }`. Pass `nextCursor` back as `cursor`,
with the same filters, to get the next page; it is `null` on the last page.
Parameter names match the API (`rtp_min`, `brand_slug`, `page_size`, ...).
Empty values are dropped, and booleans are sent as `true` / `false`.

Errors are thrown as `IGamingToolsError` with `status` (the HTTP status, or `0`
when no answer was received) and `detail` (the API's explanation).

Options: `new IGamingToolsClient({ apiKey, baseUrl?, fetch?, timeoutMs? })`.

## Links

- Website: <https://i-gaming.tools/>
- API documentation: <https://i-gaming.tools/docs/>

## License

MIT
