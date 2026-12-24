import {IManufacturer, ISupplier, PartnerKind} from "../definations/Manufacturer";

export type CreateManufacturer = Pick<IManufacturer, "name"> & Partial<Omit<IManufacturer, "name">>;

/** `null` removes optional values; lists replace the stored ones. Renaming keeps the old name as alias. */
export type UpdateManufacturer = Partial<{
    name: string;
    email: string | null;
    phone: string | null;
    website: string | null;
    note: string | null;
    contacts: IManufacturer["contacts"];
    aliases: string[];
    preferredSupplier: string | null;
}>;

export type CreateSupplier = Pick<ISupplier, "name"> & Partial<Omit<ISupplier, "name">>;

export type UpdateSupplier = Partial<{
    name: string;
    customerNumber: string | null;
    email: string | null;
    phone: string | null;
    website: string | null;
    note: string | null;
    contacts: ISupplier["contacts"];
    manufacturers: string[];
}>;

/**
 * Take over a name typed at systems: `manufacturer` given = becomes an alias of it,
 * otherwise a new manufacturer with this name is created.
 */
export interface AssignManufacturerName {
    name: string;
    manufacturer?: string;
}

/** Merge a (duplicate) manufacturer into another one: names, contacts and suppliers move over, it is deleted. */
export interface MergeManufacturer {
    into: string;
}

/** Request to a manufacturer or supplier from a ticket (e-mail from the ticket, answers come back). */
export interface SendPartnerMail {
    kind: PartnerKind;
    partner: string;
    /** Indexes of the chosen contacts; empty = general address */
    contacts: number[];
    /** Further recipients (free addresses) */
    cc?: string[];
    subject?: string;
    text: string;
    /** Systems the request is about (named in the mail) */
    systems?: string[];
    /** Manufacturers the request is about (names, for suppliers) */
    manufacturers?: string[];
    /**
     * Suppliers: our customer number for this mail (replaces the stored one; empty = none). Missing = the stored one.
     * Without number the line is left out of the mail.
     */
    customerNumber?: string;
    /** Own uploads with purpose "ticket" */
    files?: string[];
}
