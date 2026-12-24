import {IDefaultResponse} from "./helper/DefaultResponse";
import {ISearchResponse} from "./helper/SearchResponse";
import {IDatabaseEntry} from "../definations/helper/DatabaseEntry";
import {IMailbox, ITicketMail, TicketMailListFilter} from "../definations/TicketMail";
import {ITicket} from "../definations/Ticket";
import {FileWithDownload} from "../definations/File";

/** Mailbox as delivered to the client (never with the IMAP password). */
export type MailboxEntry = IDatabaseEntry<IMailbox> & { imap?: Omit<NonNullable<IMailbox["imap"]>, "password"> & { hasPassword: boolean } };

export type MailboxesResponse = IDefaultResponse<MailboxEntry[]>;
export type MailboxResponse = IDefaultResponse<MailboxEntry>;
/** Result of a connection test / manual run. */
export type MailboxTestResponse = IDefaultResponse<{ ok: boolean; message: string; count?: number }>;

export interface ITicketMailEntities {
    /** Assigned ticket and candidates */
    tickets: Record<string, IDatabaseEntry<ITicket>>;
    mailboxes: Record<string, { _id: string; name: string; address: string }>;
    files: Record<string, IDatabaseEntry<FileWithDownload>>;
}

export type TicketMailsResponse = ISearchResponse<IDatabaseEntry<ITicketMail>, ITicketMailEntities> & {
    facets?: Partial<Record<TicketMailListFilter, number>>;
};
export type TicketMailResponse = IDefaultResponse<IDatabaseEntry<ITicketMail>, ITicketMailEntities>;
