import {ICustomer} from "../definations/Customer";
import {IDefaultResponse} from "./helper/DefaultResponse";
import {IDatabaseEntry} from "../definations/helper/DatabaseEntry";
import {ISearchResponse} from "./helper/SearchResponse";
import {IUser} from "../definations/User";
import {StatusListFilter} from "../definations/helper/EntryStatus";

export interface ICustomerEntities {
    users: Record<string, IUser>;
}

export type CustomersResponse = ISearchResponse<IDatabaseEntry<ICustomer>, ICustomerEntities> & {
    /** Number of hits per filter (chips in the UI) for the current search. */
    facets?: Partial<Record<StatusListFilter, number>>;
};
export type CustomerResponse = IDefaultResponse<IDatabaseEntry<ICustomer>, ICustomerEntities>;
