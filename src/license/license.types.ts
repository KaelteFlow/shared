// =============================================================================
// License, server identity and push – shared by app (frontend) and server (backend)
// =============================================================================

import {IDefaultResponse} from "../responses/helper/DefaultResponse";

/** License feature: work without connection in the apps (exe, Android). Has to be registered in the license worker (`LICENSE_FEATURES`). */
export const OFFLINE_FEATURE = 'offline';

export type LimitKind = 'users' | 'customers' | 'objects' | 'offlineDevices';
export const LimitKinds: readonly LimitKind[] = ['users', 'customers', 'objects', 'offlineDevices'];

export interface LicenseLimits {
    /** active internal accounts (own company, with login) */
    maxUsers?: number;
    maxCustomers?: number;
    maxObjects?: number;
    /** devices with an assigned offline license (feature `offline`) */
    maxOfflineDevices?: number;
}

export interface LicenseUsage {
    users: number;
    customers: number;
    objects: number;
    offlineDevices: number;
}

/** Key of `LicenseLimits` for a limit kind. */
export const LIMIT_KEYS: Record<LimitKind, keyof LicenseLimits> = {
    users: 'maxUsers',
    customers: 'maxCustomers',
    objects: 'maxObjects',
    offlineDevices: 'maxOfflineDevices',
};

/** Server side license state */
export type ServerLicenseState = 'missing' | 'valid' | 'warning' | 'readOnly';

/** Why the server is read-only. */
export type LicenseReadOnlyReason = 'expired' | 'missing' | 'clock';

/** Public key of the server instance (JWK, `kid` = RFC 7638 thumbprint). */
export interface PublicInstanceJwk {
    kty: 'OKP';
    crv: 'Ed25519';
    x: string;
    kid: string;
    alg: 'EdDSA';
    use: 'sig';
}

/** GET /.well-known/kaelteflow.json – public */
export interface KaelteflowManifestDto {
    schema: 1;
    product: 'kaelteflow';
    instanceId: string;
    displayName: string | null;
    apiVersion: string;
    instanceKey: PublicInstanceJwk;
    /** `kf-cert+jwt` of the license server (public, grants nothing on its own) */
    certificate: string | null;
    /** absolute paths on this server */
    endpoints: { attest: string; status: string };
}

/** POST /v1/license/attest */
export interface AttestRequestDto { nonce: string; audience: string; }
export interface AttestResponseDto { attestation: string; }

/** GET /v1/license/status – logged in */
export interface LicenseStatusDto {
    state: ServerLicenseState;
    /** set if `state` is `readOnly` or `missing` */
    readOnlyReason?: LicenseReadOnlyReason | null;
    daysLeft: number;
    /** ISO */
    expiresAt: string | null;
    /** ISO */
    licensedUntil: string | null;
    customer: string | null;
    features: string[];
    limits: LicenseLimits;
    usage: LicenseUsage;
    instanceId: string;
}

/** GET /v1/license/admin – administrators */
export interface LicenseAdminDto extends LicenseStatusDto {
    thumbprint: string;
    publicUrls: string[];
    /** ISO */
    lastRenewAt: string | null;
    lastRenewError: string | null;
    /** push gateway usable (feature `push` and valid license) */
    pushAvailable: boolean;
}

/** POST /v1/license/activate */
export interface LicenseActivateDto { activationCode: string; name?: string; }
/** POST /v1/license/upload */
export interface LicenseUploadDto { certificate: string; }

/** Error body on 403 */
export interface LicenseLimitErrorDto {
    code: 'LICENSE_LIMIT_REACHED';
    kind: LimitKind;
    limit: number;
    current: number;
    message: string;
}

/** 403 `LICENSE_FEATURE_MISSING`: the license doesn't contain the feature (e.g. `tickets`). */
export interface LicenseFeatureErrorDto {
    code: 'LICENSE_FEATURE_MISSING';
    feature: string;
    message: string;
}

export interface LicenseReadOnlyErrorDto {
    code: 'LICENSE_READ_ONLY';
    reason: LicenseReadOnlyReason;
    message: string;
}

/** POST /v1/account/push-devices */
export interface RegisterDeviceDto {
    token: string;
    platform: 'android' | 'ios' | 'web';
    appVersion?: string;
}

export const PushPlatforms: readonly RegisterDeviceDto['platform'][] = ['android', 'ios', 'web'];

/** Answer of POST /v1/account/push-devices if push is not available (otherwise 204). */
export interface PushUnavailableDto { available: false; }

/** Push device of the own account (GET /v1/account/push-devices). The token itself is never returned. */
export interface IAccountPushDevice {
    _id: string;
    platform: RegisterDeviceDto['platform'];
    appVersion?: string;
    /** first registration */
    createdAt: Date;
    /** last registration (the app registers again after every login) */
    updatedAt?: Date;
}

/** POST /v1/account/push-devices/test: test notification to all devices of the own account */
export interface PushTestResultDto {
    /** queued by the push gateway (delivered in the background) */
    queued: boolean;
    /** number of devices the gateway sends to */
    targeted: number;
    /** sent directly: accepted by Firebase */
    sent?: number;
    /** sent directly: refused by Firebase */
    failed?: number;
    /** Firebase error reasons with counts */
    errors?: Record<string, number>;
}

/** GET /v1/account/push-devices: `pushAvailable` = push usable on this server (license feature) */
export interface AccountPushDevicesResponse extends IDefaultResponse<IAccountPushDevice[]> {
    pushAvailable: boolean;
}

export type PushTestResponse = IDefaultResponse<PushTestResultDto>;

/** Android notification channel the server sends with. */
export const PUSH_ANDROID_CHANNEL_ID = 'kaelteflow-default';
