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
}

export interface UserQualificationBody {
    type: string;
    /** `null` removes the value (update). */
    acquiredAt?: string | null;
    validUntil?: string | null;
    note?: string | null;
    files?: string[];
}

export type QualificationTypeBody = Partial<Omit<IQualificationType, "description" | "icon" | "validityMonths">> & {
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
    files: Record<string, IDatabaseEntry<FileWithDownload>>;
}
export type UserQualificationsResponse = IDefaultResponse<IDatabaseEntry<IUserQualification>[], IUserQualificationEntities>;
export type UserQualificationResponse = IDefaultResponse<IDatabaseEntry<IUserQualification>, IUserQualificationEntities>;

// ============================================================================
// Filter of the account list
// ============================================================================

/** `?qualificationStatus=` of the account list: valid = not expired (incl. "läuft bald ab"). */
export type QualificationStatusFilter = "valid" | "expiring" | "expired";
export const QualificationStatusFilters: QualificationStatusFilter[] = ["valid", "expiring", "expired"];

// ============================================================================
// Reminders (e-mail + push + bell) of the own account
// ============================================================================

/** Notification categories (bell / push on / off is stored by the notification center). */
export const QUALIFICATION_NOTIFICATION_CATEGORY = "core.qualifications";
export const QUALIFICATION_TEAM_NOTIFICATION_CATEGORY = "core.qualifications-team";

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

/** GET /v1/account/qualifications: own qualifications; `employee` = qualifications are kept for this account. */
export type MyQualificationsResponse = UserQualificationsResponse & { employee: boolean };
