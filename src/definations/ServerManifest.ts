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
    readonly logo?: string;
    readonly turnstileSiteKey: string;
    /** Company data, e.g. printed on tool labels ("found it? please return to …"). */
    readonly company?: ICompanyInfo;
}

export interface ICompanyInfo {
    readonly name: string;
    readonly street?: string;
    readonly zip?: string;
    readonly city?: string;
    readonly phone?: string;
    readonly email?: string;
    readonly website?: string;
}