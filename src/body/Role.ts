import {IRole, IPermissionGrant} from "../definations/Role";
import {ISsoIdP} from "../definations/Customer";

export type CreateRoleBody = IRole;
export type UpdateRoleBody = Partial<IRole>;

export interface RoleMemberBody {
    user: string;
}

export type CreatePermissionBody = Omit<IPermissionGrant, "createdBy">;

/** `clientSecret` is optional: if omitted, the stored secret is kept. */
export type UpdateSsoConfigBody = ISsoIdP;
