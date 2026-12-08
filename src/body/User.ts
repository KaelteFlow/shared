import {IUser} from "../definations/User";

export type CreateUserBody = Omit<IUser, "password" | "passwordUpdatedAt" | "mustChangePassword" | "ssoId" | "ssoRoles" | "ssoGroups" | "ssoSyncedAt" | "roles" | "skills" | "avatar"> & {
    roles?: string[];
    sendInvite?: boolean;
};

export type UpdateUserBody = Partial<Omit<CreateUserBody, "sendInvite">>;