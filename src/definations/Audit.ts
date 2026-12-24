/**
 * Global audit log (see PLAN-Audit.md). Types only – the logic lives in the core (`core/backend/src/audit/`).
 * Entries are only appended and expire after the setting `system.audit-retention-days` (default 730).
 */

export type AuditOutcome = "success" | "denied" | "failed";
export const AuditOutcomes: AuditOutcome[] = ["success", "denied", "failed"];

/** Filter chips of the audit list: all or one outcome */
export type AuditListFilter = "all" | AuditOutcome;
export const AuditListFilters: AuditListFilter[] = ["all", "success", "denied", "failed"];

export type AuditOperation = "create" | "update" | "delete";

export interface IAuditActor {
    kind: "user" | "customer" | "integration" | "system";
    user?: string;
    /** Name at the time of the action */
    name?: string;
}

export interface IAuditTarget {
    type: string;
    id?: string;
    label?: string;
}

export interface IAuditChange {
    /** Path of the field, e.g. `location.city` */
    field: string;
    before?: unknown;
    after?: unknown;
    /** Secret field: changed, but the values aren't stored */
    redacted?: boolean;
}

/** One record the request changed in the database (also follow-up changes, e.g. groups of a deleted customer) */
export interface IAuditRecord {
    /** `kfAudit.type` of the schema, e.g. "customer" */
    type: string;
    id: string;
    label?: string;
    operation: AuditOperation;
    /** update: changed fields with old and new value */
    changes?: IAuditChange[];
    /** create: new state, delete: last state */
    snapshot?: Record<string, unknown>;
    /** Values or the snapshot were shortened */
    truncated?: boolean;
    /** Bulk change of more records than are listed one by one */
    count?: number;
}

export interface IAuditRequest {
    method: string;
    /** Route pattern (never the address: it may contain tokens), e.g. `/v1/customers/:customer` */
    route: string;
    ip?: string;
    userAgent?: string;
    /** `X-KF-Device` of the apps */
    device?: string;
    /** Sent from the offline storage of an app (`X-KF-Integrity`) */
    offline?: boolean;
}

export interface IAuditFile {
    file: string;
    name?: string;
    /** e.g. "Rückgabefoto" */
    label?: string;
}

export interface IAuditEntry {
    /** e.g. `customers.update`; actions of modules start with the module id */
    action: string;
    /** Missing = core */
    module?: string;
    outcome: AuditOutcome;
    /** HTTP status */
    status?: number;
    /** Error message of denied / failed */
    message?: string;
    actor: IAuditActor;
    target?: IAuditTarget;
    /** Sent data, secrets removed and shortened */
    body?: Record<string, unknown>;
    /** Names of the sent fields */
    fields?: string[];
    /** Everything the request changed in the database */
    records?: IAuditRecord[];
    /** Short text, max. 500 characters */
    summary?: string;
    /** References to files, no copies */
    files?: IAuditFile[];
    request?: IAuditRequest;
    createdAt?: Date;
}

/** Label of an action for the audit list */
export interface IAuditActionDefinition {
    action: string;
    label: string;
    group: string;
}

/** Schema option that switches on the comparison of changes for a Mongoose schema (`new Schema({...}, { kfAudit: {...} })`). */
export interface IAuditSchemaConfig {
    /** Type of the records, e.g. "customer" */
    type: string;
    /** Field shown as name of the record (stays readable after it was deleted) */
    label?: string;
    /** Fields that are never compared (computed counters, caches) */
    exclude?: string[];
}

export interface IAuditSchemaOptions {
    kfAudit?: IAuditSchemaConfig;
}

/** Action of changes without `@Audit` (forgotten route, cron job, mail polling) */
export const AUDIT_DATA_CHANGE_ACTION = "data.change";
/** Default of the setting `system.audit-retention-days` */
export const AUDIT_DEFAULT_RETENTION_DAYS = 730;
/** Smallest allowed value of the setting `system.audit-retention-days` */
export const AUDIT_MIN_RETENTION_DAYS = 30;
