import {IDefaultResponse} from "./helper/DefaultResponse";
import {IDatabaseEntry} from "../definations/helper/DatabaseEntry";
import {IUser} from "../definations/User";
import {IPublicAppointmentOffer, ITicketAppointment, ITicketAppointmentOffer, ITicketSlotProposal, ITicketTimeWindow} from "../definations/TicketScheduling";

/** Calendar of a person of the staffing. */
export interface ITicketScheduleParticipant {
    user: string;
    role: "technician" | "helper";
    /** Outlook could be read – otherwise only internal appointments count ("Kalender nicht verbunden") */
    calendarConnected: boolean;
}

export interface ITicketSchedule {
    proposals: ITicketSlotProposal[];
    /** Everybody considered (suitable or set at the ticket) */
    participants: ITicketScheduleParticipant[];
    /** Required number */
    technicianCount: number;
    helperCount: number;
    /** Working time used (estimate of the ticket or default) */
    durationMinutes: number;
    /** From the priority rule (working days) */
    minDays: number;
    maxDays: number;
    windows: ITicketTimeWindow[];
    /** Why there are no proposals, e.g. no suitable technician */
    problem?: string;
}

export interface ITicketAppointmentEntities {
    users: Record<string, IDatabaseEntry<IUser>>;
}

export type TicketScheduleResponse = IDefaultResponse<ITicketSchedule, ITicketAppointmentEntities>;
export type TicketAppointmentsResponse = IDefaultResponse<IDatabaseEntry<ITicketAppointment>[], ITicketAppointmentEntities>;

/** Proposals sent to customers (newest first). */
export type TicketAppointmentOffersResponse = IDefaultResponse<IDatabaseEntry<ITicketAppointmentOffer>[], ITicketAppointmentEntities>;
export type TicketAppointmentOfferResponse = IDefaultResponse<IDatabaseEntry<ITicketAppointmentOffer>>;

/** Page without login. `taken` = the chosen proposal isn't free anymore. */
export type PublicAppointmentOfferResponse = IDefaultResponse<IPublicAppointmentOffer> & { taken?: boolean };
