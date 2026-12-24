/**
 * Staffing of tickets ("Einsatz"): who can go as technician / helper, derived from the qualifications of the employees.
 *
 * - The Anlagenart says which qualifications a technician needs (`ISystemType.requiredQualifications`), a system can
 *   override that (`ISystem.requiredQualifications`). The ticket needs the union over its systems.
 * - The ticket settings say which qualifications make someone deployable at all: helpers (e.g. "Außendienst") and
 *   technicians (e.g. "Kältetechniker"). Without one of them nobody is suggested, office staff neither.
 * - Expired qualifications don't count; "läuft bald ab" counts but is shown.
 */
import {IStaffQualification, qualificationStatus, QualificationStatus} from "./Qualification";
import {DEFAULT_TICKET_SCHEDULING_SETTINGS, ITicketSchedulingSettings} from "./TicketScheduling";

/** Guide value for the working time: minutes per system of a type in a ticket of a type. */
export interface ITicketDurationRule {
    /** Ticket type (key) */
    ticketType: string;
    /** Anlagenart (system type id); missing = every other system, and the ticket without systems */
    systemType?: string;
    minutes: number;
}

export interface ITicketSettings {
    /** One of them makes an employee a technician (if empty: everyone who is deployable as helper) */
    technicianQualifications: string[];
    /** One of them makes an employee deployable as helper (e.g. "Außendienst", trainees) */
    helperQualifications: string[];
    /** Guide values for the working time */
    durations: ITicketDurationRule[];
    /** Number of technicians / helpers per ticket type (default 1 + 0) */
    crewDefaults: ITicketCrewDefault[];
    /** Appointments: time windows, priorities, working days, holidays, reservations */
    scheduling: ITicketSchedulingSettings;
    /** Footer of every e-mail sent from a ticket (customers, suppliers, manufacturers, appointments) */
    mailFooter: ITicketMailFooter;
    /** Morning overview of the employees ("Heute steht an …") */
    digest: ITicketDigestSettings;
}

/**
 * Morning overview: at `time` (time zone of the scheduling) on the working days of the scheduling every employee gets
 * his appointments of the day and the tickets where the ball is with him – bell / push (category
 * `core.tickets-digest`, switchable per person), optionally by e-mail.
 */
export interface ITicketDigestSettings {
    enabled: boolean;
    /** "HH:MM" */
    time: string;
    email: boolean;
}
export const DEFAULT_TICKET_DIGEST_SETTINGS: ITicketDigestSettings = { enabled: true, time: "06:30", email: false };
export const TICKET_DIGEST_TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Footer of the ticket e-mails: logo of the company (`ORG_LOGO`) and free text, e.g. address, opening hours, register entry. */
export interface ITicketMailFooter {
    text: string;
    logo: boolean;
}

export const TICKET_MAIL_FOOTER_MAX_LENGTH = 2000;
export const DEFAULT_TICKET_MAIL_FOOTER: ITicketMailFooter = { text: "", logo: true };

export const DEFAULT_TICKET_SETTINGS: ITicketSettings = {
    technicianQualifications: [],
    helperQualifications: [],
    durations: [],
    crewDefaults: [],
    scheduling: DEFAULT_TICKET_SCHEDULING_SETTINGS,
    mailFooter: DEFAULT_TICKET_MAIL_FOOTER,
    digest: DEFAULT_TICKET_DIGEST_SETTINGS,
};

/** Number of technicians and helpers a ticket of the type needs. */
export interface ITicketCrewDefault {
    ticketType: string;
    technicians: number;
    helpers: number;
}

export interface ITicketCrewSize {
    technicians: number;
    helpers: number;
}

/** Without a setting: one technician, no helper. */
export const DEFAULT_TICKET_CREW: ITicketCrewSize = { technicians: 1, helpers: 0 };
export const TICKET_MAX_CREW = 10;

/** Default of the ticket type (settings), otherwise 1 + 0. */
export function crewDefaultOf(ticketType: string, defaults: ITicketCrewDefault[]): ITicketCrewSize {
    const entry = defaults.find(item => item.ticketType === ticketType);
    return entry ? { technicians: entry.technicians, helpers: entry.helpers } : { ...DEFAULT_TICKET_CREW };
}

