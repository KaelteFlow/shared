import {IDefaultResponse} from "./helper/DefaultResponse";
import {ISearchResponse} from "./helper/SearchResponse";
import {IDatabaseEntry} from "../definations/helper/DatabaseEntry";
import {ICustomer} from "../definations/Customer";
import {CustomerObject} from "../definations/CustomerObject";
import {ISystem} from "../definations/System";
import {IUser} from "../definations/User";
import {ITicket, ITicketEvent, ITicketTypeDefinition, TicketBall, TicketContactSource, TicketListFilter} from "../definations/Ticket";
import {FileWithDownload} from "../definations/File";
import {IProtocolEntities} from "./System";
import {ISystemProtocol} from "../definations/Protocol";
import {ITicketRequest, ITicketRequestDraft, ITicketRequestSystem} from "../definations/TicketAttention";
import {ITicketCalendar} from "../definations/TicketScheduling";

export interface ITicketEntities {
    customers: Record<string, IDatabaseEntry<ICustomer>>;
    objects: Record<string, IDatabaseEntry<CustomerObject>>;
    systems: Record<string, IDatabaseEntry<ISystem>>;
    /** Contacts, assignee, watchers, creator */
    users: Record<string, IDatabaseEntry<IUser>>;
}

export type TicketsResponse = ISearchResponse<IDatabaseEntry<ITicket>, ITicketEntities> & {
    /** Number of hits per filter (chips in the UI) for the current search. */
    facets?: Partial<Record<TicketListFilter, number>>;
};
export type TicketResponse = IDefaultResponse<IDatabaseEntry<ITicket>, ITicketEntities>;

export type TicketTypesResponse = IDefaultResponse<ITicketTypeDefinition[]>;

/** Employees that can be assigned to tickets (internal accounts). */
export type TicketStaffResponse = IDefaultResponse<IDatabaseEntry<IUser>[]>;

/** Contact that can be added to a ticket of the object. */
export interface ITicketContactOption {
    user: string;
    source: TicketContactSource;
    /** Set for contacts of a system */
    system?: string;
    /** Type of the contact at its owner, e.g. "Ansprechpartner" */
    type: string;
    primary: boolean;
}

/** Everything needed to fill the ticket form for an object: its systems and the contacts of customer, object and systems. */
export interface ITicketObjectOptions {
    object: IDatabaseEntry<CustomerObject>;
    customer?: IDatabaseEntry<ICustomer>;
    systems: IDatabaseEntry<ISystem>[];
    contacts: ITicketContactOption[];
}
export type TicketObjectOptionsResponse = IDefaultResponse<ITicketObjectOptions, { users: Record<string, IDatabaseEntry<IUser>> }>;

export interface ITicketEventEntities {
    /** Authors and parties */
    users: Record<string, IDatabaseEntry<IUser>>;
    /** Attachments with a download link (valid for a short time) */
    files: Record<string, IDatabaseEntry<FileWithDownload>>;
}
/** Timeline of a ticket, newest first. */
export type TicketEventsResponse = ISearchResponse<IDatabaseEntry<ITicketEvent>, ITicketEventEntities>;
export type TicketEventResponse = IDefaultResponse<IDatabaseEntry<ITicketEvent>, ITicketEventEntities>;

/** Protocols captured in a ticket (all systems), newest first. Drafts included (own company only). */
export type TicketProtocolsResponse = IDefaultResponse<IDatabaseEntry<ISystemProtocol>[], IProtocolEntities>;

/** Requests of a ticket to manufacturers / suppliers, newest first */
export type TicketRequestsResponse = IDefaultResponse<IDatabaseEntry<ITicketRequest>[]>;
export type TicketRequestResponse = IDefaultResponse<IDatabaseEntry<ITicketRequest>>;
export type TicketRequestSystemsResponse = IDefaultResponse<ITicketRequestSystem[]>;
export type TicketRequestDraftsResponse = IDefaultResponse<IDatabaseEntry<ITicketRequestDraft>[], { users: Record<string, IDatabaseEntry<IUser>> }>;
export type TicketRequestDraftResponse = IDefaultResponse<IDatabaseEntry<ITicketRequestDraft>>;

/**
 * "Mein Tag" of the current account: tickets with an appointment today (with the appointment) and tickets where the
 * ball is with him and something has to be done (technician: staffing + ball technician; office: assignee + ball office).
 */
export interface ITicketMyDay {
    today: { ticket: IDatabaseEntry<ITicket>; appointment: { start: Date | string; end: Date | string; window: string } }[];
    yours: IDatabaseEntry<ITicket>[];
}
export type TicketMyDayResponse = IDefaultResponse<ITicketMyDay, ITicketEntities>;

/**
 * Statistics of a month (tickets created in it, by their state now): `done` / `ok` (active, in time: no hint and the
 * ball not with us for 3 days or more) are green, `stuck` = problematic (hint or overdue) by the ball – where it is lying.
 */
export interface ITicketMonthStats {
    /** "2026-12" */
    month: string;
    label: string;
    total: number;
    done: number;
    cancelled: number;
    ok: number;
    stuck: Record<TicketBall, number>;
}
export type TicketStatsResponse = IDefaultResponse<{ months: ITicketMonthStats[] }>;
export type TicketCalendarResponse = IDefaultResponse<ITicketCalendar>;
