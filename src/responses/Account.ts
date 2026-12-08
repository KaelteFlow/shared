import {IDefaultResponse} from "./helper/DefaultResponse";
import {IDatabaseEntry} from "../definations/helper/DatabaseEntry";
import {IUser} from "../definations/User";
import {ICustomer} from "../definations/Customer";

/** Own account ("Einstellungen") */
export interface IOwnAccount {
    user: IDatabaseEntry<IUser>;
    /** Account has a local password */
    hasPassword: boolean;
    /** Account is linked with an identity provider (SSO). Name, password and passkeys are managed there. */
    ssoLinked: boolean;
    /** PUT_OWN_ACCOUNT (or PUT_ACCOUNTS) for the own account */
    canEditProfile: boolean;
    /** Local login methods (password, passkeys) can be managed */
    canManageCredentials: boolean;
    mustChangePassword: boolean;
}
export type OwnAccountResponse = IDefaultResponse<IOwnAccount, { customer?: IDatabaseEntry<ICustomer> }>;

export interface IAccountSession {
    _id: string;
    address: string;
    userAgent: string;
    createdAt: Date;
    /** Session of the current request */
    current: boolean;
}
export type AccountSessionsResponse = IDefaultResponse<IAccountSession[]>;

export interface IAccountSecurityKey {
    _id: string;
    name?: string;
    createdAt: Date;
    lastUsedAt?: Date;
}
export type SecurityKeysResponse = IDefaultResponse<IAccountSecurityKey[]>;
export type SecurityKeyResponse = IDefaultResponse<IAccountSecurityKey>;

export interface ISecurityKeyRegistration {
    token: string;
    /** PublicKeyCredentialCreationOptionsJSON */
    options: any;
}
export type SecurityKeyRegistrationResponse = IDefaultResponse<ISecurityKeyRegistration>;
