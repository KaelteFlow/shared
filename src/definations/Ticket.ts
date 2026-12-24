/**
 * Vorgänge (tickets) of an object: maintenance, breakdowns, installations, …
 *
 * - A ticket always belongs to one object (`customer` follows the object, like systems and protocols).
 * - Systems of the object can be preselected; all other systems of the object are still shown.
 * - Contacts are references to contacts (users) of the customer, the object or one of its systems.
 * - The visible number (`T-k7f3x`) is used on the phone, in e-mail subjects / reply addresses and as
 *   commission number for suppliers. Internally the ticket is referenced by its `_id`.
 *
 * Prepared for the next steps: timeline (messages, e-mail), protocols, phone calls (3CX), scheduling.
 */

/** License feature that unlocks the tickets ("Vorgänge"). Without it the endpoints answer 403 `LICENSE_FEATURE_MISSING`. */
export const TICKETS_FEATURE = "tickets";

// ============================================================================
// Number ("T-k7f3x")
// ============================================================================

/** Lower case letters and digits without vowels and look-alikes (0/o, 1/l/i) – easy to dictate, no real words. */
export const TICKET_NUMBER_ALPHABET = "23456789bcdfghjkmnpqrstvwxyz";
export const TICKET_NUMBER_LENGTH = 5;
export const TICKET_NUMBER_PREFIX = "T-";

/** "k7f3x" → "T-k7f3x" */
export const formatTicketNumber = (number: string): string => `${TICKET_NUMBER_PREFIX}${number}`;

/** Finds "T-k7f3x" in a text (subject, mail body, PDF text). Not anchored, case-insensitive. */
export const TICKET_NUMBER_PATTERN = new RegExp(
    `(?<![A-Za-z0-9])${TICKET_NUMBER_PREFIX}([${TICKET_NUMBER_ALPHABET}]{${TICKET_NUMBER_LENGTH}})(?![A-Za-z0-9])`, "gi");

/** All ticket numbers (without prefix, lower case, unique, in order of appearance) found in the text. */
export function findTicketNumbers(text: string | undefined | null): string[] {
    if (!text) return [];
    const found = new Set<string>();
    for (const match of text.matchAll(TICKET_NUMBER_PATTERN)) found.add(match[1].toLowerCase());
    return [...found];
}

/** "T-k7f3x" → "k7f3x" (any case of the prefix); other text unchanged. */
export function stripTicketNumberPrefix(value: string): string {
    return value.toLowerCase().startsWith(TICKET_NUMBER_PREFIX.toLowerCase()) ? value.slice(TICKET_NUMBER_PREFIX.length) : value;
}

/** Accepts "k7f3x", "T-k7f3x", "t-K7F3X" → "k7f3x"; `undefined` if it isn't a valid number. */
export function normalizeTicketNumber(value: string | undefined | null): string | undefined {
    const text = stripTicketNumberPrefix(value?.trim().toLowerCase() ?? "");
    if (!text || text.length !== TICKET_NUMBER_LENGTH) return undefined;
    return [...text].every(char => TICKET_NUMBER_ALPHABET.includes(char)) ? text : undefined;
}

// ============================================================================
// Status & priority
// ============================================================================

/** Status of a ticket. Who has to act ("Wartet") is the ball, see {@link TicketBall}. */
export type TicketStatus = "open" | "scheduled" | "in_progress" | "done" | "cancelled";
export const TicketStatuses: TicketStatus[] = ["open", "scheduled", "in_progress", "done", "cancelled"];
export const TicketStatusLabels: Record<TicketStatus, string> = {
    open: "Offen",
    scheduled: "Geplant",
    in_progress: "In Arbeit",
    done: "Erledigt",
    cancelled: "Storniert",
};
/** Not finished yet (open, scheduled, in progress). */
export const ActiveTicketStatuses: TicketStatus[] = ["open", "scheduled", "in_progress"];

