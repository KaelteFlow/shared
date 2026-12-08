export interface IServerManifest {
    readonly maintenance: boolean;
    readonly maintenanceMessage?: string;

    readonly backendVersion: string;
    readonly requiredFrameworkVersion: string;
    readonly requiredFrontendVersion: string;

    readonly configuration: IAppConfiguration;
    readonly expires: number;
}

export interface IAppConfiguration {
    readonly name: string;
    readonly admin: string;
    readonly adminEmail: string;
    /**
     * Exchangeable app logos. Every entry is either an absolute URL (`https://…`) or a path on the
     * backend server (e.g. `/branding/logo.svg`), which the app resolves against the API server.
     * Missing entries fall back to the logos bundled with the app.
     */
    readonly logos?: IAppLogos;
    readonly turnstileSiteKey: string;
    /** Company data, e.g. printed on tool labels ("found it? please return to …"). */
    readonly company?: ICompanyInfo;
}

export interface IAppLogos {
    /** Full logo for the light theme. */
    readonly light?: string;
    /** Full logo for the dark theme. */
    readonly dark?: string;
    /** Small/square logo (collapsed sidebar, mobile header) for the light theme. */
    readonly miniLight?: string;
    /** Small/square logo (collapsed sidebar, mobile header) for the dark theme. */
    readonly miniDark?: string;
}

export type AppLogoVariant = keyof IAppLogos;

export const APP_LOGO_VARIANTS: readonly AppLogoVariant[] = ['light', 'dark', 'miniLight', 'miniDark'];

export interface ICompanyInfo {
    readonly name: string;
    readonly street?: string;
    readonly zip?: string;
    readonly city?: string;
    readonly phone?: string;
    readonly email?: string;
    readonly website?: string;
}