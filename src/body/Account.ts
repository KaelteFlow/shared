import {IUser} from "../definations/User";

/** Fields of the own profile that can be changed with PUT_OWN_ACCOUNT. */
export type OwnAccountProfileField = "firstName" | "name" | "phone" | "mobile" | "department" | "position";
export const OwnAccountProfileFields: OwnAccountProfileField[] = ["firstName", "name", "phone", "mobile", "department", "position"];

/** `null` removes an optional value. Name fields of SSO accounts are managed by the identity provider. */
export type UpdateOwnAccountBody = { [K in OwnAccountProfileField]?: IUser[K] | null };

export interface ChangeOwnPasswordBody {
    /** Required if the account already has a password */
    currentPassword?: string;
    newPassword: string;
    /** Log out all other sessions (default: true) */
    logoutOtherSessions?: boolean;
}

export interface RegisterSecurityKeyBody {
    /** Token of the registration options */
    token: string;
    /** Readable name, e.g. "MacBook" */
    name?: string;
    /** RegistrationResponseJSON of the browser / app */
    response: any;
}

export interface RenameSecurityKeyBody {
    name: string;
}