/** Required number of the ticket: own numbers, otherwise the default of the type. */
export function crewSizeOf(
    ticket: { type: string; technicianCount?: number | null; helperCount?: number | null },
    defaults: ITicketCrewDefault[],
): ITicketCrewSize {
    const fallback = crewDefaultOf(ticket.type, defaults);
    return {
        technicians: ticket.technicianCount ?? fallback.technicians,
        helpers: ticket.helperCount ?? fallback.helpers,
    };
}

/** Upper limit of a guide value / estimate (30 days). */
export const TICKET_MAX_MINUTES = 60 * 24 * 30;

/** Qualifications a technician needs for these systems: own list of the system, otherwise the one of its Anlagenart. */
export function requiredQualificationsOf(
    systems: { type?: string | null; requiredQualifications?: string[] | null }[],
    systemTypes: Record<string, { requiredQualifications?: string[] | null } | undefined>,
): string[] {
    const result: string[] = [];
    for (const system of systems) {
        const own = system.requiredQualifications;
        const list = own ?? (system.type ? systemTypes[system.type]?.requiredQualifications : undefined) ?? [];
        for (const id of list) if (!result.includes(id)) result.push(id);
    }
    return result;
}

/** Result of the check of one employee. */
export interface ITicketStaffCheck {
    /** Has a technician qualification and all required ones */
    technician: boolean;
    /** Has a helper (or technician) qualification */
    helper: boolean;
    /** Required qualifications that are missing or expired */
    missing: string[];
    /** Qualifications that count, but expire soon */
    expiring: string[];
}

/** Best status per qualification type (several entries of the same type are possible). */
function statusByType(qualifications: IStaffQualification[], now: Date): Map<string, QualificationStatus> {
    const rank: Record<QualificationStatus, number> = { valid: 2, expiring: 1, expired: 0 };
    const result = new Map<string, QualificationStatus>();
    for (const entry of qualifications) {
        const status = qualificationStatus(entry.validUntil ?? undefined, now);
        const known = result.get(entry.type);
        if (!known || rank[status] > rank[known]) result.set(entry.type, status);
    }
    return result;
}

export function checkTicketStaff(
    qualifications: IStaffQualification[],
    required: string[],
    settings: Pick<ITicketSettings, "technicianQualifications" | "helperQualifications">,
    now = new Date(),
): ITicketStaffCheck {
    const status = statusByType(qualifications, now);
    const counts = (id: string) => {
        const value = status.get(id);
        return value === "valid" || value === "expiring";
    };
    const field = [...new Set([...settings.helperQualifications, ...settings.technicianQualifications])];
    const deployable = field.some(counts);
    const missing = required.filter(id => !counts(id));
    const technicianBase = settings.technicianQualifications.length ? settings.technicianQualifications.some(counts) : deployable;
    const relevant = [...new Set([...required, ...field])];
    return {
        technician: technicianBase && !missing.length,
        helper: deployable,
        missing,
        expiring: relevant.filter(id => status.get(id) === "expiring"),
    };
}

/**
 * Guide value of the working time: per system the rule of its Anlagenart, otherwise the general rule of the ticket type;
 * a ticket without systems takes the general rule. `undefined` if no rule fits.
 */
export function estimateTicketMinutes(ticketType: string, systemTypes: (string | null | undefined)[], rules: ITicketDurationRule[]): number | undefined {
    const ofType = rules.filter(rule => rule.ticketType === ticketType);
    if (!ofType.length) return undefined;
    const general = ofType.find(rule => !rule.systemType);
    if (!systemTypes.length) return general?.minutes;
    let total = 0;
    let found = false;
    for (const systemType of systemTypes) {
        const rule = (systemType ? ofType.find(entry => entry.systemType === systemType) : undefined) ?? general;
        if (!rule) continue;
        total += rule.minutes;
        found = true;
    }
    return found ? Math.min(total, TICKET_MAX_MINUTES) : undefined;
}
