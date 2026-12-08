export type Limit = number | "unlimited";

/** Checks if a further entry is allowed, e.g. `limitReached(5, 5) === true`. */
export const limitReached = (limit: Limit | undefined, used: number): boolean =>
    typeof limit === "number" && used >= limit;

export const LimitValidator = (field: string) =>
    (value: any): boolean =>
        typeof value[field] === 'number' || value[field] === 'unlimited';