import {IDefaultResponse} from "./helper/DefaultResponse";
import {IDatabaseEntry} from "../definations/helper/DatabaseEntry";
import {IUser} from "../definations/User";
import {IQualificationOption} from "../definations/Qualification";
import {ITicketCrewSize, ITicketSettings, ITicketStaffCheck} from "../definations/TicketStaffing";

export type TicketSettingsResponse = IDefaultResponse<ITicketSettings>;

export interface ITicketStaffCandidate extends ITicketStaffCheck {
    user: string;
}

/** Staffing of a ticket: what the systems need and how every employee fits. */
export interface ITicketStaffing {
    /** Qualifications a technician needs for the systems of the ticket */
    required: string[];
    /** All employees (internal accounts): technicians first, then helpers, then the rest; by name */
    candidates: ITicketStaffCandidate[];
    /** Guide value of the settings for type and systems */
    suggestedMinutes?: number;
    /** `false` = no helper / technician qualification set in the ticket settings yet */
    configured: boolean;
    /** Required number (own numbers of the ticket or default of the type) and the default of the type */
    crew: ITicketCrewSize;
    crewDefault: ITicketCrewSize;
}

export interface ITicketStaffingEntities {
    users: Record<string, IDatabaseEntry<IUser>>;
    qualifications: Record<string, IQualificationOption>;
}
export type TicketStaffingResponse = IDefaultResponse<ITicketStaffing, ITicketStaffingEntities>;
