import {IMailbox, IMailboxImapSettings} from "../definations/TicketMail";

/** New mailbox; IMAP needs `imap` incl. password. */
export type CreateMailbox = Pick<IMailbox, "name" | "address" | "kind" | "purpose" | "enabled"> & Partial<Pick<IMailbox, "takeOver" | "archiveFolder">> & { imap?: IMailboxImapSettings };
/** Changes; an IMAP password is only replaced if one is sent. */
export type UpdateMailbox = Partial<CreateMailbox>;

/** E-mail from a ticket (to customers, manufacturers, suppliers). */
export interface SendTicketMail {
    to: string[];
    cc?: string[];
    /** Default: subject of the ticket; `[T-k7f3x]` is added if missing */
    subject?: string;
    text: string;
    /** Attachments: own uploads with purpose "ticket" or files of the ticket's timeline */
    files?: string[];
}

/** Assign a mail of the inbox to a ticket (id or visible number). */
export interface AssignTicketMail {
    ticket: string;
}
