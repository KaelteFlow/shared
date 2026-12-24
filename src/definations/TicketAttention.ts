import {
    ActiveTicketStatuses,
    ITicketAlert,
    ITicketCustomerOffer,
    ITicketSystem,
    OUR_TICKET_BALLS,
    TICKET_CUSTOMER_RESPONSE_BEFORE_DAYS,
    TICKET_CUSTOMER_RESPONSE_DAYS,
    TICKET_SUPPLIER_RESPONSE_DAYS,
    TicketBall,
    TicketRank,
    TicketStatus,
} from "./Ticket";

// ============================================================================
// Requests to manufacturers / suppliers ("Anfragen")
// ============================================================================

/** `open` = waiting for the answer, `answered` = answer came in, `closed` = done (by hand) */
export type TicketRequestStatus = "open" | "answered" | "closed";
export const TicketRequestStatusLabels: Record<TicketRequestStatus, string> = { open: "Offen", answered: "Beantwortet", closed: "Abgeschlossen" };

/** Request (e-mail) to one manufacturer or supplier. Several partners at once = one request each. */
export interface ITicketRequest {
    ticket: string;
    kind: "manufacturer" | "supplier";
    /** Manufacturer / supplier of the list; missing = entered freely (e.g. found on the internet) */
    partner?: string;
    partnerName: string;
    to: string[];
    subject: string;
    /** Outgoing mail (`ticket_mail`) */
    mail?: string;
    sentAt: Date | string;
    sentBy?: string;
    status: TicketRequestStatus;
    answeredAt?: Date | string;
    /** Incoming answer (`ticket_mail`) */
    answerMail?: string;
    /** The office has seen the answer ("Angebot erhalten" disappears) */
    acknowledgedAt?: Date | string;
    acknowledgedBy?: string;
    /** Older requests: need of several alternatives (today the parts decide, see `parts`) */
    group?: string;
    /** Parts this request is about (table rows) – a part is answered as soon as one request with it is answered */
    parts?: { key: string; label: string }[];
    /** Waiting for an answer since (first sending or the last reply of ours, e.g. after a question back) */
    waitingSince?: Date | string;
}

/**
 * State of a need (a part, or a request without parts): answered as soon as one of the requests with it is answered
 * (or closed) – nobody waits for the others; otherwise who hasn't answered yet.
 */
export interface TicketRequestGroupState<R> {
    group: string;
    /** "Anlage › Bauteil" (missing for requests without parts) */
    label?: string;
    requests: R[];
    answered: boolean;
    /** Requests still open (no answer) – only relevant while the need isn't answered */
    waitingFor: R[];
}

type GroupedRequest = Pick<ITicketRequest, "status" | "group" | "parts"> & { _id: string };

/** Needs of the requests of a ticket (one per part; older requests: their group / themselves). */
export function ticketRequestGroups<R extends GroupedRequest>(requests: R[]): TicketRequestGroupState<R>[] {
    const groups = new Map<string, { label?: string; requests: R[] }>();
    for (const request of requests) {
        const needs = request.parts?.length ? request.parts : [{ key: request.group ?? request._id, label: undefined }];
        for (const need of needs) {
            const entry = groups.get(need.key) ?? { label: need.label, requests: [] };
            entry.requests.push(request);
            groups.set(need.key, entry);
        }
    }
    return [...groups].map(([group, entry]) => {
        const answered = entry.requests.some(request => request.status !== "open");
        return { group, ...(entry.label ? { label: entry.label } : {}), requests: entry.requests, answered, waitingFor: answered ? [] : entry.requests.filter(request => request.status === "open") };
    });
}

// ============================================================================
// Hints + order of the to-do list (pure, tested)
// ============================================================================

const DAY = 86_400_000;

export interface TicketAttentionInput {
    status: TicketStatus;
    ball: TicketBall;
    ballSince: Date | string;
    systems: Pick<ITicketSystem, "system" | "preselected" | "report">[];
    customerOffer?: ITicketCustomerOffer;
    /** Requests of the ticket (open, answered and closed – closed ones count as resolved) */
    requests: (Pick<ITicketRequest, "status" | "sentAt" | "answeredAt" | "acknowledgedAt" | "partnerName" | "group" | "parts" | "waitingSince"> & { _id: string })[];
    /** Open appointment request to the customer (newest): sent at, earliest proposal */
    openOffer?: { sentAt: Date | string; earliest?: Date | string };
    /** Confirmed appointments of the ticket */
    appointments: { start: Date | string; end: Date | string }[];
    /** Prepared requests that aren't sent yet (last change) */
    drafts?: { _id: string; updatedAt: Date | string; recipientNames: string[] }[];
    /** Name of the offer recipient (for the text) */
    offerContactName?: string;
    /** "Fertig gemeldet" at (covers the report after the appointment) */
    finishReportedAt?: Date | string;
}

