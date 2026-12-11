/**
 * The error type thrown by {@linkcode IGamingToolsClient}.
 *
 * @module
 */

/**
 * An error answer from the iGaming Tools API, or a failure to reach it.
 *
 * For an HTTP error answer, {@linkcode IGamingToolsError.status} is the HTTP
 * status code and {@linkcode IGamingToolsError.detail} carries the API's own
 * explanation (the `detail` field of the JSON error body, or the field errors
 * joined into one line). For a network failure, a timeout or an answer that is
 * not JSON, `status` is the HTTP status if one was received, otherwise `0`.
 *
 * @example Handle a missing slot
 * ```ts
 * import { IGamingToolsClient, IGamingToolsError } from "@igamingtools/igaming-tools";
 *
 * const igt = new IGamingToolsClient({ apiKey: "your-key" });
 * try {
 *   await igt.getSlot("no-such-slot");
 * } catch (err) {
 *   if (err instanceof IGamingToolsError && err.status === 404) {
 *     console.log("Not found:", err.detail);
 *   } else {
 *     throw err;
 *   }
 * }
 * ```
 */
export class IGamingToolsError extends Error {
  /** HTTP status code of the answer, or `0` when no HTTP answer was received. */
  readonly status: number;
  /** The API's explanation of the error, or a short description of the failure. */
  readonly detail: string;
  /** The parsed JSON error body when the API sent one, otherwise `undefined`. */
  readonly body: unknown;

  /**
   * Creates an error.
   *
   * @param message Full human-readable message.
   * @param status HTTP status code, or `0` when no HTTP answer was received.
   * @param detail The API's explanation, or a short description of the failure.
   * @param body The parsed JSON error body, if any.
   */
  constructor(message: string, status: number, detail: string, body?: unknown) {
    super(message);
    this.name = "IGamingToolsError";
    this.status = status;
    this.detail = detail;
    this.body = body;
  }
}
