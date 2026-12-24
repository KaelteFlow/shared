/**
 * Appointments of tickets: time windows like the parcel services ("Vormittag 07–12 Uhr"), never a fixed time for the customer.
 *
 * Everything here is pure (no I/O): the backend feeds the busy times (Outlook + internal appointments), the opening hours of
 * the object and the settings in, `proposeTicketSlots` returns the proposals. Times are computed in the time zone of the
 * settings (default Europe/Berlin), independent of the server's zone.
 */
import {IOpeningHours, TimeOfDay, Weekday, Weekdays} from "./CustomerObject";
import {TicketPriority} from "./Ticket";

// ============================================================================
// Settings
// ============================================================================

export interface ITicketTimeWindow {
    /** Stable key, e.g. "morning" */
    key: string;
    /** Shown to customers, e.g. "Vormittag" */
    label: string;
    /** Arrival between `start` and `end` ("HH:mm", local time) */
    start: TimeOfDay;
    end: TimeOfDay;
}

/** Earliest / latest proposal in working days from today (0 = today). */
export interface ITicketPriorityRule {
    priority: TicketPriority;
    minDays: number;
    maxDays: number;
}

/** German states (public holidays differ). */
export type GermanState = "BW" | "BY" | "BE" | "BB" | "HB" | "HH" | "HE" | "MV" | "NI" | "NW" | "RP" | "SL" | "SN" | "ST" | "SH" | "TH";
export const GermanStateLabels: Record<GermanState, string> = {
    BW: "Baden-Württemberg", BY: "Bayern", BE: "Berlin", BB: "Brandenburg", HB: "Bremen", HH: "Hamburg", HE: "Hessen",
    MV: "Mecklenburg-Vorpommern", NI: "Niedersachsen", NW: "Nordrhein-Westfalen", RP: "Rheinland-Pfalz", SL: "Saarland",
    SN: "Sachsen", ST: "Sachsen-Anhalt", SH: "Schleswig-Holstein", TH: "Thüringen",
};
export const GermanStates = Object.keys(GermanStateLabels) as GermanState[];

export interface ITicketSchedulingSettings {
    windows: ITicketTimeWindow[];
    priorityRules: ITicketPriorityRule[];
    /** Free time before and after a job (way, preparation) */
    bufferMinutes: number;
    /** Working days of the company */
    workdays: Weekday[];
    /** Public holidays of this state (nationwide ones always count) */
    holidayRegion?: GermanState;
    /** Proposals stay reserved for so long (then they're released) */
    reservationHours: number;
    /** Working time if the ticket has no estimate */
    defaultMinutes: number;
    timeZone: string;
}

export const DEFAULT_TICKET_TIME_WINDOWS: ITicketTimeWindow[] = [
    { key: "morning", label: "Vormittag", start: "07:00", end: "12:00" },
    { key: "midday", label: "Mittag", start: "10:00", end: "14:00" },
    { key: "afternoon", label: "Nachmittag", start: "12:00", end: "17:00" },
];

export const DEFAULT_TICKET_PRIORITY_RULES: ITicketPriorityRule[] = [
    { priority: "emergency", minDays: 0, maxDays: 1 },
    { priority: "high", minDays: 1, maxDays: 3 },
    { priority: "normal", minDays: 3, maxDays: 14 },
    { priority: "low", minDays: 7, maxDays: 42 },
];

export const DEFAULT_TICKET_SCHEDULING_SETTINGS: ITicketSchedulingSettings = {
    windows: DEFAULT_TICKET_TIME_WINDOWS,
    priorityRules: DEFAULT_TICKET_PRIORITY_RULES,
    bufferMinutes: 30,
    workdays: ["mon", "tue", "wed", "thu", "fri"],
    reservationHours: 48,
    defaultMinutes: 120,
    timeZone: "Europe/Berlin",
};

