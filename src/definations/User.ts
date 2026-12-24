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

    /**
     * Deactivated accounts can't log in and are hidden in lists and selections. They are never deleted, so histories
     * stay readable (`DELETE /users/:id` deactivates). Missing / `null` = active.
     */
    deactivatedAt?: Date | null;
    /** Account that deactivated it */
    deactivatedBy?: string;
    /** Personal data removed (only external accounts, can't be undone) */
    anonymizedAt?: Date | null;
}

/** Error code of a login / action refused because the account is deactivated */
export const ACCOUNT_DEACTIVATED = "ACCOUNT_DEACTIVATED";
/** Name of anonymized accounts */
export const ANONYMIZED_ACCOUNT_NAME = "Anonymisierter Account";

/** Filter chips of the account list: all or one account type (active accounts), or the deactivated ones. */
export type UserListFilter = "all" | UserType | "deactivated";
export const UserListFilters: UserListFilter[] = ["all", "admin_account", "account", "shadow_account", "deactivated"];
