import {SettingValue} from "../definations/Setting";

/** PUT /v1/settings */
export interface UpdateSettings {
    changes?: { key: string; value: SettingValue }[];
    /** Back to the default */
    resets?: string[];
    /** `loadedAt` of the last answer */
    loadedAt?: string;
    /** Only for new Turnstile keys: token of the captcha solved with the new site key */
    captcha?: string;
}

/** POST /v1/settings/images */
export interface UploadSettingImage {
    /** Setting the picture is for */
    key: string;
    /** Content of the file, base64 */
    data: string;
}

/** POST /v1/settings/test-mail: settings of the page that are not saved yet */
export type SendTestMail = Pick<UpdateSettings, "changes" | "resets">;
