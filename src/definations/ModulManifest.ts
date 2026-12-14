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
    hash: string;
}

export interface IModulIntegrity {
    id: string;
    version: string;
    algorithm: "sha256" | string;
    createdAt: Date | string;
    files: Record<string, string>;
}