/** Proposals beyond the latest day of the priority are searched up to this many working days ahead. */
export const TICKET_SCHEDULING_HORIZON_DAYS = 30;
/** Arrival times inside a window are tried in these steps. */
export const TICKET_SCHEDULING_STEP_MINUTES = 15;

/** Error text for invalid settings (`undefined` = fine). */
export function schedulingSettingsError(settings: ITicketSchedulingSettings): string | undefined {
    if (!settings.windows.length) return "Mindestens ein Zeitfenster angeben.";
    const keys = new Set<string>();
    for (const window of settings.windows) {
        if (!window.key || keys.has(window.key)) return "Jedes Zeitfenster braucht einen eigenen Schlüssel.";
        keys.add(window.key);
        if (!window.label?.trim()) return "Jedes Zeitfenster braucht eine Bezeichnung.";
        if (!TIME_PATTERN.test(window.start) || !TIME_PATTERN.test(window.end)) return `${window.label}: Uhrzeiten im Format HH:MM angeben.`;
        if (window.start >= window.end) return `${window.label}: „von“ muss vor „bis“ liegen.`;
    }
    for (const rule of settings.priorityRules)
        if (rule.minDays < 0 || rule.maxDays < rule.minDays) return "Bei den Prioritäten muss „frühestens“ vor „spätestens“ liegen.";
    if (!settings.workdays.length) return "Mindestens einen Arbeitstag angeben.";
    if (settings.workdays.some(day => !Weekdays.includes(day))) return "Ungültiger Arbeitstag.";
    if (settings.holidayRegion && !GermanStates.includes(settings.holidayRegion)) return "Unbekanntes Bundesland.";
    return undefined;
}

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

// ============================================================================
// Time zone helpers (Intl only, no library)
// ============================================================================

/** Local date "YYYY-MM-DD" of an instant in the zone. */
export function zonedDay(instant: Date | number, timeZone: string): string {
    const parts = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date(instant));
    const get = (type: string) => parts.find(part => part.type === type)!.value;
    return `${get("year")}-${get("month")}-${get("day")}`;
}

/** Offset of the zone at the instant in ms (local = UTC + offset). */
function zoneOffset(instant: number, timeZone: string): number {
    const parts = new Intl.DateTimeFormat("en-US", {
        timeZone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit",
    }).formatToParts(new Date(instant));
    const get = (type: string) => Number(parts.find(part => part.type === type)!.value);
    const asUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second"));
    return asUtc - Math.floor(instant / 1000) * 1000;
}

/** Instant of a local date + time in the zone ("2026-12-15", "07:00"). */
export function zonedTime(day: string, time: TimeOfDay, timeZone: string): number {
    const [y, m, d] = day.split("-").map(Number);
    const [hh, mm] = time.split(":").map(Number);
    const local = Date.UTC(y, m - 1, d, hh, mm);
    let utc = local - zoneOffset(local, timeZone);
    // second pass for the days the offset changes
    utc = local - zoneOffset(utc, timeZone);
    return utc;
}

/** "HH:mm" → minutes after midnight */
export function minutesOfDay(time: TimeOfDay): number {
    const [hh, mm] = time.split(":").map(Number);
    return hh * 60 + mm;
}

