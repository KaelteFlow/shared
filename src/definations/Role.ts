import {IFineGradedScope, IFineGradedScopeContext, ScopeName} from "./Scopes";

/**
 * Local group ("Gruppe"). A group has a context ("Bezug") exactly like a single permission:
 * every scope of the group is granted within the group's context.
 *
 * Examples:
 *  - `{ name: "Techniker", context: {} }` → global group
 *  - `{ name: "Hausverwaltung Kunde A", context: { customer: "A" } }` → only valid for customer A
 *  - `{ name: "Betreiber Objekt X", context: { object: "X" } }` → only valid for object X (and its systems)
 */
export interface IRole {
    name: string;
    description?: string;
    context: IFineGradedScopeContext;
    scopes: ScopeName[];
}

/**
 * Filter of the group list ("Bezug" of the group):
 *  - `global`: company wide groups (no customer)
 *  - `customer`: groups of a customer (without object)
 *  - `object`: groups of an object (or one of its systems)
 */
export type RoleListFilter = "all" | "global" | "customer" | "object";
export const RoleListFilters: RoleListFilter[] = ["all", "global", "customer", "object"];

/** Single permission ("Einzelrecht") granted directly to one account. */
export interface IPermissionGrant {
    user: string;
    scope: ScopeName;
    context: IFineGradedScopeContext;
    createdBy?: string;
}

export type EffectiveScopeSource = "account-type" | "account" | "role" | "sso-role";

export interface IEffectiveScope extends IFineGradedScope {
    source: {
        type: EffectiveScopeSource;
        id?: string;
        name?: string;
    };
}

export interface IEffectivePermissions {
    user: string;
    roles: string[];
    ssoRoles: string[];
    ssoGroups: string[];
    ssoSyncedAt?: Date;
    scopes: IEffectiveScope[];
}
