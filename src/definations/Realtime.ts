/** Path of the Socket.IO endpoint on the server. */
export const REALTIME_PATH = "/v1/realtime";

/** Message of a channel: `data` depends on the channel and the event. */
export interface IRealtimeEvent<T = unknown> {
    channel: string;
    /** Single entry of the channel, e.g. the id of a tool (missing = the whole channel) */
    key?: string;
    event: string;
    data: T;
}

export type RealtimeErrorCode = "UNAUTHORIZED" | "FORBIDDEN" | "UNKNOWN_CHANNEL" | "INVALID" | "RATE_LIMIT" | "READ_ONLY" | "FAILED";

/** Answer of the server to `subscribe` and `message`. */
export type RealtimeAnswer<T = unknown> = { ok: true; data?: T } | { ok: false; code: RealtimeErrorCode; message?: string };
