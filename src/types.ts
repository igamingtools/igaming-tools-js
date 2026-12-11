/**
 * Request parameters and answer shapes of the iGaming Tools REST API.
 *
 * Only small, common shapes are typed field by field. Large records (a slot's
 * full record, a studio's profile) are returned as plain JSON objects; see the
 * API reference at https://i-gaming.tools/docs/ for every field.
 *
 * @module
 */

/** Game category of a slot record. */
export type GameCategory =
  | "video_slot"
  | "crash"
  | "instant_win"
  | "scratch"
  | "table"
  | "live"
  | "other"
  | "unknown";

/** Volatility level of a slot. */
export type Volatility = "low" | "med_low" | "medium" | "med_high" | "high" | "very_high";

/** Win mechanic of a slot. */
export type Mechanic = "lines" | "ways" | "variable_ways" | "megaways" | "cluster" | "scatter_pays";

/** Sort order for {@linkcode IGamingToolsClient.searchSlots}. A leading `-` sorts newest first. */
export type SlotOrdering = "release_date" | "-release_date" | "captured_at" | "-captured_at";

/** Parameters shared by every list method. */
export interface PageParams {
  /** Number of results per page, 1 to 100. */
  page_size?: number;
  /** Cursor from a previous page's {@linkcode Page.nextCursor}. Repeat the same filters on later pages. */
  cursor?: string;
}

/** Filters for {@linkcode IGamingToolsClient.searchSlots}. Every field is optional. */
export interface SearchSlotsParams extends PageParams {
  /** Case-insensitive part of the slot name or one of its aliases. */
  search?: string;
  /** Studio slug from {@linkcode IGamingToolsClient.listProviders}, matched exactly. */
  provider?: string;
  /** Game category. */
  game_category?: GameCategory;
  /** Volatility level. */
  volatility?: Volatility;
  /** Win mechanic. */
  mechanic?: Mechanic;
  /** Keep only slots with (`true`) or without (`false`) a bonus buy. */
  has_bonus_buy?: boolean;
  /** Lowest default RTP percentage, such as `96`. */
  rtp_min?: number;
  /** Highest default RTP percentage. */
  rtp_max?: number;
  /** Earliest release date, `YYYY-MM-DD`, inclusive. */
  released_after?: string;
  /** Latest release date, `YYYY-MM-DD`, inclusive. */
  released_before?: string;
  /** Sort order. */
  ordering?: SlotOrdering;
}

/** Filters for {@linkcode IGamingToolsClient.listProviders}. Every field is optional. */
export interface ListProvidersParams extends PageParams {
  /** Part of the studio name or one of its aliases. */
  search?: string;
  /** Country name, matched exactly. */
  country?: string;
}

/** Filters for {@linkcode IGamingToolsClient.listRegulators}. Every field is optional. */
export interface ListRegulatorsParams extends PageParams {
  /** Part of the regulator name or one of its aliases. */
  search?: string;
  /** Country name, matched exactly. */
  country?: string;
}

/** Filters for {@linkcode IGamingToolsClient.listNews}. Every field is optional. */
export interface ListNewsParams extends PageParams {
  /** Studio or regulator slug from {@linkcode IGamingToolsClient.listProviders} or {@linkcode IGamingToolsClient.listRegulators}. */
  brand_slug?: string;
  /** ISO 639-1 language of the original article, such as `en`. */
  language?: string;
  /** Earliest publication time, ISO 8601, inclusive. */
  published_after?: string;
  /** Latest publication time, ISO 8601, exclusive. */
  published_before?: string;
}

/** One page of a cursor-paginated list. */
export interface Page<T> {
  /** The records on this page. */
  results: T[];
  /**
   * Cursor for the next page, or `null` on the last page. Pass it as `cursor`
   * together with the same filters to continue the list.
   */
  nextCursor: string | null;
}

/** A short reference to a studio or regulator, as nested in other records. */
export interface BrandRef {
  /** Studio or regulator slug. */
  slug: string;
  /** Display name. */
  name: string;
  /** Further fields the API may add. */
  [key: string]: unknown;
}

/** A slot as listed by {@linkcode IGamingToolsClient.searchSlots}. */
export interface SlotListItem {
  /** Slot slug, for {@linkcode IGamingToolsClient.getSlot}. */
  slug: string;
  /** Slot name. */
  name: string;
  /** The studio that made the slot. */
  provider: BrandRef;
  /** Game category. */
  game_category: string;
  /** Default RTP percentage as a decimal string, such as `"96.50"`. */
  rtp_default: string | null;
  /** Volatility level. */
  volatility: string | null;
  /** Maximum win as a multiple of the bet. */
  max_win: number | null;
  /** Win mechanic. */
  mechanic: string | null;
  /** Release date, `YYYY-MM-DD`. */
  release_date: string | null;
  /** URL of the game's demo. */
  demo_url: string | null;
  /** When the record last changed, ISO 8601. */
  updated_at: string;
  /** Further fields; see the API reference. */
  [key: string]: unknown;
}

/** A studio or regulator as listed by {@linkcode IGamingToolsClient.listProviders} and {@linkcode IGamingToolsClient.listRegulators}. */
export interface BrandShort {
  /** Slug, for {@linkcode IGamingToolsClient.getProvider} or as `brand_slug` in {@linkcode IGamingToolsClient.listNews}. */
  slug: string;
  /** Kind of organisation, such as `slot_provider` or `regulator`. */
  kind: string | null;
  /** Display name. */
  name: string;
  /** Other names the organisation is known by. */
  aliases: string[];
  /** Number of news articles on record. */
  news_count: number;
  /** Further fields; see the API reference. */
  [key: string]: unknown;
}

/** A news article as listed by {@linkcode IGamingToolsClient.listNews}. */
export interface NewsArticleShort {
  /** Article ID. */
  id: string;
  /** Title in English. */
  title_en: string;
  /** Publication time, ISO 8601. */
  published_at: string;
  /** ISO 639-1 language of the original article. */
  language: string;
  /** URL of the original article. */
  url: string;
  /** Host the article was published on. */
  host: string | null;
  /** The studio or regulator the article belongs to. */
  brand: BrandRef | null;
  /** Further fields; see the API reference. */
  [key: string]: unknown;
}

/** A large JSON record whose fields are described in the API reference. */
export type JsonRecord = Record<string, unknown>;
