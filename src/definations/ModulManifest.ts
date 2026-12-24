export interface IModulAuthor {
    name: string;
    email?: string;
    url?: string;
}

export interface IModulManifest {
    id: string;
    name: string;
    version: string;
    description?: string;
    author: string | IModulAuthor | IModulAuthor[];

    /** semver range for the backend (`backendVersion` of /manifest.json) */
    requiredBackendVersion?: string;
    /** semver range for the frontend (package.json of core/frontend, compiled into the bundle) */
    requiredFrontendVersion?: string;
    /** semver range for the native app (Android/iOS versionName) – modules using native interfaces; not checked on web/Electron */
    requiredFrameworkVersion?: string;
}

export interface IModulManifestWithDownload extends IModulManifest {
    downloadUrl: string;
    /** SHA-256 of `frontend.zip` */
    hash: string;
    /** Signature of the license server (`kf-module+jwt`), missing = unsigned module */
    signature?: string;
}

export interface IModulIntegrity {
    id: string;
    version: string;
    algorithm: "sha256" | string;
    createdAt?: Date | string;
    files: Record<string, string>;
    /** SHA-256 of the `integrity.json` inside `frontend.zip` */
    frontendIntegrity?: string;
    /** Signature of the license server (`kf-module+jwt`). It contains all hashes itself, `files` only counts without it. */
    signature?: string;
}

/**
 * Why a module was not loaded: `unsigned` = no signature and the license doesn't allow it, `signature` = signature invalid,
 * `files` = files changed, missing or unknown, `invalid` = manifest or integrity file unusable
 */
export type ModuleRejectionReason = "unsigned" | "signature" | "files" | "invalid";

/** Installed module the server didn't load (administration) */
export interface IRejectedModule {
    id: string;
    name?: string;
    version?: string;
    reason: ModuleRejectionReason;
    message: string;
}