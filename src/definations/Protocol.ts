import {DynamicValues} from "./DynamicFields";

/**
 * Protocols (Wartung, Dichtheitsprüfung, Inbetriebnahme, Störung, …) of a system.
 *
 * - The protocol type (administration) decides what is captured: checklist / system fields (catalog fields) and
 *   whether the measurements of the units are captured (the measurement fields are defined at the unit types).
 * - A protocol starts as draft (may be incomplete), is completed (fully validated, then locked) and can only be
 *   corrected by a new version (`replaces`); the old one gets `supersededBy`.
 * - Customers read completed protocols only. Capturing is done by the own company (POST_PROTOCOLS without context).
 *
 * Prepared for the next steps: customer signature + PDF (template editor), due dates (`intervalMonths`),
 * refrigerant logbook (repeatable section with dynamic fields) and offline capture (ids are plain strings).
 */

// ============================================================================
// Protocol type (administration)
// ============================================================================

export interface IProtocolType {
    name: string;
    description?: string;
    /** Font Awesome icon, e.g. "fa-screwdriver-wrench" */
    icon?: string;
    /** Checklist and further fields of the system (catalog ids, in this order) */
    fields: string[];
    /** Capture the measurements of the units (measurement fields of their unit types) */
    measurements: boolean;
    /** Only units of these types are measured (empty = every unit whose type has measurement fields) */
    unitTypes?: string[];
    /** Test interval in months (e.g. 12) – next due date = last completed protocol + interval */
    intervalMonths?: number;
    /**
     * Suggested in tickets for systems of these Anlagenarten (system type ids, empty = every system).
     * Only used together with `ticketTypes`.
     */
    systemTypes?: string[];
    /** Suggested in tickets of these types (ticket type keys, e.g. "maintenance"; empty = never suggested) */
    ticketTypes?: string[];
}

/**
 * Protocol types suggested for a system in a ticket: the ticket type is listed in `ticketTypes`
 * and the Anlagenart in `systemTypes` (or `systemTypes` is empty).
 */
export function suggestedProtocolTypes<T extends Pick<IProtocolType, "systemTypes" | "ticketTypes">>(
    protocolTypes: T[], ticketType: string, systemType?: string | null,
): T[] {
    return protocolTypes.filter(type =>
        (type.ticketTypes ?? []).includes(ticketType)
        && (!type.systemTypes?.length || (!!systemType && type.systemTypes.includes(systemType))));
}

// ============================================================================
// Protocol
// ============================================================================

export type ProtocolStatus = "draft" | "completed";
export const ProtocolStatuses: ProtocolStatus[] = ["draft", "completed"];
export const ProtocolStatusLabels: Record<ProtocolStatus, string> = { draft: "Entwurf", completed: "Abgeschlossen" };

export type DefectSeverity = "low" | "medium" | "high";
export const DefectSeverities: DefectSeverity[] = ["low", "medium", "high"];
export const DefectSeverityLabels: Record<DefectSeverity, string> = { low: "Gering", medium: "Mittel", high: "Hoch" };

/** Measurements of one unit in a protocol */
export interface IProtocolUnitEntry {
    unit: string;
    values: DynamicValues;
}

/** Defect found during the work (carried over to the next protocols until it is marked as fixed). */
export interface IProtocolDefect {
    /** 24 hex characters, created by the client */
    _id: string;
    text: string;
    severity: DefectSeverity;
    /** Optional: concerns a single unit */
    unit?: string;
    /** Photo (file id, purpose "protocol") */
    photo?: string;
}

/** Reference to a defect of an earlier protocol that was fixed in this protocol */
export interface IResolvedDefect {
    protocol: string;
    defect: string;
}

export interface ISystemProtocol {
    /** Set by the server (follow the system) */
    customer: string;
    object: string;
    system: string;

    protocolType: string;
    status: ProtocolStatus;
    /** Date of the work */
    performedAt: Date;
    /** Account that carried out the work */
    performedBy: string;
    /** Free text: work done, remarks */
    summary?: string;

    /** Checklist / system fields of the protocol type */
    values: DynamicValues;
    /** Measurements per unit */
    units: IProtocolUnitEntry[];
    defects: IProtocolDefect[];
    resolvedDefects: IResolvedDefect[];
    /** Photos (file ids, purpose "protocol") */
    photos: string[];

    completedAt?: Date;
    completedBy?: string;

    /** Ticket (Vorgang) the protocol was captured in (optional) */
    ticket?: string;

    /** Version 1, 2, … – a correction of a completed protocol is a new version */
    version: number;
    /** Corrected protocol (previous version) */
    replaces?: string;
    /** Set on the old version when its correction is completed */
    supersededBy?: string;
}

/** Open defect (of a completed, current protocol, not fixed later) – shown when capturing the next protocol. */
export interface IOpenDefect extends IProtocolDefect {
    protocol: string;
    performedAt: Date;
}
