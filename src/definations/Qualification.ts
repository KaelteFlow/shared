import {IDatabaseEntry} from "./helper/DatabaseEntry";
import {FileWithDownload} from "./File";
import {IDefaultResponse} from "../responses/helper/DefaultResponse";
import {ISearchResponse} from "../responses/helper/SearchResponse";

/**
 * Entry of the qualification list (administration "Qualifikationen"), e.g. "Fortbildung Hebebühnen".
 * Employees of the own company get qualifications assigned from this list.
 */
export interface IQualificationType {
    name: string;
    description?: string;
    /** Font Awesome icon (e.g. `fa-person-digging`), optional. */
    icon?: string;
    /** Default validity in months: pre-fills "gültig bis" from "erworben am" when assigning. */
    validityMonths?: number;
    /**
     * Employees may maintain this qualification themselves ("Meine Qualifikationen"): add it, upload / scan
     * certificates. Dates of entries created by the administration stay read only for them.
     */
    selfUpload?: boolean;
    /**
     * Groups (role ids) the qualification belongs to: it is **required** for their members (missing = shown on the
     * account page, in the account filter and reminded), and self-service (`selfUpload`) is only open to them.
     * Without groups it is optional and open to every employee. The administration can assign it to anybody
     * ("manuell zugeordnet").
     */
    roles?: string[];
    /**
     * Review required ("Prüfpflicht"): every new or changed entry has to be checked by somebody with
     * GET_QUALIFICATION_FILES (approve / reject with reason). Pending reviews are reminded weekly.
     */
    reviewRequired?: boolean;
}

/** Review of an entry: open, approved, rejected (= invalid, with reason – the employee is reminded to update it). */
export type QualificationReviewStatus = "pending" | "approved" | "rejected";
export const QualificationReviewStatusLabels: Record<QualificationReviewStatus, string> = {
    pending: "Prüfung ausstehend",
    approved: "Geprüft",
    rejected: "Abgelehnt",
};

export interface IQualificationReview {
    status: QualificationReviewStatus;
    /** Reason of a rejection (shown to the employee) */
    reason?: string;
    /** Reviewer and date of the decision */
    by?: string;
    at?: Date | string;
}

export interface ReviewQualificationBody {
    decision: "approved" | "rejected";
    /** Required for `rejected` */
    reason?: string;
}

export const QUALIFICATION_REVIEW_REASON_MAX_LENGTH = 1000;

/** The qualification belongs to the groups of the account (or to nobody in particular). */
export function qualificationForRoles(type: Pick<IQualificationType, "roles">, userRoles: string[]): boolean {
    return !type.roles?.length || type.roles.some(role => userRoles.includes(role));
}

// ============================================================================
// Obligation per employee
// ============================================================================

/**
 * Obligation of a single employee (`qualification_assignment`, one per employee and qualification):
 *  - `required` = Pflicht for him alone (assigned on the account card), also without entry; ends with
 *    "Pflicht aufheben" or when the administration deletes his entry
 *  - `exempt` = "außer Kraft" (no longer responsible): no Pflicht even if his group prescribes it; the entry stays
 *    as history, but no review, no reminders, no "fehlt"
 */
export type QualificationAssignmentMode = "required" | "exempt";
export const QUALIFICATION_ASSIGNMENT_REASON_MAX_LENGTH = 500;

export interface IQualificationAssignment {
    user: string;
    type: string;
    mode: QualificationAssignmentMode;
    reason?: string;
    by?: string;
    at?: Date | string;
}

export interface QualificationAssignmentBody {
    /** `null` = remove (back to the rule of the groups) */
    mode: QualificationAssignmentMode | null;
    reason?: string;
}

/**
 * Obligation of an employee for a qualification:
 * `group` = prescribed by one of his groups, `individual` = assigned to him alone, `exempt` = außer Kraft,
 * `undefined` = voluntary (no "fehlt"; an entry is still reviewed with Prüfpflicht and reminded before expiry).
 */
