/**
 * The client for the iGaming Tools REST API.
 *
 * @module
 */

import { IGamingToolsError } from "./errors.ts";
import type {
  BrandShort,
  JsonRecord,
  ListNewsParams,
  ListProvidersParams,
  ListRegulatorsParams,
  NewsArticleShort,
  Page,
  SearchSlotsParams,
  SlotListItem,
} from "./types.ts";

/** Default base URL of the API, without a trailing slash. */
export const DEFAULT_BASE_URL = "https://i-gaming.tools/api/v1";

/** Version of this package, sent in the `User-Agent` header where the runtime allows it. */
export const VERSION = "0.1.0";

const USER_AGENT = `igaming-tools-jsr/${VERSION}`;
const DEFAULT_TIMEOUT_MS = 30_000;

/** Options for {@linkcode IGamingToolsClient}. */
export interface ClientOptions {
  /** Your API key. Create one for free at https://i-gaming.tools/account/. */
  apiKey: string;
  /** API base URL. Defaults to {@linkcode DEFAULT_BASE_URL}. */
  baseUrl?: string;
  /** A `fetch` implementation to use instead of the global one, for example in tests. */
  fetch?: typeof fetch;
  /** Request timeout in milliseconds. Defaults to 30 000. */
  timeoutMs?: number;
}

/** A query parameter value before it is turned into a string. */
type ParamValue = string | number | boolean | null | undefined;

/**
 * Turns parameters into a query string: drops `undefined`, `null` and empty
 * strings, and writes booleans as `"true"` / `"false"`.
 */
function toQuery(params: object | undefined): string {
  const query = new URLSearchParams();
  for (const [name, value] of Object.entries((params ?? {}) as Record<string, ParamValue>)) {
    if (value === undefined || value === null || value === "") continue;
    query.append(name, typeof value === "boolean" ? (value ? "true" : "false") : String(value));
  }
  const text = query.toString();
  return text ? `?${text}` : "";
}

/** Checks a slug and returns it trimmed; a slug never holds a path separator or dot segment. */
function checkSlug(slug: string, what: string): string {
  const value = typeof slug === "string" ? slug.trim() : "";
  if (!value || value === "." || value === ".." || value.includes("/")) {
    throw new IGamingToolsError(
      `Give one ${what} slug, such as one returned by a list or search method.`,
      0,
      "invalid slug",
    );
  }
  return encodeURIComponent(value);
}

/** Reads the `cursor` parameter from a page's `next` URL. */
function cursorOf(next: unknown, baseUrl: string): string | null {
  if (typeof next !== "string" || !next) return null;
  try {
    return new URL(next, baseUrl).searchParams.get("cursor");
  } catch {
    return null;
  }
}

/** Words an error body: DRF `detail`, otherwise field errors as `field: message`. The key is never echoed. */
function detailOf(body: unknown): string {
  if (body && typeof body === "object" && !Array.isArray(body)) {
    const record = body as Record<string, unknown>;
    if ("detail" in record) return String(record.detail);
    return Object.entries(record)
      .map(([key, value]) => `${key}: ${Array.isArray(value) ? value.map(String).join(" ") : String(value)}`)
      .join("; ");
  }
  return String(body).slice(0, 300);
}

/**
 * A client for the iGaming Tools REST API: slot specifications, slot studios,
 * gambling regulators and industry news. Every method is a single read-only
 * `GET` request authorised with your API key.
 *
 * Failed calls throw {@linkcode IGamingToolsError}.
 *
 * @example Search slots and page through the results
 * ```ts
 * import { IGamingToolsClient } from "@igamingtools/igaming-tools";
 *
 * const igt = new IGamingToolsClient({ apiKey: "your-key" });
 * let page = await igt.searchSlots({ volatility: "high", rtp_min: 96, page_size: 50 });
 * console.log(page.results.map((slot) => slot.name));
 * if (page.nextCursor) {
 *   page = await igt.searchSlots({ volatility: "high", rtp_min: 96, page_size: 50, cursor: page.nextCursor });
 * }
 * ```
 */
export class IGamingToolsClient {
  #apiKey: string;
  #baseUrl: string;
  #fetch: typeof fetch;
  #timeoutMs: number;

