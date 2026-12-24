import {IDefaultResponse} from "./helper/DefaultResponse";
import {ISearchResponse} from "./helper/SearchResponse";
import {IDatabaseEntry} from "../definations/helper/DatabaseEntry";
import {
    IManufacturer,
    ISupplier,
    ITicketManufacturer,
    IUnknownManufacturerName,
    ManufacturerListFilter,
    SupplierListFilter,
} from "../definations/Manufacturer";

/**
 * `entities.suppliers`: suppliers that carry the listed manufacturers – reachable through them if the manufacturer has
 * no contact data of its own. Facets / filter: `complete` = own address or a supplier, `incomplete` = neither.
 */
export type ManufacturersResponse = ISearchResponse<IDatabaseEntry<IManufacturer>, { suppliers?: Record<string, IDatabaseEntry<ISupplier>> }> & {
    facets?: Partial<Record<ManufacturerListFilter, number>>;
};
export type ManufacturerResponse = IDefaultResponse<IDatabaseEntry<IManufacturer>>;
/** Names for proposals in the manufacturer field (sorted) */
export type ManufacturerNamesResponse = IDefaultResponse<string[]>;
export type UnknownManufacturerNamesResponse = IDefaultResponse<IUnknownManufacturerName[]>;

export type SuppliersResponse = ISearchResponse<IDatabaseEntry<ISupplier>> & {
    facets?: Partial<Record<SupplierListFilter, number>>;
};
export type SupplierResponse = IDefaultResponse<IDatabaseEntry<ISupplier>>;

/** Manufacturers of the systems of a ticket, with manufacturers and suppliers in `entities`. */
export type TicketManufacturersResponse = IDefaultResponse<ITicketManufacturer[], {
    manufacturers: Record<string, IDatabaseEntry<IManufacturer>>;
    suppliers: Record<string, IDatabaseEntry<ISupplier>>;
}>;