/** Allowed status changes. Finished tickets can be reopened. */
export const TICKET_STATUS_TRANSITIONS: Record<TicketStatus, TicketStatus[]> = {
    open: ["scheduled", "in_progress", "done", "cancelled"],
    scheduled: ["open", "in_progress", "done", "cancelled"],
    in_progress: ["open", "scheduled", "done", "cancelled"],
    done: ["in_progress"],
    cancelled: ["open"],
};

// ============================================================================
// Ball ("wer ist am Zug") and hints of the to-do list
// ============================================================================

/**
 * Who has to act: `office` (Büro), `technician` (eingeplante Techniker / Helfer), `customer`, `supplier` (Hersteller /
 * Lieferant). The counter (`ballSince`) starts anew with every change of the ball.
 */
export type TicketBall = "office" | "technician" | "customer" | "supplier";
export const TicketBalls: TicketBall[] = ["office", "technician", "customer", "supplier"];
export const TicketBallLabels: Record<TicketBall, string> = { office: "Büro", technician: "Techniker", customer: "Kunde", supplier: "Lieferant / Hersteller" };
/** Ball on our side: the days count */
export const OUR_TICKET_BALLS: TicketBall[] = ["office", "technician"];

/**
 * Hints that bring a ticket to the top of the to-do list (red, with a bubble):
 *  - `customer_no_response`: appointment request without answer for 7 days, or less than 3 days before the earliest proposal
 *  - `report_missing`: appointment is over, the technicians haven't reported (per system) yet
 *  - `parts_needed`: technician needs parts – request to a supplier or "aus Lager"
 *  - `offer_wanted`: the customer wants an offer (recipient chosen or unknown)
 *  - `supplier_no_response`: a need without any answer for 14 days (`text` = who hasn't answered; alternatives of an
 *    answered need don't count)
 *  - `answer_received`: every need has an answer – until the office has seen them
 *  - `request_draft`: a request was prepared (e.g. by a technician) but not sent yet
 */
export type TicketAlertKind = "customer_no_response" | "report_missing" | "parts_needed" | "offer_wanted" | "supplier_no_response" | "answer_received" | "request_draft";
export const TicketAlertKinds: TicketAlertKind[] = ["customer_no_response", "report_missing", "parts_needed", "offer_wanted", "supplier_no_response", "answer_received", "request_draft"];
export const TicketAlertLabels: Record<TicketAlertKind, string> = {
    customer_no_response: "Kunde reagiert nicht",
    report_missing: "Rückmeldung nach Termin fehlt",
    parts_needed: "Bauteile benötigt",
    offer_wanted: "Kunde möchte Angebot",
    supplier_no_response: "Hersteller meldet sich nicht",
    answer_received: "Alle Antworten / Angebote da",
    request_draft: "Anfrage vorbereitet – noch nicht gesendet",
};
/** Who has to act on the hint */
export const TicketAlertBall: Record<TicketAlertKind, TicketBall> = {
    customer_no_response: "office",
    report_missing: "technician",
    parts_needed: "office",
    offer_wanted: "office",
    supplier_no_response: "office",
    answer_received: "office",
    request_draft: "office",
};

export const TICKET_CUSTOMER_RESPONSE_DAYS = 7;
export const TICKET_CUSTOMER_RESPONSE_BEFORE_DAYS = 3;
export const TICKET_SUPPLIER_RESPONSE_DAYS = 14;

export interface ITicketAlert {
    kind: TicketAlertKind;
    /** Since when (sort key: oldest first) */
    since: Date | string;
    /** Short detail, e.g. the name of the supplier or the recipient of the offer */
    text?: string;
    /** Related entry, e.g. id of the request (`ticket_request`) or the system */
    ref?: string;
}

/**
 * Order of the to-do list (`rank` ascending, then `rankSince` ascending = longest first):
 * 0 = hints, 1 = ball on our side, 2 = ball at the customer / supplier (or technician before his appointment), 3 = finished.
 */
