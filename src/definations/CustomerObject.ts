import {Limit} from "./helper/Limit";
import {ICustomer} from "./Customer";

export type CustomerObject = Omit<ICustomer, "limits" | "statistics"> & {
    customer: string;
    limits: ICustomerObjectLimits;
    /** Usage of the object quotas (set by the server in responses). */
    statistics?: ICustomerObjectStatistics;

    /** Parking spaces and entrances (coordinates), e.g. for the technicians' route on site. */
    accessPoints?: IObjectAccessPoint[];
    /**
     * Opening hours of the object (when technicians can get in).
     * Can also be changed with PUT_OBJECT_OPENING_HOURS (without PUT_OBJECTS), e.g. by the customer itself.
     */
    openingHours?: IOpeningHours;
}

export interface ICustomerObjectLimits {
    accounts: Limit;
    systems: Limit;
}

export interface ICustomerObjectStatistics {
    systems: number;
}

// ============================================================================
// Access points (parking / entrance)
// ============================================================================

export type ObjectAccessPointType = "parking" | "entrance";
export const ObjectAccessPointTypes: ObjectAccessPointType[] = ["parking", "entrance"];
export const ObjectAccessPointLabels: Record<ObjectAccessPointType, string> = {
    parking: "Parkplatz",
    entrance: "Eingang",
};

export interface IObjectAccessPoint {
    type: ObjectAccessPointType;
    /** Short name, e.g. "Hof hinten", "Lieferanteneingang" */
    label?: string;
    /** Hint, e.g. "Schlüssel beim Hausmeister", "Einfahrt 2,10 m" */
    note?: string;
    latitude: number;
    longitude: number;
}

// ============================================================================
// Opening hours
// ============================================================================

export type Weekday = "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun";
/** Monday first (German week). */
export const Weekdays: Weekday[] = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
export const WeekdayLabels: Record<Weekday, string> = {
    mon: "Montag", tue: "Dienstag", wed: "Mittwoch", thu: "Donnerstag", fri: "Freitag", sat: "Samstag", sun: "Sonntag",
};

/** Time of day as "HH:mm" (24 h, local time of the object). */
export type TimeOfDay = string;
export const TIME_OF_DAY_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

export interface IOpeningTimeSlot {
    from: TimeOfDay;
    to: TimeOfDay;
}

export interface IOpeningHoursDay {
    day: Weekday;
    /** No slots = closed. Several slots e.g. for a lunch break. */
    slots: IOpeningTimeSlot[];
}

export interface IOpeningHours {
    /** One entry per weekday that has opening hours; missing days are closed. */
    days: IOpeningHoursDay[];
    /** Free text, e.g. "An Feiertagen geschlossen", "Zugang nur nach Anmeldung beim Empfang" */
    note?: string;
}

/** Validates the slots of opening hours: format, `from` before `to`, no overlaps, every day only once. */
export function openingHoursError(hours: IOpeningHours): string | undefined {
    const seen = new Set<Weekday>();
    for (const day of hours.days ?? []) {
        if (!Weekdays.includes(day.day)) return `Ungültiger Wochentag: ${day.day}`;
        if (seen.has(day.day)) return `${WeekdayLabels[day.day]} ist doppelt angegeben`;
        seen.add(day.day);

        const slots = [...(day.slots ?? [])].sort((a, b) => a.from.localeCompare(b.from));
        for (let i = 0; i < slots.length; i++) {
            const slot = slots[i];
            if (!TIME_OF_DAY_PATTERN.test(slot.from) || !TIME_OF_DAY_PATTERN.test(slot.to))
                return `${WeekdayLabels[day.day]}: Uhrzeiten im Format HH:MM angeben`;
            if (slot.from >= slot.to) return `${WeekdayLabels[day.day]}: „von“ muss vor „bis“ liegen`;
            if (i > 0 && slots[i - 1].to > slot.from) return `${WeekdayLabels[day.day]}: Zeiten überschneiden sich`;
        }
    }
    return undefined;
}
