import {ICalendarSettings} from "./Calendar";
import {IGeoLocation} from "./helper/GeoLocation";
import {IUserContact} from "./UserContact";
import {EntryStatus} from "./helper/EntryStatus";
import {Limit} from "./helper/Limit";

export type CustomerLimitKey = keyof ICustomerLimits;

export type CustomerType = 'individual' | 'company';
export const CustomerTypes: CustomerType[] = ['individual', 'company'];

export interface ICustomer {
    type: CustomerType;
    status: EntryStatus;

    name: string;
    firstName?: string;

    location: IGeoLocation;
    contacts: IUserContact[];

    website?: string;
    email?: string;
    phone?: string;
    mobile?: string;

    ssoIdP?: ISsoIdP;

    /**
     * Marks the own company (operator of the platform). Its accounts are the employees; global groups
     * (without customer) can only be assigned through the SSO translation table of this customer.
     * Exactly one customer can have this flag. Set by the system only.
     */
    isOwnCompany?: boolean;

    limits: ICustomerLimits;
    statistics: ICustomerStatistics;
}

export interface ISsoIdP {
    server: string;
    domains: string[];
    clientId: string;
    clientSecret?: string;
    additional_scopes: string[];

    /** Name of the claim containing the groups of the user (Microsoft Entra ID: "groups" or "roles"). */
    groupsClaim?: string;
    /** Customer specific translation table: IdP group -> local groups (roles). */
    groupMappings?: ISsoGroupMapping[];
    /** Create accounts automatically on the first SSO login (default: true). Otherwise only existing accounts can log in. */
    autoProvision?: boolean;
    /** Calendar integration of the employees (e.g. Microsoft 365 via Graph). */
    calendar?: ICalendarSettings;
}

export interface ISsoGroupMapping {
    /** Group identifier delivered by the IdP (Entra ID: object id of the group, or the app role / group name). */
    group: string;
    /** Optional readable name of the IdP group (display only). */
    label?: string;
    /** Local roles (ids) that are granted to members of this IdP group. */
    roles: string[];
}

export interface ICustomerLimits {
    /** Accounts with platform access (login) */
    accounts: Limit;
    /** Contacts without platform access */
    contacts: Limit;
    objects: Limit;
    systems: Limit;
    disk: Limit;
}

export interface ICustomerStatistics {
    accounts: number;
    contacts: number;
    objects: number;
    systems: number;
    documents: number;
}