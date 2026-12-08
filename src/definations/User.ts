export type UserType = "admin_account" | "account" | "shadow_account"
export const UserTypes: UserType[] = ["admin_account", "account", "shadow_account"];

export interface IUser {
    type: UserType;
    firstName?: string;
    name: string;

    // Contact
    email?: string;
    phone?: string;
    mobile?: string;

    department?: string;
    position?: string;

    // Customer binding
    customer?: string,

    // Auth
    password?: string;
    passwordUpdatedAt?: Date;
    mustChangePassword?: boolean;
    /** Last accepted invitation - invitation links issued before are invalid. */
    inviteAcceptedAt?: Date;
    ssoId?: string;

    // Perms + Skills
    /** Manually assigned local groups (role ids). */
    roles: string[];
    /** Local groups resolved from the IdP groups on the last SSO login (read-only, overwritten on every SSO login). */
    ssoRoles?: string[];
    /** Raw groups delivered by the IdP on the last SSO login. */
    ssoGroups?: string[];
    ssoSyncedAt?: Date;
    skills?: string[];

    avatar?: string;

    /**
     * File id of the photographed business card the contact data was captured from (app scan).
     * Kept for later checks only, it isn't listed anywhere.
     */
    businessCard?: string;
}

/** Filter chips of the account list: all or one account type. */
export type UserListFilter = "all" | UserType;
export const UserListFilters: UserListFilter[] = ["all", "admin_account", "account", "shadow_account"];