export interface TicketAttention {
    alerts: ITicketAlert[];
    rank: TicketRank;
    rankSince: Date;
}

/**
 * Hints and order of a ticket at `now`. Finished tickets have no hints (rank 3).
 * Ball "technician" before the next appointment counts as waiting (rank 2): nothing to do yet.
 */
export function computeTicketAttention(input: TicketAttentionInput, now = new Date()): TicketAttention {
    const ballSince = new Date(input.ballSince);
    if (!ActiveTicketStatuses.includes(input.status)) return { alerts: [], rank: 3, rankSince: ballSince };
    const alerts: ITicketAlert[] = [];
    const t = now.getTime();

    // Appointment request: 7 days without answer, or less than 3 days before the earliest proposal
    if (input.openOffer) {
        const sent = new Date(input.openOffer.sentAt).getTime();
        const overdue = sent + TICKET_CUSTOMER_RESPONSE_DAYS * DAY;
        const tooClose = input.openOffer.earliest ? new Date(input.openOffer.earliest).getTime() - TICKET_CUSTOMER_RESPONSE_BEFORE_DAYS * DAY : Infinity;
        const since = Math.min(overdue, tooClose);
        if (t >= since) alerts.push({ kind: "customer_no_response", since: new Date(since) });
    }

    // Appointment is over and not every concerned system has a report since its start
    const past = input.appointments.filter(a => new Date(a.end).getTime() <= t).sort((a, b) => new Date(b.end).getTime() - new Date(a.end).getTime())[0];
    if (past) {
        const start = new Date(past.start).getTime();
        const concerned = input.systems.filter(s => s.preselected);
        const missing = concerned.filter(s => !s.report || new Date(s.report.at).getTime() < start);
        const finished = !!input.finishReportedAt && new Date(input.finishReportedAt).getTime() >= start;
        if (!finished && (missing.length || !concerned.length && !input.systems.some(s => s.report && new Date(s.report.at).getTime() >= start)))
            alerts.push({ kind: "report_missing", since: new Date(past.end) });
    }

    // Parts needed and not handled yet
    for (const system of input.systems)
        if (system.report?.result === "parts" && !system.report.handledAt)
            alerts.push({ kind: "parts_needed", since: new Date(system.report.at), ref: system.system, ...(system.report.note ? { text: system.report.note } : {}) });

    // Customer wants an offer
    if (input.customerOffer && !input.customerOffer.doneAt)
        alerts.push({ kind: "offer_wanted", since: new Date(input.customerOffer.at), text: input.offerContactName ?? "Empfänger unbekannt – bitte klären" });

    // Needs: one answer per need is enough. "Meldet sich nicht" per need without any answer (who exactly);
    // "Antworten erhalten" only when every need has an answer, until the office has seen them.
    const groups = ticketRequestGroups(input.requests);
    // One hint per set of silent partners (several parts at the same partners = one hint)
    const silent = new Map<string, { since: number; group: string; names: string[]; labels: string[] }>();
    for (const group of groups) {
        if (group.answered) continue;
        const since = Math.min(...group.waitingFor.map(request => new Date(request.waitingSince ?? request.sentAt).getTime())) + TICKET_SUPPLIER_RESPONSE_DAYS * DAY;
        if (t < since) continue;
        const key = group.waitingFor.map(request => request._id).sort().join(",");
        const entry = silent.get(key) ?? { since, group: group.group, names: [...new Set(group.waitingFor.map(request => request.partnerName))], labels: [] };
        entry.since = Math.min(entry.since, since);
        if (group.label) entry.labels.push(group.label);
        silent.set(key, entry);
    }
    for (const entry of silent.values())
        alerts.push({ kind: "supplier_no_response", since: new Date(entry.since), ref: entry.group, text: entry.names.join(", ") + (entry.labels.length ? ` (${entry.labels.join(", ")})` : "") });
    const unseen = input.requests.filter(request => request.status === "answered" && request.answeredAt && !request.acknowledgedAt);
    if (groups.length && groups.every(group => group.answered) && unseen.length) {
        const latest = Math.max(...unseen.map(request => new Date(request.answeredAt!).getTime()));
        alerts.push({ kind: "answer_received", since: new Date(latest), text: [...new Set(unseen.map(request => request.partnerName))].join(", ") });
    }

    for (const draft of input.drafts ?? [])
        alerts.push({ kind: "request_draft", since: new Date(draft.updatedAt), ref: draft._id, ...(draft.recipientNames.length ? { text: draft.recipientNames.join(", ") } : {}) });

    if (alerts.length) {
        alerts.sort((a, b) => new Date(a.since).getTime() - new Date(b.since).getTime());
        return { alerts, rank: 0, rankSince: new Date(alerts[0].since) };
    }
    if (input.ball === "technician") {
        const upcoming = input.appointments.some(a => new Date(a.end).getTime() > t);
        return { alerts, rank: upcoming ? 2 : 1, rankSince: ballSince };
    }
    return { alerts, rank: OUR_TICKET_BALLS.includes(input.ball) ? 1 : 2, rankSince: ballSince };
}

