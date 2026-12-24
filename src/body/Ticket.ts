import {ITicket} from "../definations/Ticket";

/** number, customer, status, lastActivityAt are set by the server (the customer is taken from the object). */
export type CreateTicket = Pick<ITicket, "object" | "type" | "subject">
    & Partial<Pick<ITicket, "priority" | "description" | "externalReference" | "systems" | "contacts" | "assignee" | "watchers" | "estimatedMinutes" | "technicians" | "helpers" | "technicianCount" | "helperCount">>;

/**
 * Changes of a ticket. `null` removes optional values. The object can't be changed.
 * A status change has to be allowed by `TICKET_STATUS_TRANSITIONS`.
 */
export type UpdateTicket = Partial<{
    type: string;
    status: ITicket["status"];
    priority: ITicket["priority"];
    subject: string;
    description: string | null;
    /** `null` / empty removes it */
    externalReference: string | null;
    /** Who has to act (by hand); the counter starts anew */
    ball: ITicket["ball"];
    systems: ITicket["systems"];
    contacts: ITicket["contacts"];
    assignee: string | null;
    watchers: string[];
    estimatedMinutes: number | null;
    technicians: string[];
    helpers: string[];
    /** `null` = again the default of the ticket type */
    technicianCount: number | null;
    helperCount: number | null;
}>;

/** New message in the timeline (internal for now). Attachments: own uploads with purpose "ticket". */
/** "Übernehmen": the current account joins the staffing as technician or helper */
export interface ClaimTicket {
    role: "technician" | "helper";
}

export interface CreateTicketMessage {
    text: string;
    files?: string[];
}
