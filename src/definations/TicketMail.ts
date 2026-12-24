/**
 * E-mails of tickets: mailboxes that are watched, incoming / outgoing mails and their assignment to a ticket.
 *
 * - Outgoing mails get the reply address `<local>+T-k7f3x@<domain>` and `[T-k7f3x]` in the subject.
 * - Incoming mails are assigned by (in this order) the plus address, a reply to one of our mails, the number in subject /
 *   text / quoted text, the number in the text of attached PDFs. Exactly one ticket → assigned, otherwise the mail lands in
 *   the inbox "Nicht zugeordnet" (only mails of mailboxes with purpose `tickets`; other mailboxes only deliver matches).
 * - Mailboxes are only read: nothing is moved, deleted or marked as read.
 */

// ============================================================================
// Mailboxes (administration)
// ============================================================================

/** `imap`: own mailbox with password; `microsoft`: Microsoft 365 over Graph (app registration of the own company's SSO). */
export type MailboxKind = "imap" | "microsoft";
export const MailboxKinds: MailboxKind[] = ["imap", "microsoft"];
export const MailboxKindLabels: Record<MailboxKind, string> = { imap: "IMAP", microsoft: "Microsoft 365" };

/**
 * `tickets`: mailbox of the tickets (reply address) – unknown mails land in "Nicht zugeordnet".
 * `watch`: further mailbox (e.g. the central address) – only mails with a ticket number are taken.
 */
export type MailboxPurpose = "tickets" | "watch";
export const MailboxPurposes: MailboxPurpose[] = ["tickets", "watch"];
export const MailboxPurposeLabels: Record<MailboxPurpose, string> = {
    tickets: "Vorgangs-Postfach",
    watch: "Weiteres Postfach (nur Treffer)",
};

export interface IMailboxImapSettings {
    host: string;
    port: number;
    /** TLS from the start (993); `false` = STARTTLS (143) */
    secure: boolean;
    user: string;
    /** Write only – never sent to the client */
    password?: string;
    /** Folder, default "INBOX" */
    folder?: string;
}

export interface IMailbox {
    name: string;
    /** E-mail address of the mailbox (Microsoft 365: user / shared mailbox that is read) */
    address: string;
    kind: MailboxKind;
    purpose: MailboxPurpose;
    enabled: boolean;
    /**
     * Further mailboxes (`watch`): a hit (mail with ticket number / reference) is forwarded to the ticket mailbox and
     * moved to `archiveFolder` here – so nobody handles it a second time by hand. Needs write access
     * (Microsoft 365: Mail.ReadWrite; IMAP: the normal login).
     */
    takeOver?: boolean;
    /** IMAP: folder name (created if missing, default "Archiv"); Microsoft 365: default the well-known folder "archive" */
    archiveFolder?: string;
    imap?: IMailboxImapSettings;
    /** Set by the server */
    lastRunAt?: Date;
    lastSuccessAt?: Date;
    lastError?: string;
    /** Number of mails taken in the last run */
    lastCount?: number;
}

// ============================================================================
// Mails
// ============================================================================

export type TicketMailStatus = "assigned" | "unassigned" | "ignored";
export const TicketMailStatuses: TicketMailStatus[] = ["assigned", "unassigned", "ignored"];

/** How an incoming mail was assigned. */
export type TicketMailMatch = "address" | "reply" | "subject" | "text" | "reference" | "attachment" | "manual";
export const TicketMailMatchLabels: Record<TicketMailMatch, string> = {
    address: "Antwortadresse",
    reply: "Antwort auf eine Mail des Vorgangs",
    subject: "Nummer im Betreff",
    text: "Nummer im Text",
    reference: "Referenz (externes System) in Betreff / Text",
    attachment: "Nummer im PDF-Anhang",
    manual: "von Hand zugeordnet",
};

export interface IMailAddress {
    address: string;
    name?: string;
}

export interface ITicketMail {
    direction: "in" | "out";
    /** Mailbox the mail came from (incoming) */
    mailbox?: string;
    /** `Message-ID` header (without angle brackets) */
    messageId: string;
    inReplyTo?: string;
    from: IMailAddress;
    to: IMailAddress[];
    cc: IMailAddress[];
    subject: string;
    date: Date;
    /** Plain text without the quoted history */
    text: string;
    status: TicketMailStatus;
    ticket?: string;
    /** Tickets found in the mail when it couldn't be assigned clearly */
    candidates: string[];
    matchedBy?: TicketMailMatch;
    /** Attachments (file ids, purpose "ticket") */
    files: string[];
    /** Taken over from a further mailbox: forwarded to the ticket mailbox / moved to the archive folder there */
    forwardedAt?: Date;
    archivedAt?: Date;
    archiveError?: string;
    /** Original mail as .eml (file id) */
    raw?: string;
    /** Account that sent (outgoing) or assigned / ignored (incoming) it */
    handledBy?: string;
}

/** Filter chips of the inbox. */
export type TicketMailListFilter = "unassigned" | "ignored";
export const TicketMailListFilters: TicketMailListFilter[] = ["unassigned", "ignored"];
