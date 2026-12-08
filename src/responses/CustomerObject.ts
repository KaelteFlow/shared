import {CustomerObject} from "../definations/CustomerObject";
import {IDefaultResponse} from "./helper/DefaultResponse";
import {IDatabaseEntry} from "../definations/helper/DatabaseEntry";
import {ISearchResponse} from "./helper/SearchResponse";
import {ICustomer} from "../definations/Customer";
import {IUser} from "../definations/User";
import {StatusListFilter} from "../definations/helper/EntryStatus";

export interface ICustomerObjectEntities {
    customers: Record<string, ICustomer>;
    users: Record<string, IUser>;
}

export type CustomerObjectsResponse = ISearchResponse<IDatabaseEntry<CustomerObject>, ICustomerObjectEntities> & {
    /** Number of hits per filter (chips in the UI) for the current search. */
    facets?: Partial<Record<StatusListFilter, number>>;
};
export type CustomerObjectResponse = IDefaultResponse<IDatabaseEntry<CustomerObject>, ICustomerObjectEntities>;