import {ISystem, ISystemUnit} from "../definations/System";
import {ISystemType, IUnitType} from "../definations/DynamicFields";
import {IProtocolType, ISystemProtocol} from "../definations/Protocol";

/** The customer is taken from the object. */
export type CreateSystem = Omit<ISystem, "customer"> & {
    ignoreDoubles?: boolean;
};

/** `object` moves the system to another object (needs PUT_SYSTEMS / POST_SYSTEMS for the target, too). */
export type UpdateSystem = Partial<Omit<CreateSystem, "ignoreDoubles" | "requiredQualifications">> & {
    /** `null` = again the list of the Anlagenart */
    requiredQualifications?: string[] | null;
};

/** customer, object and system are taken from the system. */
export type CreateSystemUnit = Omit<ISystemUnit, "customer" | "object">;
export type UpdateSystemUnit = Partial<Omit<ISystemUnit, "customer" | "object" | "system" | "unitType" | "parent">>;

export type CreateUnitType = IUnitType;
export type UpdateUnitType = Partial<IUnitType>;
export type CreateSystemType = ISystemType;
export type UpdateSystemType = Partial<ISystemType>;

export type CreateProtocolType = IProtocolType;
export type UpdateProtocolType = Partial<IProtocolType>;

/** New draft; customer / object / status / version are set by the server, performedBy defaults to the acting account. */
export type CreateProtocol = Pick<ISystemProtocol, "system" | "protocolType"> & Partial<Pick<ISystemProtocol, "performedAt" | "performedBy" | "summary" | "ticket">>;
/** Changes of a draft (completed protocols are locked) */
export type UpdateProtocol = Partial<Pick<ISystemProtocol, "performedAt" | "performedBy" | "summary" | "values" | "units" | "defects" | "resolvedDefects" | "photos">>;
