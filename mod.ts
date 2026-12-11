/**
 * A small client for the iGaming Tools REST API, a data API for the online
 * slot vertical: slot specifications, slot studios, gambling regulators and
 * industry news. Zero dependencies; uses the global `fetch` and runs in Deno,
 * Node 18+ and Bun.
 *
 * Get a free API key at [i-gaming.tools](https://i-gaming.tools/) and see the
 * [API documentation](https://i-gaming.tools/docs/) for every field and filter.
 *
 * @example
 * ```ts
 * import { IGamingToolsClient } from "@igamingtools/igaming-tools";
 *
 * const igt = new IGamingToolsClient({ apiKey: "your-key" });
 * const { results, nextCursor } = await igt.searchSlots({ search: "book", page_size: 10 });
 * const slot = await igt.getSlot(results[0].slug);
 * ```
 *
 * @module
 */

export { DEFAULT_BASE_URL, IGamingToolsClient, VERSION } from "./src/client.ts";
export type { ClientOptions } from "./src/client.ts";
export { IGamingToolsError } from "./src/errors.ts";
export type {
  BrandRef,
  BrandShort,
  GameCategory,
  JsonRecord,
  ListNewsParams,
  ListProvidersParams,
  ListRegulatorsParams,
  Mechanic,
  NewsArticleShort,
  Page,
  PageParams,
  SearchSlotsParams,
  SlotListItem,
  SlotOrdering,
  Volatility,
} from "./src/types.ts";
