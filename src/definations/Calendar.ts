/**
 * Calendar integration (provider independent).
 * Providers: Microsoft 365 (Graph) today, Google / own calendars can be added later
 * (see `ICalendarProvider` in the backend-sdk).
 */

export type CalendarProviderId = "microsoft" | "google" | "custom";

/** Per customer (stored with the SSO configuration). */
export interface ICalendarSettings {
    /** `none` / missing = no calendar integration. */
    provider?: CalendarProviderId | "none";
    /**
     * Read / write with an application permission (Microsoft: `Calendars.Read` / `Calendars.ReadWrite`
     * as application permission with admin consent). Default: true.
     */
    useApplication?: boolean;
    /**
     * Fallback: the user consents at the SSO login (delegated permission + offline access),
     * the refresh token is stored encrypted and used when the application permission is missing.
     */
    delegatedFallback?: boolean;
    /** Write reservations / bookings as events into the calendar of the employee. */
    writeEvents?: boolean;
    /** Time zone for all-day events, default "Europe/Berlin". */
    timeZone?: string;
}

export type CalendarShowAs = "free" | "tentative" | "busy" | "oof" | "workingElsewhere" | "unknown";

/** Event read from a calendar. Private events of other users are masked by the core. */
export interface ICalendarEvent {
    id: string;
    subject: string;
    location?: string;
    /** ISO date time (UTC) – for all-day events the start of the day in the calendar's time zone. */
    start: string;
    /** ISO date time (UTC), exclusive. */
    end: string;
    allDay: boolean;
    /** Marked private / confidential in the calendar. */
    private: boolean;
    showAs?: CalendarShowAs;
    /** Start of the text (to find a ticket number) */
    bodyPreview?: string;
    /** Data as the calendar delivered it (Microsoft Graph event) – to see how it can be linked to a ticket */
    raw?: Record<string, unknown>;
}

/** Event written into a calendar. */
export interface ICalendarEventInput {
    subject: string;
    /** Plain text. */
    body?: string;
    location?: string;
    /**
     * All-day: `YYYY-MM-DD` (end exclusive, i.e. the day after the last day).
     * Otherwise ISO date time.
     */
    start: string;
    end: string;
    allDay: boolean;
    /** Default "free" – a tool reservation shouldn't block the employee's calendar. */
    showAs?: "free" | "busy";
}

export interface ICalendarStatus {
    /** A calendar integration is configured for the user's customer. */
    available: boolean;
    provider?: CalendarProviderId;
    canRead: boolean;
    canWrite: boolean;
    /** Why it isn't available (for the UI), e.g. "not_configured", "no_permission", "no_consent". */
    reason?: string;
}
