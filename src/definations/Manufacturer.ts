/**
 * Manufacturers (Hersteller) and suppliers (Lieferanten) with their contacts, e.g. for requests from a Vorgang.
 *
 * The systems keep the manufacturer as text in a field with `suggestions: "manufacturers"` (proposals from this list,
 * new names can be typed in). A value belongs to a manufacturer if its key (`manufacturerKey`) is the key of the name or
 * of an alias. Unknown names stay text at the systems until they are taken over or assigned (alias) in the
 * administration. Spare parts are ordered at suppliers; one supplier carries several manufacturers.
 */

export interface IPartnerContact {
    /** E.g. "Max Mustermann" or "Technischer Support" */
    name: string;
    /** E.g. "Vertrieb Süd", "Ersatzteile", "Technik" */
    role?: string;
    email?: string;
    phone?: string;
    note?: string;
}

/** @deprecated use IPartnerContact */
export type IManufacturerContact = IPartnerContact;

/** Common data of manufacturers and suppliers */
export interface IPartner {
    name: string;
    /** General address (e.g. service@…), used if no contact is chosen */
    email?: string;
    phone?: string;
    website?: string;
    note?: string;
    contacts: IPartnerContact[];
}

export interface IManufacturer extends IPartner {
    /** Other spellings at the systems, e.g. "Daikin Europe", "DAIKIN Industries" (renaming keeps the old name here) */
    aliases: string[];
    /** Supplier that is proposed first for spare parts of this manufacturer */
    preferredSupplier?: string;
}

export interface ISupplier extends IPartner {
    /** Our customer number at the supplier – stands in every request */
    customerNumber?: string;
    /** Manufacturers the supplier carries (ids) */
    manufacturers: string[];
}

export type ManufacturerListFilter = "all" | "complete" | "incomplete";
export const ManufacturerListFilters: ManufacturerListFilter[] = ["all", "complete", "incomplete"];
export type SupplierListFilter = "all" | "complete" | "incomplete";
export const SupplierListFilters: SupplierListFilter[] = ["all", "complete", "incomplete"];

/** A partner can be written to: general address or a contact with address. */
export function partnerHasAddress(partner: Pick<IPartner, "email" | "contacts">): boolean {
    return !!partner.email || partner.contacts.some(contact => !!contact.email);
}

/**
 * Key for comparing manufacturer names: case, spaces, dots, dashes etc. don't matter
 * ("Daikin", "DAIKIN ", "Mitsubishi-Electric" = "mitsubishi electric").
 */
export function manufacturerKey(name: string): string {
    return name.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

/** Name of a manufacturer typed at systems that isn't in the list yet (administration). */
export interface IUnknownManufacturerName {
    /** Most used spelling */
    name: string;
    key: string;
    /** All spellings with the same key */
    variants: string[];
    /** Number of systems and units with this name */
    count: number;
}

/** Where a manufacturer was found in a ticket: system (and unit) + field. */
export interface ITicketManufacturerSource {
    system: string;
    unit?: string;
    /** Name of the unit, e.g. "Außeneinheit A" */
    unitName?: string;
    field: string;
    /** Value as typed, e.g. "Daikin" */
    value: string;
}

/**
 * Manufacturer of the systems of a ticket. `manufacturer` missing = name not in the list (yet).
 * `suppliers` = suppliers that carry the manufacturer, preferred one first.
 */
export interface ITicketManufacturer {
    name: string;
    manufacturer?: string;
    suppliers: string[];
    sources: ITicketManufacturerSource[];
}

export type PartnerKind = "manufacturer" | "supplier";
export const PartnerKindLabels: Record<PartnerKind, string> = { manufacturer: "Hersteller", supplier: "Lieferant" };

/**
 * Text that tells the partner how to answer – in every request. Many partners only have ONE field for our commission,
 * so ticket number and reference go into it together ({@link ticketCommission}).
 */
export function manufacturerCommissionNotice(number: string, reference?: string): string {
    return `Unsere Kommission: ${ticketCommission(number, reference)}\n`
        + "Bitte geben Sie diese Kommission vollständig bei jeder Antwort, jedem Angebot, jeder Auftragsbestätigung und Lieferung an.";
}

/**
 * Commission of requests – ONE value for the single commission field of the partners: our number and – if set – the
 * reference of the external system without spaces, e.g. "T-k7f3x/4711" (answers are found by the number in it).
 */
export function ticketCommission(number: string, reference?: string): string {
    const ref = reference?.trim().replace(/\s+/g, "");
    return ref ? `${number}/${ref}` : number;
}
