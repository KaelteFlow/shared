import {AuditListFilter, IAuditActionDefinition, IAuditEntry} from "../definations/Audit";
import {IDatabaseEntry} from "../definations/helper/DatabaseEntry";
import {IUser} from "../definations/User";
import {ISearchResponse} from "./helper/SearchResponse";

export interface IAuditEntities {
    /** Accounts of the actors that still exist (by id) */
    users: Record<string, IDatabaseEntry<IUser>>;
    /** Labels of all known actions (core and loaded modules) by action */
    actions: Record<string, IAuditActionDefinition>;
}

/** GET /v1/audit-entries */
export type AuditEntriesResponse = ISearchResponse<IDatabaseEntry<IAuditEntry>, IAuditEntities> & { facets?: Partial<Record<AuditListFilter, number>> };