  /**
   * Creates a client.
   *
   * @param options API key and optional settings.
   * @throws {TypeError} When `apiKey` is missing or blank.
   */
  constructor(options: ClientOptions) {
    const apiKey = typeof options?.apiKey === "string" ? options.apiKey.trim() : "";
    if (!apiKey) {
      throw new TypeError("An iGaming Tools API key is required. Create one at https://i-gaming.tools/account/.");
    }
    this.#apiKey = apiKey;
    this.#baseUrl = (options.baseUrl ?? DEFAULT_BASE_URL).replace(/\/+$/, "");
    this.#fetch = options.fetch ?? ((input, init) => globalThis.fetch(input, init));
    this.#timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  }

  /**
   * Searches online slot games by name, studio, default RTP range, volatility,
   * mechanic, bonus buy and release date.
   *
   * @param params Filters; all optional.
   * @returns One page of slots and the cursor for the next page.
   *
   * @example
   * ```ts
   * import { IGamingToolsClient } from "@igamingtools/igaming-tools";
   *
   * const igt = new IGamingToolsClient({ apiKey: "your-key" });
   * const { results } = await igt.searchSlots({ search: "book of", has_bonus_buy: true });
   * ```
   */
  searchSlots(params: SearchSlotsParams = {}): Promise<Page<SlotListItem>> {
    return this.#listPage<SlotListItem>("/slots/", params);
  }

  /**
   * Gets one slot's record: RTP versions an operator can choose from,
   * volatility, max win, bet limits, bonus buy options and their cost,
   * features and themes.
   *
   * @param slug Slot slug from {@linkcode IGamingToolsClient.searchSlots}.
   * @returns The slot record (the `data` part of the API answer).
   */
  async getSlot(slug: string): Promise<JsonRecord> {
    const answer = await this.#get(`/slots/${checkSlug(slug, "slot")}/`);
    // The detail envelope also carries screenshots and a raw spec sheet; the slot record is under `data`.
    if (answer && typeof answer === "object" && "data" in answer) {
      return (answer as { data: JsonRecord }).data;
    }
    return answer as JsonRecord;
  }

  /**
   * Lists slot game studios, optionally filtered by name or country.
   *
   * @param params Filters; all optional.
   * @returns One page of studios and the cursor for the next page.
   */
  listProviders(params: ListProvidersParams = {}): Promise<Page<BrandShort>> {
    return this.#listPage<BrandShort>("/providers/", params);
  }

  /**
   * Gets one slot studio's profile: headquarters and offices, licences,
   * public company contacts, and counts of slots, news articles and jobs.
   *
   * @param slug Studio slug from {@linkcode IGamingToolsClient.listProviders}.
   * @returns The studio profile.
   */
  async getProvider(slug: string): Promise<JsonRecord> {
    return (await this.#get(`/providers/${checkSlug(slug, "studio")}/`)) as JsonRecord;
  }

  /**
   * Lists gambling regulators, such as the Malta Gaming Authority or the UK
   * Gambling Commission.
   *
   * @param params Filters; all optional.
   * @returns One page of regulators and the cursor for the next page.
   */
  listRegulators(params: ListRegulatorsParams = {}): Promise<Page<BrandShort>> {
    return this.#listPage<BrandShort>("/regulators/", params);
  }

  /**
   * Lists industry news from studio and regulator websites, newest first,
   * optionally for one studio or regulator.
   *
   * @param params Filters; all optional.
   * @returns One page of articles and the cursor for the next page.
   */
  listNews(params: ListNewsParams = {}): Promise<Page<NewsArticleShort>> {
    return this.#listPage<NewsArticleShort>("/news/", params);
  }

  async #listPage<T>(path: string, params: object): Promise<Page<T>> {
    const page = await this.#get(path, params);
    const results = page && typeof page === "object" ? (page as { results?: unknown }).results : undefined;
    if (!Array.isArray(results)) {
      throw new IGamingToolsError(`Unexpected list answer from ${path}.`, 200, "unexpected list answer", page);
    }
    return { results: results as T[], nextCursor: cursorOf((page as { next?: unknown }).next, this.#baseUrl) };
  }

  async #get(path: string, params?: object): Promise<unknown> {
    const url = `${this.#baseUrl}${path}${toQuery(params)}`;
    let response: Response;
    try {
      response = await this.#fetch(url, {
        method: "GET",
        headers: {
          Authorization: `Token ${this.#apiKey}`,
          Accept: "application/json",
          "User-Agent": USER_AGENT,
        },
        signal: AbortSignal.timeout(this.#timeoutMs),
      });
    } catch (err) {
      const name = err instanceof Error ? err.name : "Error";
      throw new IGamingToolsError(`Could not reach the iGaming Tools API: ${name}.`, 0, name);
    }
    const text = await response.text();
    let body: unknown;
    let isJson = true;
    try {
      body = JSON.parse(text);
    } catch {
      isJson = false;
    }
    if (response.status >= 400) {
      const detail = isJson ? detailOf(body) : response.statusText || "error";
      throw new IGamingToolsError(
        `iGaming Tools API answered HTTP ${response.status}: ${detail}`,
        response.status,
        detail,
        isJson ? body : undefined,
      );
    }
    if (!isJson) {
      throw new IGamingToolsError(
        "iGaming Tools API answered with something that is not JSON.",
        response.status,
        "not JSON",
      );
    }
    return body;
  }
}
