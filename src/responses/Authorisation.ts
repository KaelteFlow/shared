import {AuthMethod} from "../definations/Authorisation";
import {UserType} from "../definations/User";

export interface IAuthCheckMailResponse {
    method: AuthMethod;
    url?: string;
}

export interface IAuthSessionResponse {
    token: string;
}

export interface IAuthWebAuthnResponse {
    token: string;
    options: PublicKeyCredentialRequestOptionsJSON;
}

/** Prefilled data of an invitation (profile entered by the office). */
export interface IAuthInviteInfoResponse {
    user: {
        type: UserType;
        firstName?: string;
        name: string;
        email: string;
        phone?: string;
        mobile?: string;
        department?: string;
        position?: string;
    };
    /** Name of the company the account belongs to */
    customer?: string;
    /** The account already has a password (e.g. invitation sent again) - setting a new one is optional */
    hasPassword: boolean;
    /** The login is handled by the identity provider of the company - no local password */
    sso: boolean;
    /** Name fields are managed by the identity provider */
    ssoLinked: boolean;
}

/** Without token the account logs in via SSO (`sso: true`). */
export interface IAuthInviteResponse {
    token?: string;
    sso?: boolean;
}
