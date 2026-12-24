import {Limit} from "./helper/Limit";
import {IPermissionEntities} from "../responses/Role";

/** `code` of the body of a 429 answer. The body also has `retryAfter` (seconds), like the header `Retry-After`. */
export const RATE_LIMITED = "RATE_LIMITED";

/**
 * Changes an administrator made to a rate limit. Only what is set differs from the default in the code.
 * The highest limit that applies to an account counts: `authenticated`, all its groups and its own one.
 */
export interface IRateLimitSettings {
    windowSeconds?: number;
    /** Requests per window without login (per address) */
    anonymous?: Limit;
    /** Requests per window for every logged in account */
    authenticated?: Limit;
    roles?: { role: string; max: Limit }[];
    users?: { user: string; max: Limit }[];
}

/** Entities of the answers of `/v1/rate-limits`: groups, accounts and the customers / objects of the groups */
export type RateLimitsResponse = { data: IRateLimitEntry[]; entities: IPermissionEntities };
export type RateLimitResponse = { data: IRateLimitEntry; entities: IPermissionEntities };

/** Entry of `GET /v1/rate-limits` */
export interface IRateLimitEntry {
    name: string;
    label: string;
    description?: string;
    /** For requests before the login: limits for groups and accounts have no effect */
    publicOnly?: boolean;
    /** Id of the module, missing = core */
    module?: string;
    paths: string[];
    /** Values of the code */
    defaults: {
        windowSeconds: number;
        anonymous: Limit;
        authenticated: Limit;
        /** Default groups per level (`company`, `customer`, `object`) */
        groups?: Record<string, Record<string, Limit>>;
    };
    settings: IRateLimitSettings;
}