export type TicketRank = 0 | 1 | 2 | 3;

/** Ball on our side this many days = overdue (red in the list, "problematisch" in the statistics) */
export const TICKET_OVERDUE_DAYS = 3;

/** Whole days since a date (0 = today). */
export function ticketDaysSince(since: Date | string | undefined, now = new Date()): number {
    if (!since) return 0;
    return Math.max(0, Math.floor((now.getTime() - new Date(since).getTime()) / 86_400_000));
}

// ============================================================================
// Report of the technicians per system ("Rückmeldung") and offer for the customer
// ============================================================================

/** `done` = fertig, `parts` = weitere Bauteile benötigt, `offer` = Kunde braucht ein Angebot */
export type TicketSystemResult = "done" | "parts" | "offer";
export const TicketSystemResults: TicketSystemResult[] = ["done", "parts", "offer"];
export const TicketSystemResultLabels: Record<TicketSystemResult, string> = { done: "Fertig", parts: "Bauteile benötigt", offer: "Angebot nötig" };

export interface ITicketSystemReport {
    result: TicketSystemResult;
    /** What is needed / what was done */
    note?: string;
    /** Photos (file ids, purpose "ticket") */
    files: string[];
    by?: string;
    at: Date | string;
    /** `parts`: handled by the office (request sent or "aus Lager") */
    handledAt?: Date | string;
    handledBy?: string;
    /** `parts`: taken from stock instead of a request */
    fromStock?: boolean;
}

/**
 * "Fertig gemeldet" by a technician / helper (or automatically: every concerned system reported done). The office
 * checks it and finishes the ticket (status "Erledigt", right CLOSE_TICKETS) – or gives it back.
 */
export interface ITicketFinishReport {
    by?: string;
    at: Date | string;
    note?: string;
}

/** The customer wants an offer: to whom (a contact of the ticket, object, customer or system) – or unknown (office clarifies). */
export interface ITicketCustomerOffer {
    /** Contact (user id); missing = unknown */
    contact?: string;
    /** Free text, e.g. what the offer is about */
    note?: string;
    by?: string;
    at: Date | string;
    /** Offer was sent / handled by the office */
    doneAt?: Date | string;
    doneBy?: string;
}

export const TICKET_REFERENCE_MAX_LENGTH = 100;

export function canChangeTicketStatus(from: TicketStatus, to: TicketStatus): boolean {
    return from === to || (TICKET_STATUS_TRANSITIONS[from] ?? []).includes(to);
}

export type TicketPriority = "emergency" | "high" | "normal" | "low";
export const TicketPriorities: TicketPriority[] = ["emergency", "high", "normal", "low"];
export const TicketPriorityLabels: Record<TicketPriority, string> = {
    emergency: "Notfall",
    high: "Hoch",
    normal: "Normal",
    low: "Niedrig",
};

// ============================================================================
// Ticket types ("Vorgangsarten") – built in, modules can register more (backend-sdk `registerTicketTypes`)
// ============================================================================

export interface ITicketTypeDefinition {
    /** Unique key, e.g. "maintenance"; module types should be prefixed with the module id ("toolpool.repair"). */
    key: string;
    label: string;
    /** Font Awesome icon, e.g. "fa-screwdriver-wrench" */
    icon?: string;
    /** Default priority of new tickets of this type */
    defaultPriority?: TicketPriority;
    /** Id of the module that registered the type (missing = core) */
    module?: string;
}

export const CoreTicketTypes: ITicketTypeDefinition[] = [
    { key: "maintenance", label: "Wartung", icon: "fa-screwdriver-wrench", defaultPriority: "normal" },
    { key: "breakdown", label: "Störung", icon: "fa-triangle-exclamation", defaultPriority: "high" },
    { key: "installation", label: "Montage", icon: "fa-toolbox", defaultPriority: "normal" },
    { key: "commissioning", label: "Inbetriebnahme", icon: "fa-play", defaultPriority: "normal" },
    { key: "leak_check", label: "Dichtheitsprüfung", icon: "fa-magnifying-glass", defaultPriority: "normal" },
    { key: "other", label: "Sonstiges", icon: "fa-clipboard", defaultPriority: "normal" },
];

