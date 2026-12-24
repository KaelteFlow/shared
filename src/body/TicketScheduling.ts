import {ITicketSlotProposal} from "../definations/TicketScheduling";

/** Reserve proposals (tentative, they expire). Earlier tentative reservations of the ticket are released. */
export interface ReserveTicketSlots {
    slots: Pick<ITicketSlotProposal, "day" | "lastDay" | "window" | "start" | "end" | "technicians" | "helpers">[];
}

/** Sends the reserved proposals to the customer (e-mail with links, choice without login). */
export interface SendTicketAppointmentOffer {
    email: string;
    name?: string;
    /** Personal text above the proposals */
    message?: string;
}

/** Page without login: the token from the link. */
export interface PublicAppointmentOfferToken {
    token: string;
}

export interface ChooseAppointmentSlot extends PublicAppointmentOfferToken {
    /** Index of the proposal in the e-mail */
    slot: number;
}

export interface DeclineAppointmentOffer extends PublicAppointmentOfferToken {
    message?: string;
}