export type QualificationObligation = "group" | "individual" | "exempt";

export function qualificationObligation(type: Pick<IQualificationType, "roles">, userRoles: string[], mode?: QualificationAssignmentMode | null): QualificationObligation | undefined {
    if (mode === "exempt") return "exempt";
    if (mode === "required") return "individual";
    return type.roles?.length && type.roles.some(role => userRoles.includes(role)) ? "group" : undefined;
}

export const QualificationObligationLabels: Record<QualificationObligation, string> = {
    group: "Pflicht (Gruppe)",
    individual: "Pflicht (einzeln zugewiesen)",
    exempt: "Außer Kraft",
};

/**
 * Required qualifications the employee doesn't have yet: types bound to one of his groups or assigned to him alone,
 * without an entry and not außer Kraft. (An expired entry counts as present – that is the status "abgelaufen".)
 * `assignments` = mode per type id of this employee.
 */
export function missingQualificationTypes(
    types: { _id: string; roles?: string[] }[], userRoles: string[], held: string[], assignments: Record<string, QualificationAssignmentMode> = {},
): string[] {
    const have = new Set(held.map(String));
    return types.filter(type => {
        const obligation = qualificationObligation(type, userRoles, assignments[String(type._id)]);
        return (obligation === "group" || obligation === "individual") && !have.has(String(type._id));
    }).map(type => String(type._id));
}

/** Qualification of an employee (own company / internal account), optionally with certificates (images, PDFs …). */
export interface IUserQualification {
    user: string;
    /** Id of the qualification type. */
    type: string;
    acquiredAt?: Date | string;
    /** Without date the qualification doesn't expire. */
    validUntil?: Date | string;
    note?: string;
    /** File ids (purpose `qualification`). */
    files: string[];
    /** Account that created the entry (the employee itself = self-service entry). */
    createdBy?: string;
    /** Review (only for qualifications with `reviewRequired`, or once reviewed) */
    review?: IQualificationReview;
}

/** Qualification of an employee as far as it matters for checks (type + expiry date). */
export interface IStaffQualification {
    type: string;
    validUntil?: Date | string | null;
}

/** Short entry of the qualification list for selections. */
export interface IQualificationOption {
    _id: string;
    name: string;
    icon?: string;
}

export interface UserQualificationBody {
    type: string;
    /** `null` removes the value (update). */
    acquiredAt?: string | null;
    validUntil?: string | null;
    note?: string | null;
    files?: string[];
}

/** `reviewRequired`: switching it on puts all entries without review into "pending". */
export type QualificationTypeBody = Partial<Omit<IQualificationType, "description" | "icon" | "validityMonths" | "roles">> & {
    /** Replaces the groups; empty / `null` = for everybody */
    roles?: string[] | null;
    description?: string | null;
    icon?: string | null;
    validityMonths?: number | null;
};

/** Status of a qualification by its expiry date. */
export type QualificationStatus = "valid" | "expiring" | "expired";

/** Days before the expiry date a qualification counts as "läuft bald ab". */
export const QUALIFICATION_EXPIRING_DAYS = 60;

export function qualificationStatus(validUntil: Date | string | undefined | null, now = new Date()): QualificationStatus {
    if (!validUntil) return "valid";
    const until = new Date(validUntil);
    // valid including the whole expiry day
    const end = new Date(until.getFullYear(), until.getMonth(), until.getDate() + 1).getTime();
    if (end <= now.getTime()) return "expired";
    if (end - now.getTime() <= QUALIFICATION_EXPIRING_DAYS * 24 * 60 * 60 * 1000) return "expiring";
    return "valid";
}

export type QualificationTypesResponse = ISearchResponse<IDatabaseEntry<IQualificationType>, { usage?: Record<string, number> }>;
export type QualificationTypeResponse = IDefaultResponse<IDatabaseEntry<IQualificationType>>;

