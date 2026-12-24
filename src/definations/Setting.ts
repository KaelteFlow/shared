import {ScopeName} from "./Scopes";

/**
 * Central settings (see PLAN-Einstellungen.md). Types only – the logic lives in the core (`core/backend/src/settings/`).
 * Defaults are part of the definitions in the code, the database only holds values that were changed.
 */

/** `object`: structured value with its own page / endpoint (e.g. rate limits), only for `managed` settings of the core */
export type SettingType = "text" | "multiline" | "number" | "boolean" | "select" | "email" | "url" | "color" | "cron" | "secret" | "image" | "object";

export type SettingValue = string | number | boolean | Record<string, unknown> | null;

/** Rules and texts of an `image` */
export interface ISettingImageRules {
    formats: ("svg" | "png")[];
    /** Recommended size in pixels */
    width: number;
    height: number;
    /** Where the picture is seen, for the preview. `brand` = on the color of the e-mails */
    backgrounds: ("light" | "dark" | "brand")[];
}

/** Largest file of an `image`. As base64 it still fits through a proxy that allows 1 MB (default of nginx). */
export const SETTING_IMAGE_MAX_BYTES = 500 * 1024;

export interface ISettingDefinition {
    /** Lower case with dots, e.g. `company.name`. Modules leave out their id, the core puts `<module id>.` in front. */
    key: string;
    label: string;
    /** Help text below the field */
    description?: string;
    /** Key of the area, see {@link ISettingArea} */
    area: string;
    type: SettingType;
    /** Applies as long as nothing else is saved. Not possible for secrets. */
    default?: SettingValue;
    /** Values of `select` */
    options?: { value: string; label: string }[];
    /** Smallest / largest value of `number` */
    min?: number;
    max?: number;
    /** Only whole numbers */
    integer?: boolean;
    /** Regular expression the whole text has to match */
    pattern?: string;
    /** e.g. "Tage" */
    unit?: string;
    /** Only for `image` */
    image?: ISettingImageRules;
    /** Can't be saved empty, shown as incomplete without a value */
    required?: boolean;
    /** Incomplete if one of these settings (full keys, modules without their id) has a value and this one hasn't */
    requiredWith?: string[];
    /** Secrets: have to be entered again if one of these settings changes (e.g. password ← server) */
    boundTo?: string[];
    /** Folded away in the interface */
    advanced?: boolean;
    /** Only applies after a restart of the server */
    restart?: boolean;
    /** Has to be confirmed before saving */
    warning?: string;
    /** Has its own page / endpoint, can't be changed with `PUT /v1/settings` */
    managed?: boolean;
    /** Variable of the .env that is taken over once */
    env?: string;
}

export interface ISettingArea {
    /** Own areas of modules get `<module id>.` in front, like the settings */
    key: string;
    label: string;
    /** Font Awesome class */
    icon: string;
    order?: number;
    /** Right for the settings of this area. `MANAGE_SETTINGS` always works, without `scope` only that one does. Not for areas of modules, see `settingsScope`. */
    scope?: ScopeName;
}

/** `environment`: the .env applies because of `KF_SETTINGS_FROM_ENV`, can't be changed */
export type SettingSource = "default" | "database" | "environment";

/** `missing`: required but empty, `unreadable`: secret that can't be decrypted anymore, has to be entered again, `file-missing`: picture that is not on the server anymore */
export type SettingProblem = "missing" | "unreadable" | "file-missing";

/** Entry of `GET /v1/settings` */
export interface ISettingEntry {
    key: string;
    /** Id of the module, missing = core */
    module?: string;
    definition: Omit<ISettingDefinition, "env">;
    /** Never set for secrets */
    value?: SettingValue;
    isSet: boolean;
    source: SettingSource;
    problem?: SettingProblem;
    updatedAt?: Date;
    /** Id of the account */
    updatedBy?: string;
}

/** Loaded module that has settings */
export interface ISettingModule {
    id: string;
    name: string;
}

export interface ISettings {
    areas: ISettingArea[];
    modules: ISettingModule[];
    entries: ISettingEntry[];
    /** Send it back when saving: changes other accounts made since then are not overwritten */
    loadedAt: Date;
}

/** Addresses of the .env, only shown */
export interface ISettingsServerInfo {
    appHost: string;
    publicHost: string;
    version: string;
}

/** Changes of a module to its own settings, each runs once. Keys without the module id. */
export interface ISettingMigration {
    /** Unique within the module */
    name: string;
    /** old key → new key, the value is kept */
    rename?: Record<string, string>;
    remove?: string[];
}

/** 400: `errors` = message per key */
export const SETTINGS_INVALID = "SETTINGS_INVALID";
/** 409: `keys` were changed by somebody else in the meantime */
export const SETTINGS_CONFLICT = "SETTINGS_CONFLICT";