// ============================================================================
// Ticket
// ============================================================================

/** System of the object that the ticket concerns. */
export interface ITicketSystem {
    system: string;
    /** Selected when creating / planning the ticket – highlighted, the other systems of the object are still shown */
    preselected: boolean;
    /** Added during the work on site */
    addedOnSite: boolean;
    /** Report of the technicians for this system (last one) */
    report?: ITicketSystemReport;
}

export type TicketContactSource = "customer" | "object" | "system";
export const TicketContactSources: TicketContactSource[] = ["customer", "object", "system"];
export const TicketContactSourceLabels: Record<TicketContactSource, string> = { customer: "Kunde", object: "Objekt", system: "Anlage" };

/** Contact person of the ticket – a contact (user) of the customer, the object or one of its systems. */
export interface ITicketContact {
    user: string;
    source: TicketContactSource;
    /** E.g. "Ansprechpartner vor Ort", "Schlüssel", "Rechnung" */
    role?: string;
}

export interface ITicket {
    /** Visible number without prefix, e.g. "k7f3x" (shown as "T-k7f3x"). Set by the server. */
    number: string;
    /** Customer of the object (set by the server, follows the object) */
    customer: string;
    object: string;

    /** Ticket type (key of `ITicketTypeDefinition`) */
    type: string;
    status: TicketStatus;
    priority: TicketPriority;

    subject: string;
    description?: string;
    /** Number of the ticket in the external (order) system – goes with our number into every request */
    externalReference?: string;

    /** Who has to act, since when (the counter starts anew with every change) */
    ball: TicketBall;
    ballSince: Date | string;
    /** Hints of the to-do list (computed by the server) */
    alerts: ITicketAlert[];
    /** Order of the to-do list (computed by the server) */
    rank: TicketRank;
    rankSince: Date | string;
    /** The customer wants an offer (from the report of the technician) */
    customerOffer?: ITicketCustomerOffer;
    /** Technician has reported the work as finished – the office finishes / bills it */
    finishReport?: ITicketFinishReport;

    systems: ITicketSystem[];
    contacts: ITicketContact[];

    /** Responsible employee (internal account) */
    assignee?: string;
    /** Further employees that are notified */
    watchers: string[];

    /**
     * Staffing ("Einsatz"): technicians (need the qualifications of the systems) and helpers. Set by hand or by fixing
     * an appointment (the planner picks free people up to the required number).
     */
    technicians: string[];
    helpers: string[];
    /** Required number; missing = default of the ticket type (ticket settings) */
    technicianCount?: number;
    helperCount?: number;

    /** Estimated working time in minutes (used for scheduling later) */
    estimatedMinutes?: number;

    /** Last relevant activity (new message, status change, assignment) – the list is sorted by it */
    lastActivityAt: Date;
    createdBy?: string;
    closedAt?: Date;

    /** Set by the server in responses: something happened since the current account last opened the ticket */
    unread?: boolean;
}

/** Filter chips of the ticket list. `mine` = assigned to the current account. */
export type TicketListFilter = "todo" | "all" | "active" | "mine" | "finished" | "office" | "technician" | "customer" | "supplier" | "done" | "cancelled";
export const TicketListFilters: TicketListFilter[] = ["todo", "all", "active", "mine", "finished", "office", "technician", "customer", "supplier", "done", "cancelled"];

// ============================================================================
// Timeline ("Verlauf"): messages and changes of a ticket
// ============================================================================

export type TicketEventKind = "created" | "message" | "status" | "assignment" | "systems" | "protocol" | "crew" | "appointment" | "call"
    | "ball" | "reference" | "report" | "request" | "offer" | "finish" | "info";
