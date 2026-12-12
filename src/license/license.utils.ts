/**
 * Normalizes a server URL the same way everywhere (server, app): `origin + pathname`, without query/hash,
 * without trailing slash, host in lower case. Returns `null` for invalid or non-http(s) URLs.
 *
 * `https://KF.Example.de/` → `https://kf.example.de`, `https://kf.example.de:8443/api/` → `https://kf.example.de:8443/api`
 */
export function normalizeServerUrl(value: string | null | undefined): string | null {
    if (!value) return null;
    let url: URL;
    try {
        url = new URL(value.trim());
    } catch {
        return null;
    }
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
    // URL already lower-cases the host and drops default ports
    const path = url.pathname.replace(/\/+$/, '');
    return `${url.protocol}//${url.host.toLowerCase()}${path}`;
}

/** Activation codes: `KF-XXXX-XXXX-XXXX-XXXX`, tolerant to case, spaces and missing dashes. */
export function normalizeActivationCode(value: string | null | undefined): string | null {
    if (!value) return null;
    const raw = value.toUpperCase().replace(/[\s-]+/g, '');
    const body = raw.length === 18 && raw.startsWith('KF') ? raw.slice(2) : raw;
    if (!/^[A-Z0-9]{16}$/.test(body)) return null;
    return `KF-${body.match(/.{4}/g)!.join('-')}`;
}

/** Whole days until `expiresAtMs` (0 if already expired). */
export function licenseDaysLeft(expiresAtMs: number | null | undefined, nowMs: number): number {
    if (!expiresAtMs) return 0;
    return Math.max(0, Math.floor((expiresAtMs - nowMs) / 86_400_000));
}