export interface IUserQualificationEntities {
    types: Record<string, IDatabaseEntry<IQualificationType>>;
    /** Certificates with download link – empty if the reader may not see them (see `filesHidden`) */
    files: Record<string, IDatabaseEntry<FileWithDownload>>;
    /** Certificates exist but are confidential for the reader (needs GET_QUALIFICATION_FILES) */
    filesHidden?: boolean;
    /** Groups of the employee – a qualification bound to other groups is "manuell zugeordnet" */
    roles?: string[];
    /** Required qualifications (by his groups or assigned to him) without entry – ids of `types` (also contained there) */
    missing?: string[];
    /** Obligation per type id (only types with group / individual Pflicht or außer Kraft; others are voluntary) */
    obligations?: Record<string, QualificationObligation>;
    /** Individual assignments of the employee per type id (reason / who / when of "Pflicht" and "außer Kraft") */
    assignments?: Record<string, IQualificationAssignment>;
}
export type UserQualificationsResponse = IDefaultResponse<IDatabaseEntry<IUserQualification>[], IUserQualificationEntities>;
export type UserQualificationResponse = IDefaultResponse<IDatabaseEntry<IUserQualification>, IUserQualificationEntities>;

// ============================================================================
// Filter of the account list
// ============================================================================

/**
 * `?qualificationStatus=` of the account list: valid = not expired (incl. "läuft bald ab");
 * missing = required by the groups, but no entry (with `qualification`: this one, otherwise any).
 */
export type QualificationStatusFilter = "valid" | "expiring" | "expired" | "missing" | "pending" | "rejected";
export const QualificationStatusFilters: QualificationStatusFilter[] = ["valid", "expiring", "expired", "missing", "pending", "rejected"];

// ============================================================================
// Reminders (e-mail + push + bell) of the own account
// ============================================================================

/** Notification categories (bell / push on / off is stored by the notification center). */
export const QUALIFICATION_NOTIFICATION_CATEGORY = "core.qualifications";
export const QUALIFICATION_TEAM_NOTIFICATION_CATEGORY = "core.qualifications-team";
/** Weekly (Monday) reminder of the pending reviews for reviewers (GET_QUALIFICATION_FILES) */
export const QUALIFICATION_REVIEW_NOTIFICATION_CATEGORY = "core.qualifications-review";

/** Selectable lead times in days. */
export const QUALIFICATION_REMINDER_DAYS = [7, 14, 30, 60, 90] as const;

export interface IQualificationReminderSettings {
    /** Reminders for the own qualifications. */
    enabled: boolean;
    /** Remind this many days before the expiry date (another reminder follows when it has expired). */
    daysBefore: number;
    email: boolean;
    push: boolean;
    /** Reminders for the qualifications of all employees (only with MANAGE_QUALIFICATIONS). */
    team: boolean;
}

export const DEFAULT_QUALIFICATION_REMINDER_SETTINGS: IQualificationReminderSettings = {
    enabled: true,
    daysBefore: 30,
    email: true,
    push: true,
    team: true,
};

export interface QualificationReminderSettingsResponse extends IDefaultResponse<IQualificationReminderSettings> {
    /** push usable on this server (license) */
    pushAvailable: boolean;
    /** the account has an e-mail address */
    hasEmail: boolean;
    /** may receive the reminders of all employees (MANAGE_QUALIFICATIONS) */
    canTeam: boolean;
}

/** Qualifications to review (`GET /qualification-reviews?filter=pending|rejected`), with the employees in `entities.users`. */
export type QualificationReviewsResponse = ISearchResponse<IDatabaseEntry<IUserQualification>, IUserQualificationEntities & {
    users: Record<string, { _id: string; firstName?: string; name: string }>;
}>;

/** GET /v1/account/qualifications: own qualifications; `employee` = qualifications are kept for this account. */
export type MyQualificationsResponse = UserQualificationsResponse & { employee: boolean };