// ============================================================================
// Bodies
// ============================================================================

/** Report of a technician / helper of the ticket: one result per system (only the systems concerned). */
export interface TicketReportBody {
    systems: { system: string; result: "done" | "parts" | "offer"; note?: string; files?: string[] }[];
    /** With a result `offer`: who gets the offer – contact (user id) or `null` = unknown (office clarifies) */
    offerContact?: string | null;
    offerNote?: string;
}

/** Office: customer offer handled / recipient changed */
export interface TicketCustomerOfferBody {
    contact?: string | null;
    note?: string;
    done?: boolean;
}

/** Office: parts of a system taken from stock (no request needed) */
export interface TicketPartsFromStockBody {
    system: string;
}

export const TICKET_REPORT_NOTE_MAX_LENGTH = 5000;

// ============================================================================
// Request form ("Anfragen")
// ============================================================================

/** Manufacturer, type and serial number of a system or unit (from its master data) */
export interface ITicketRequestPart {
    manufacturer?: string;
    model?: string;
    serial?: string;
}

/** Part typed in by hand: designation, manufacturer, type, serial number (at least one of them) */
export interface ITicketRequestManualPart extends ITicketRequestPart {
    name?: string;
}
export const TICKET_REQUEST_MAX_MANUAL_PARTS = 20;

/** System of the object for the request form: own data + its units (one level). `inTicket` = concerned system of the ticket. */
export interface ITicketRequestSystem extends ITicketRequestPart {
    system: string;
    name: string;
    inTicket: boolean;
    units: (ITicketRequestPart & { unit: string; name: string })[];
}

/** Recipient entered freely (not in the list, e.g. the info address of a company found on the internet) */
export interface ITicketRequestAdhoc {
    company: string;
    contactName?: string;
    email: string;
    phone?: string;
}

/** One recipient of a request (several at once: one e-mail each, same commission) */
export interface TicketRequestRecipient {
    kind: "manufacturer" | "supplier";
    /** Manufacturer / supplier of the list – or `adhoc` */
    partner?: string;
    adhoc?: ITicketRequestAdhoc;
    /** Indexes of the partner's contacts; empty = general address */
    contacts: number[];
    cc?: string[];
    /** Suppliers: our customer number (empty = left out; missing = the stored one) */
    customerNumber?: string;
    /** Only these parts go to this recipient (keys of the table rows, see {@link ticketRequestPartKey}); missing = all */
    parts?: string[];
    /** Own subject / text / images per recipient (otherwise the ones of the request) */
    subject?: string;
    text?: string;
    files?: string[];
}

/** Key of a row of the request table: system itself, a unit or a part typed in by hand (index) */
export function ticketRequestPartKey(kind: "system" | "unit" | "manual", id: string | number): string {
    return `${kind}:${id}`;
}

/** Requests to one or more manufacturers / suppliers: subject, text, systems / units (table with type + serial number), images. */
export interface SendTicketRequests {
    recipients: TicketRequestRecipient[];
    /** Default subject / text for recipients without their own */
    subject?: string;
    text?: string;
    systems: string[];
    /** Units of the chosen systems that go into the table (missing = only the systems themselves) */
    units?: string[];
    /** Parts typed in by hand (no unit in the master data, e.g. a request to a big supplier) */
    manualParts?: ITicketRequestManualPart[];
    /** Images / files (own uploads, purpose "ticket") */
    files?: string[];
    /**
     * Several recipients: `alternatives` (default) = the same need – one answer is enough; `separate` = different parts,
     * every recipient has to answer.
     */
    mode?: TicketRequestMode;
}

export type TicketRequestMode = "alternatives" | "separate";

export const TICKET_REQUEST_MAX_RECIPIENTS = 10;

/**
 * Prepared request that isn't sent yet ("Entwurf"): a technician prepares it, the office, another technician or he
 * himself sends it later (everybody involved may change / send / delete it).
 */
export interface ITicketRequestDraft {
    ticket: string;
    request: SendTicketRequests;
    /** Names of the recipients (for lists) */
    recipientNames: string[];
    createdBy?: string;
    updatedBy?: string;
}

/** Answer to a counter question of a manufacturer / supplier (in the same mail thread, commission stays) */
export interface ReplyTicketRequestBody {
    text: string;
    files?: string[];
    cc?: string[];
    /** Waiting for their answer again (the 14 days start anew, "Hersteller meldet sich nicht") – default true */
    waitForAnswer?: boolean;
}
