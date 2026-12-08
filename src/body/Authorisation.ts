export interface IAuthCheckMailBody {
    email: string;
    redirectTo?: string;
    captcha: string;
    native: boolean;
}

export interface IAuthPasswordBody {
    email: string;
    password: string;
    captcha: string;
}

export interface IAuthCodeBody {
    email: string;
    captcha: string;
}

export interface IAuthCodeConfirmBody {
    token: string;
    code: string;
    captcha: string;
}

export interface IAuthPasswordResetBody {
    email: string;
    captcha: string;
}

export interface IAuthPasswordResetConfirmBody {
    token: string;
    password: string;
    /** Not needed, the token of the e-mail is the proof */
    captcha?: string;
}

export interface IAuthInviteInfoBody {
    token: string;
}

/**
 * Accepts an invitation: the invited person can correct the profile data entered by the office and sets a password.
 * The password is required unless the account already has one or logs in via SSO (not allowed there).
 */
export interface IAuthInviteBody {
    token: string;
    password?: string;

    firstName?: string | null;
    name?: string;
    phone?: string | null;
    mobile?: string | null;
    department?: string | null;
    position?: string | null;
}

export interface IAuthWebAuthnChallengeBody {
    id: string;
    token: string;
    response: any;
}