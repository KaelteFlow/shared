import {ISystem, ISystemUnit} from "../definations/System";
import {DynamicField, ISystemType, IUnitType} from "../definations/DynamicFields";
import {IOpenDefect, IProtocolType, ISystemProtocol} from "../definations/Protocol";
import {IDefaultResponse} from "./helper/DefaultResponse";
import {IDatabaseEntry} from "../definations/helper/DatabaseEntry";
import {ISearchResponse} from "./helper/SearchResponse";
import {ICustomer} from "../definations/Customer";
import {CustomerObject} from "../definations/CustomerObject";
import {IUser} from "../definations/User";
import {StatusListFilter} from "../definations/helper/EntryStatus";
import {IQualificationOption} from "../definations/Qualification";

export interface ISystemEntities {
    customers: Record<string, IDatabaseEntry<ICustomer>>;
    objects: Record<string, IDatabaseEntry<CustomerObject>>;
    users: Record<string, IDatabaseEntry<IUser>>;
}

export type SystemsResponse = ISearchResponse<IDatabaseEntry<ISystem>, ISystemEntities> & {
    /** Number of hits per filter (chips in the UI) for the current search. */
    facets?: Partial<Record<StatusListFilter, number>>;
};
export type SystemResponse = IDefaultResponse<IDatabaseEntry<ISystem>, ISystemEntities>;

export type SystemUnitsResponse = IDefaultResponse<IDatabaseEntry<ISystemUnit>[]>;
export type SystemUnitResponse = IDefaultResponse<IDatabaseEntry<ISystemUnit>>;

/** Complete catalog for rendering (small, loaded once and cached by the client). */
export interface ISystemDefinitions {
    fields: IDatabaseEntry<DynamicField>[];
    unitTypes: IDatabaseEntry<IUnitType>[];
    systemTypes: IDatabaseEntry<ISystemType>[];
    protocolTypes: IDatabaseEntry<IProtocolType>[];
    /** Qualification list (names only) – for the required qualifications of Anlagenarten / systems */
    qualificationTypes: IQualificationOption[];
}
export type SystemDefinitionsResponse = IDefaultResponse<ISystemDefinitions>;

/** Filter chips of the field catalog: all or one kind of field. */
export type DynamicFieldListFilter = "all" | "string" | "number" | "boolean" | "enum" | "group" | "switch";
export const DynamicFieldListFilters: DynamicFieldListFilter[] = ["all", "string", "number", "boolean", "enum", "group", "switch"];

export type DynamicFieldsResponse = ISearchResponse<IDatabaseEntry<DynamicField>> & { facets?: Partial<Record<DynamicFieldListFilter, number>> };
export type DynamicFieldResponse = IDefaultResponse<IDatabaseEntry<DynamicField>>;
export type UnitTypesResponse = ISearchResponse<IDatabaseEntry<IUnitType>>;
export type UnitTypeResponse = IDefaultResponse<IDatabaseEntry<IUnitType>>;
export type SystemTypesResponse = ISearchResponse<IDatabaseEntry<ISystemType>>;
export type SystemTypeResponse = IDefaultResponse<IDatabaseEntry<ISystemType>>;

export type ProtocolTypesResponse = ISearchResponse<IDatabaseEntry<IProtocolType>>;
export type ProtocolTypeResponse = IDefaultResponse<IDatabaseEntry<IProtocolType>>;

export interface IProtocolEntities {
    /** Accounts (technician, completed by) */
    users: Record<string, IDatabaseEntry<IUser>>;
}
export type ProtocolsResponse = ISearchResponse<IDatabaseEntry<ISystemProtocol>, IProtocolEntities>;
export type ProtocolResponse = IDefaultResponse<IDatabaseEntry<ISystemProtocol>, IProtocolEntities>;
export type OpenDefectsResponse = IDefaultResponse<IOpenDefect[]>;
