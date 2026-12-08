import {IDefaultResponse} from "./helper/DefaultResponse";
import {ISearchResponse} from "./helper/SearchResponse";
import {IDatabaseEntry} from "../definations/helper/DatabaseEntry";
import {IEffectivePermissions, IPermissionGrant, IRole, RoleListFilter} from "../definations/Role";
import {ICustomer, ISsoIdP} from "../definations/Customer";
import {CustomerObject} from "../definations/CustomerObject";
import {IUser} from "../definations/User";
import {IScopeDefinition} from "../definations/Scopes";

/** Entities that are needed to display the context ("Bezug") of roles / permissions. */
export interface IPermissionEntities {
    customers: Record<string, IDatabaseEntry<ICustomer>>;
    objects: Record<string, IDatabaseEntry<CustomerObject>>;
    users: Record<string, IDatabaseEntry<IUser>>;
    roles: Record<string, IDatabaseEntry<IRole>>;
}

export interface IRoleEntities extends IPermissionEntities {
    /** Number of members (manual + SSO) per role id. */
    memberCounts: Record<string, number>;
}

export type RolesResponse = ISearchResponse<IDatabaseEntry<IRole>, IRoleEntities> & {
    /** Number of hits per filter (chips in the UI), calculated with the same search text. */
    facets?: Partial<Record<RoleListFilter, number>>;
};
export type RoleResponse = IDefaultResponse<IDatabaseEntry<IRole>, IRoleEntities>;
export type RoleMembersResponse = ISearchResponse<IDatabaseEntry<IUser>, { customers: Record<string, IDatabaseEntry<ICustomer>> }>;

export type PermissionsResponse = ISearchResponse<IDatabaseEntry<IPermissionGrant>, IPermissionEntities>;
export type PermissionResponse = IDefaultResponse<IDatabaseEntry<IPermissionGrant>, IPermissionEntities>;
export type EffectivePermissionsResponse = IDefaultResponse<IEffectivePermissions, IPermissionEntities>;

export interface ISsoConfig extends Omit<ISsoIdP, "clientSecret"> {
    hasClientSecret: boolean;
    /** Redirect URI that has to be registered at the IdP */
    redirectUri: string;
}

export interface ISsoTestResult {
    success: boolean;
    issuer?: string;
    authorizationEndpoint?: string;
    message?: string;
}
export type SsoTestResponse = IDefaultResponse<ISsoTestResult>;
export type SsoConfigResponse = IDefaultResponse<ISsoConfig | null, { roles: Record<string, IDatabaseEntry<IRole>>; redirectUri: string }>;

/** Catalog of all permissions that can be granted (core + loaded modules), `entities.modules` = names of the modules */
export type ScopeDefinitionsResponse = ISearchResponse<IScopeDefinition, { modules: Record<string, { name: string }> }>;