export const TicketEventKinds: TicketEventKind[] = ["created", "message", "status", "assignment", "systems", "protocol", "crew", "appointment", "call",
    "ball", "reference", "report", "request", "offer", "finish", "info"];
/** Entries of the history of changes on the main page of the ticket ("Änderungen", no messages) */
export const TicketHistoryEventKinds: TicketEventKind[] = ["created", "status", "assignment", "systems", "crew", "appointment", "ball", "reference", "report", "request", "offer", "protocol", "finish", "info"];
/** @deprecated old name of {@link TicketHistoryEventKinds} (the global audit log is something else) */
export const TicketAuditEventKinds = TicketHistoryEventKinds;

/** Who can see the entry. Customers can't see tickets yet – everything is `internal` for now. */
export type TicketEventVisibility = "internal" | "customer";
export const TicketEventVisibilities: TicketEventVisibility[] = ["internal", "customer"];

/** Way the entry came in / went out (e-mail and phone follow in later steps). */
export type TicketEventChannel = "app" | "email" | "phone";

/** `external`: someone without a contact entry (manufacturer, supplier, …) */
export type TicketEventPartyKind = "customer" | "manufacturer" | "supplier" | "employee" | "external";

/** Other side of a message (e-mail, phone call). */
export interface ITicketEventParty {
    kind: TicketEventPartyKind;
    user?: string;
    email?: string;
    name?: string;
}

/** Entry of the timeline. Changes are written by the server, messages by employees (later also e-mail / phone). */
export interface ITicketEvent {
    ticket: string;
    kind: TicketEventKind;
    visibility: TicketEventVisibility;
    channel?: TicketEventChannel;
    direction?: "in" | "out";
    party?: ITicketEventParty;
    /** Message text (plain text) */
    text?: string;
    /** Attachments (file ids, purpose "ticket") */
    files: string[];
    /**
     * Details of a change, e.g. `{ from: "open", to: "done" }` for a status change, `{ added, removed }` (comma separated system ids)
     * or `{ protocol, system, protocolType, name, version }` for a completed protocol
     */
    data?: Record<string, string | null>;
    /** Employee who wrote / changed it (missing for incoming e-mails later) */
    createdBy?: string;
}

/** Realtime channel of the tickets: only hints (`{ id, kind }`), the data is loaded over the endpoints. Key = ticket id or none (lists). */
export const TICKET_CHANNEL = "core/tickets";
export interface ITicketRealtimeEvent {
    id: string;
    /** `inbox`: a new mail landed in "Nicht zugeordnet" (id = mail) */
    kind?: TicketEventKind | "updated" | "deleted" | "inbox";
}

/** Notifications: news in tickets the account is responsible for / watches, and new assignments. */
export const TICKET_NOTIFICATION_CATEGORY = "core.tickets";
export const TICKET_ASSIGNED_NOTIFICATION_CATEGORY = "core.tickets-assigned";
/** Morning overview: appointments today + tickets where the ball is with me */
export const TICKET_DIGEST_NOTIFICATION_CATEGORY = "core.tickets-digest";
/** Sent by hand by the office ("An Mitarbeiter senden") – also to technicians */
export const TICKET_INFO_NOTIFICATION_CATEGORY = "core.tickets-info";

/** "Fertig melden" (technician / helper of the ticket) */
export interface TicketFinishBody {
    note?: string;
}

/** Office: "fertig gemeldet" is not finished – back to the technicians */
export interface TicketFinishReturnBody {
    note?: string;
}

/** Office: send the data of the ticket to employees (push + optionally e-mail) */
export interface TicketSendInfoBody {
    /** Employees; missing = technicians and helpers of the ticket */
    users?: string[];
    note?: string;
    email?: boolean;
}

/** Longest message text */
export const TICKET_MESSAGE_MAX_LENGTH = 20000;
