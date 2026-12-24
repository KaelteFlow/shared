import {ISettings, ISettingsServerInfo} from "../definations/Setting";
import {IDatabaseEntry} from "../definations/helper/DatabaseEntry";
import {IUser} from "../definations/User";
import {IDefaultResponse} from "./helper/DefaultResponse";

export interface ISettingsEntities {
    /** Accounts that changed settings (by id) */
    users: Record<string, IDatabaseEntry<IUser>>;
    /** Only with the right for the area "System" */
    server?: ISettingsServerInfo;
}

/** GET / PUT /v1/settings */
export type SettingsResponse = IDefaultResponse<ISettings, ISettingsEntities>;

/** POST /v1/settings/test-mail */
export interface ITestMailResult {
    ok: boolean;
    /** Address the mail was sent to */
    to: string;
    /** Error of the mail server */
    message?: string;
}
export type TestMailResponse = IDefaultResponse<ITestMailResult>;

/** POST /v1/settings/images: the picture is used once `value` is saved in the setting */
export interface ISettingImageResult {
    value: string;
    width: number;
    height: number;
    /** What could look bad, the picture can be used anyway */
    hints: string[];
}
export type SettingImageResponse = IDefaultResponse<ISettingImageResult>;