/** Calendar arithmetic on "YYYY-MM-DD" (time zone independent). */
export function addDays(day: string, days: number): string {
    const [y, m, d] = day.split("-").map(Number);
    return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

/** Weekday of "YYYY-MM-DD". */
export function weekdayOf(day: string): Weekday {
    const [y, m, d] = day.split("-").map(Number);
    const index = new Date(Date.UTC(y, m - 1, d)).getUTCDay(); // 0 = Sunday
    return Weekdays[(index + 6) % 7];
}

// ============================================================================
// Public holidays (Germany)
// ============================================================================

/** Easter Sunday (Gregorian, anonymous algorithm) as "YYYY-MM-DD". */
export function easterSunday(year: number): string {
    const a = year % 19, b = Math.floor(year / 100), c = year % 100, d = Math.floor(b / 4), e = b % 4;
    const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
    const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
    return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/** Public holidays of the year: nationwide ones plus those of the state. */
export function germanHolidays(year: number, state?: GermanState): Map<string, string> {
    const easter = easterSunday(year);
    const fixed = (month: number, day: number) => `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    const result = new Map<string, string>([
        [fixed(1, 1), "Neujahr"],
        [addDays(easter, -2), "Karfreitag"],
        [addDays(easter, 1), "Ostermontag"],
        [fixed(5, 1), "Tag der Arbeit"],
        [addDays(easter, 39), "Christi Himmelfahrt"],
        [addDays(easter, 50), "Pfingstmontag"],
        [fixed(10, 3), "Tag der Deutschen Einheit"],
        [fixed(12, 25), "1. Weihnachtstag"],
        [fixed(12, 26), "2. Weihnachtstag"],
    ]);
    if (!state) return result;
    const add = (states: GermanState[], day: string, name: string) => { if (states.includes(state)) result.set(day, name); };
    add(["BW", "BY", "ST"], fixed(1, 6), "Heilige Drei Könige");
    add(["BE", "MV"], fixed(3, 8), "Internationaler Frauentag");
    add(["BW", "BY", "HE", "NW", "RP", "SL"], addDays(easter, 60), "Fronleichnam");
    add(["SL"], fixed(8, 15), "Mariä Himmelfahrt");
    add(["TH"], fixed(9, 20), "Weltkindertag");
    add(["BB", "HB", "HH", "MV", "NI", "SN", "ST", "SH", "TH"], fixed(10, 31), "Reformationstag");
    add(["BW", "BY", "NW", "RP", "SL"], fixed(11, 1), "Allerheiligen");
    if (state === "SN") {
        // Wednesday before 23 November
        let day = fixed(11, 22);
        while (weekdayOf(day) !== "wed") day = addDays(day, -1);
        result.set(day, "Buß- und Bettag");
    }
    return result;
}

// ============================================================================
// Proposals
// ============================================================================

/** Busy time of a person (ms since epoch, end exclusive). */
export interface IBusyInterval {
    start: number;
    end: number;
}

export interface ITicketSlotProposal {
    /** First and last day ("YYYY-MM-DD"), equal for jobs of one day */
    day: string;
    lastDay: string;
    /** Time window of the arrival (key) */
    window: string;
    /** Planned work, internal (ISO) – the customer only sees the window */
    start: string;
    end: string;
    /** Later than the latest day of the priority (nothing earlier was free) */
    late: boolean;
    /** People chosen for this proposal (fixed ones first) */
    technicians: string[];
    helpers: string[];
}

/** A person who can be planned, with the busy times. */
export interface ISchedulingPerson {
    user: string;
    busy: IBusyInterval[];
}

export interface ITicketSchedulingInput {
    now: Date | number;
    settings: ITicketSchedulingSettings;
    priority: TicketPriority;
    durationMinutes: number;
    /**
     * Who can go as technician / helper (with the qualifications), best choice first (e.g. least booked).
     * A technician can also go as helper if listed there.
     */
    technicians: ISchedulingPerson[];
    helpers: ISchedulingPerson[];
    /** Already set at the ticket – always part of the proposal (have to be free) */
    fixedTechnicians?: string[];
    fixedHelpers?: string[];
    /** Required number (fixed people count) */
    technicianCount: number;
    helperCount: number;
    /** Opening hours of the object; missing / without days = always accessible */
    openingHours?: IOpeningHours | null;
    /** Default 3 */
    count?: number;
}

/** Working day of the company and no public holiday. */
function isWorkday(day: string, settings: ITicketSchedulingSettings, holidays: Map<number, Map<string, string>>): boolean {
    if (!settings.workdays.includes(weekdayOf(day))) return false;
    const year = Number(day.slice(0, 4));
    if (!holidays.has(year)) holidays.set(year, germanHolidays(year, settings.holidayRegion));
    return !holidays.get(year)!.has(day);
}

function overlaps(busy: IBusyInterval[], start: number, end: number): boolean {
    return busy.some(interval => interval.start < end && interval.end > start);
}

/** The object is accessible for the whole time (local minutes of the day). */
function openFor(openingHours: IOpeningHours | null | undefined, day: string, from: number, to: number): boolean {
    if (!openingHours?.days?.length) return true;
    const entry = openingHours.days.find(item => item.day === weekdayOf(day));
    if (!entry) return false;
    return entry.slots.some(slot => minutesOfDay(slot.from) <= from && minutesOfDay(slot.to) >= to);
}

/** Accessible at all on the day (multi-day jobs). */
function openOn(openingHours: IOpeningHours | null | undefined, day: string): boolean {
    if (!openingHours?.days?.length) return true;
    return !!openingHours.days.find(item => item.day === weekdayOf(day))?.slots.length;
}

/**
 * Picks the staffing for a time: the fixed people (all have to be free) plus free people from the pools in their order
 * until the number is reached. `undefined` if not enough people are free.
 */
export function pickCrew(
    input: Pick<ITicketSchedulingInput, "technicians" | "helpers" | "fixedTechnicians" | "fixedHelpers" | "technicianCount" | "helperCount">,
    isFree: (person: ISchedulingPerson) => boolean,
): { technicians: string[]; helpers: string[] } | undefined {
    const byId = new Map<string, ISchedulingPerson>();
    for (const person of [...input.technicians, ...input.helpers]) byId.set(person.user, person);
    const used = new Set<string>();
    const take = (fixed: string[] | undefined, pool: ISchedulingPerson[], count: number): string[] | undefined => {
        const chosen: string[] = [];
        for (const id of fixed ?? []) {
            if (used.has(id)) continue;
            const person = byId.get(id) ?? { user: id, busy: [] };
            if (!isFree(person)) return undefined;
            chosen.push(id);
            used.add(id);
        }
        for (const person of pool) {
            if (chosen.length >= count) break;
            if (used.has(person.user) || !isFree(person)) continue;
            chosen.push(person.user);
            used.add(person.user);
        }
        return chosen.length >= count ? chosen : undefined;
    };
    const technicians = take(input.fixedTechnicians, input.technicians, Math.max(0, input.technicianCount));
    if (!technicians) return undefined;
    const helpers = take(input.fixedHelpers, input.helpers, Math.max(0, input.helperCount));
    if (!helpers) return undefined;
    return { technicians, helpers };
}

/**
 * Proposals on different days: per day the earliest window in which enough technicians and helpers are free for the
 * working time (plus buffer before and after), the object is open and the job ends by the end of the last window.
 * Jobs longer than one working day take whole consecutive working days.
 * Searched from the earliest to the latest day of the priority, if that isn't enough further (marked `late`).
 */
export function proposeTicketSlots(input: ITicketSchedulingInput): ITicketSlotProposal[] {
    const { settings } = input;
    const count = input.count ?? 3;
    const now = new Date(input.now).getTime();
    const zone = settings.timeZone;
    const windows = [...settings.windows].sort((a, b) => a.start.localeCompare(b.start));
    if (!windows.length) return [];
    const dayStart = minutesOfDay(windows[0].start);
    const dayEnd = Math.max(...windows.map(window => minutesOfDay(window.end)));
    const capacity = dayEnd - dayStart;
    const duration = Math.max(1, Math.round(input.durationMinutes));
    const buffer = Math.max(0, settings.bufferMinutes) * 60_000;
    const rule = settings.priorityRules.find(entry => entry.priority === input.priority)
        ?? DEFAULT_TICKET_PRIORITY_RULES.find(entry => entry.priority === input.priority)!;
    const holidays = new Map<number, Map<string, string>>();
    /** Staffing that is free during all the intervals */
    const crewFor = (intervals: [number, number][]) =>
        pickCrew(input, person => intervals.every(([start, end]) => !overlaps(person.busy, start - buffer, end + buffer)));

    // Working days from today: index 0 = today (if it's a working day) or the next one
    const days: string[] = [];
    let cursor = zonedDay(now, zone);
    while (days.length < TICKET_SCHEDULING_HORIZON_DAYS + rule.maxDays + 1) {
        if (isWorkday(cursor, settings, holidays)) days.push(cursor);
        cursor = addDays(cursor, 1);
    }
    // index 0 = today if it's a working day, otherwise the next one
    const first = Math.min(rule.minDays, days.length - 1);
    const latest = rule.maxDays;

    const result: ITicketSlotProposal[] = [];
    const daysNeeded = Math.max(1, Math.ceil(duration / capacity));

    for (let index = first; index < days.length && result.length < count; index++) {
        const day = days[index];
        if (daysNeeded === 1) {
            let found: ITicketSlotProposal | undefined;
            for (const window of windows) {
                const windowStart = minutesOfDay(window.start);
                const windowEnd = minutesOfDay(window.end);
                for (let arrival = windowStart; arrival <= windowEnd && !found; arrival += TICKET_SCHEDULING_STEP_MINUTES) {
                    const finish = arrival + duration;
                    if (finish > dayEnd) break;
                    const start = zonedTime(day, toTime(arrival), zone);
                    const end = start + duration * 60_000;
                    if (start < now) continue;
                    if (!openFor(input.openingHours, day, arrival, finish)) continue;
                    const crew = crewFor([[start, end]]);
                    if (!crew) continue;
                    found = { day, lastDay: day, window: window.key, start: new Date(start).toISOString(), end: new Date(end).toISOString(), late: index > latest, ...crew };
                }
                if (found) break;
            }
            if (found) result.push(found);
        } else {
            // Consecutive working days, everybody free the whole working time of each day
            const span = days.slice(index, index + daysNeeded);
            if (span.length < daysNeeded) break;
            const consecutive = span.every((entry, i) => i === 0 || entry === nextWorkday(span[i - 1], days));
            if (!consecutive) continue;
            const start = zonedTime(span[0], toTime(dayStart), zone);
            if (start < now) continue;
            if (!span.every(entry => openOn(input.openingHours, entry))) continue;
            const crew = crewFor(span.map(entry => [zonedTime(entry, toTime(dayStart), zone), zonedTime(entry, toTime(dayEnd), zone)] as [number, number]));
            if (!crew) continue;
            const rest = duration - (daysNeeded - 1) * capacity;
            const lastDay = span[span.length - 1];
            const end = zonedTime(lastDay, toTime(dayStart + rest), zone);
            result.push({ day: span[0], lastDay, window: windows[0].key, start: new Date(start).toISOString(), end: new Date(end).toISOString(), late: index > latest, ...crew });
            // the next proposal starts after this span
            index += daysNeeded - 1;
        }
    }
    return result;
}

function nextWorkday(day: string, days: string[]): string | undefined {
    const index = days.indexOf(day);
    return index >= 0 ? days[index + 1] : undefined;
}

function toTime(minutes: number): TimeOfDay {
    return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}

// ============================================================================
// Appointments
// ============================================================================

/** `tentative` = reserved proposal (expires), `confirmed` = fixed appointment, `released` = given back / expired / cancelled. */
export type TicketAppointmentStatus = "tentative" | "confirmed" | "released";
export const TicketAppointmentStatuses: TicketAppointmentStatus[] = ["tentative", "confirmed", "released"];
export const TicketAppointmentStatusLabels: Record<TicketAppointmentStatus, string> = {
    tentative: "Vorläufig reserviert",
    confirmed: "Fester Termin",
    released: "Freigegeben",
};

export interface ITicketAppointmentCalendarEvent {
    user: string;
    eventId: string;
}

/**
 * Where the appointment comes from: `planned` = old planning with proposals (no longer offered), `manual` = entered by
 * the office in KälteFlow, `calendar` = found in the calendars of the employees (external reference of the ticket in
 * the event). KälteFlow doesn't plan anymore – it only reads.
 */
export type TicketAppointmentSource = "planned" | "manual" | "calendar";
export const TicketAppointmentSourceLabels: Record<TicketAppointmentSource, string> = {
    planned: "Geplant",
    manual: "In KälteFlow eingetragen",
    calendar: "Aus dem Kalender",
};

/** Event of an employee's calendar the appointment was found in (never deleted by KälteFlow) */
export interface ITicketAppointmentSourceEvent {
    user: string;
    eventId: string;
    subject?: string;
}

export interface ITicketAppointment {
    ticket: string;
    status: TicketAppointmentStatus;
    /** Missing = planned (older appointments) */
    source?: TicketAppointmentSource;
    /** `calendar`: the events it was found in (one per employee) */
    sourceEvents?: ITicketAppointmentSourceEvent[];
    /** `calendar`: "<start>|<end>" – one appointment per ticket and time */
    calendarKey?: string;
    /** `manual`: note of the office */
    note?: string;
    /** Time window of the arrival (key) and its label / times at the time of the reservation */
    window: string;
    windowLabel: string;
    windowStart: TimeOfDay;
    windowEnd: TimeOfDay;
    /** First and last day ("YYYY-MM-DD") */
    day: string;
    lastDay: string;
    /** Planned work (internal) */
    start: Date;
    end: Date;
    /** Staffing of the proposal – blocked for others (`users` = all of them) */
    users: string[];
    technicians: string[];
    helpers: string[];
    /** Tentative: released automatically afterwards */
    expiresAt?: Date;
    /** Confirmed: events written into the calendars (Outlook) */
    calendarEvents: ITicketAppointmentCalendarEvent[];
    createdBy?: string;
    confirmedAt?: Date;
    confirmedBy?: string;
    releasedAt?: Date;
    /** Why it was released, e.g. "expired", "cancelled", "other_confirmed" */
    releaseReason?: string;
}

/** "Di., 16.12.2026, Vormittag (07:00–12:00 Uhr)" */
export function formatAppointmentWindow(appointment: Pick<ITicketAppointment, "day" | "lastDay" | "windowLabel" | "windowStart" | "windowEnd">): string {
    const format = (day: string) => {
        const [y, m, d] = day.split("-");
        const weekday = ["Mo.", "Di.", "Mi.", "Do.", "Fr.", "Sa.", "So."][Weekdays.indexOf(weekdayOf(day))];
        return `${weekday}, ${d}.${m}.${y}`;
    };
    const days = appointment.lastDay && appointment.lastDay !== appointment.day ? `${format(appointment.day)} bis ${format(appointment.lastDay)}` : format(appointment.day);
    // Entered by hand / from the calendar: only the times
    if (!appointment.windowLabel) return `${days}, ${appointment.windowStart}–${appointment.windowEnd} Uhr`;
    return `${days}, ${appointment.windowLabel} (${appointment.windowStart}–${appointment.windowEnd} Uhr)`;
}

// ============================================================================
// Choice by the customer (e-mail with links, page without login)
// ============================================================================

/** `open` = waits for the choice; `chosen` / `declined` = answered; `expired` = reservations ran out; `withdrawn` = replaced / fixed internally. */
export type TicketAppointmentOfferStatus = "open" | "chosen" | "declined" | "expired" | "withdrawn";
export const TicketAppointmentOfferStatuses: TicketAppointmentOfferStatus[] = ["open", "chosen", "declined", "expired", "withdrawn"];
export const TicketAppointmentOfferStatusLabels: Record<TicketAppointmentOfferStatus, string> = {
    open: "Wartet auf Auswahl",
    chosen: "Termin gewählt",
    declined: "Keiner passt",
    expired: "Abgelaufen",
    withdrawn: "Zurückgezogen",
};

/** Proposals sent to a customer. The link holds a random token; only its hash is stored. */
export interface ITicketAppointmentOffer {
    ticket: string;
    /** Reserved appointments (tentative) in the order of the e-mail */
    appointments: string[];
    email: string;
    name?: string;
    status: TicketAppointmentOfferStatus;
    /** = end of the reservations */
    expiresAt: Date;
    chosenAppointment?: string;
    /** Text of the customer with "Keiner passt" */
    declineMessage?: string;
    respondedAt?: Date;
    sentBy?: string;
}

/** Length of the random token in bytes (base64url in the link). */
export const APPOINTMENT_OFFER_TOKEN_BYTES = 24;
/** Text of the customer with "Keiner passt" */
export const APPOINTMENT_DECLINE_MESSAGE_MAX_LENGTH = 2000;

/** What the page without login shows (no internal data, no internal times). */
export interface IPublicAppointmentOffer {
    status: TicketAppointmentOfferStatus;
    /** "T-k7f3x" */
    number: string;
    subject: string;
    /** Street, zip city of the object */
    address?: string;
    company?: string;
    name?: string;
    slots: { index: number; label: string; available: boolean }[];
    expiresAt: string;
    /** Label of the chosen slot (status chosen) */
    chosen?: string;
}

// ============================================================================
// Calendar of the appointment block (employees × days: internal appointments + Microsoft 365)
// ============================================================================

/** Calendar of an employee: `available` = Microsoft 365 readable; `none` = no calendar (only internal); `hidden` = no right to read it */
export type TicketCalendarState = "available" | "none" | "hidden";

/** Internal appointment (reservation / fixed) of any ticket */
export interface ITicketCalendarAppointment {
    user: string;
    ticket: string;
    number: string;
    subject: string;
    status: "tentative" | "confirmed";
    start: Date | string;
    end: Date | string;
    window: string;
}

/** Event of the external calendar; `tickets` = ticket numbers found in subject / place / text (prepared linking) */
export interface ITicketCalendarEvent {
    user: string;
    id: string;
    subject: string;
    location?: string;
    start: string;
    end: string;
    allDay: boolean;
    private: boolean;
    showAs?: string;
    tickets: { number: string; ticket?: string }[];
    /** Raw data of the interface (missing for private events) */
    raw?: Record<string, unknown>;
}

export interface ITicketCalendar {
    from: string;
    to: string;
    users: Record<string, { state: TicketCalendarState; reason?: string }>;
    appointments: ITicketCalendarAppointment[];
    events: ITicketCalendarEvent[];
}

export const TICKET_CALENDAR_MAX_DAYS = 31;
export const TICKET_CALENDAR_MAX_USERS = 30;

/** Office: appointment entered by hand in KälteFlow (no planning, no calendar entry is written) */
export interface CreateManualTicketAppointment {
    /** "YYYY-MM-DD" */
    day: string;
    /** Last day of a several-day appointment; missing = `day` */
    lastDay?: string;
    /** "HH:MM" (time zone of the ticket settings) */
    start: TimeOfDay;
    end: TimeOfDay;
    /** Employees on site (technician / helper by qualification) */
    users: string[];
    note?: string;
}

/** Result of reading the calendars */
export interface ITicketCalendarSyncResult {
    /** Employees whose calendar could be read / not */
    read: number;
    failed: number;
    /** Appointments found (new / changed / gone) */
    created: number;
    updated: number;
    removed: number;
}

/** Calendars are read from … to … (relative to now) */
export const TICKET_CALENDAR_SYNC_PAST_DAYS = 60;
export const TICKET_CALENDAR_SYNC_FUTURE_DAYS = 120;
