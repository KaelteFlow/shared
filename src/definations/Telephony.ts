/**
 * Telephony (phone calls, e.g. 3CX): caller lookup and calls in the timeline of a ticket.
 * The telephony module (`modules/module-telephony`) uses these through `getTicketService()` of the backend-sdk;
 * the data of customers and contacts stays in the core.
 */

export type CallDirection = "inbound" | "outbound";
export const CallDirectionLabels: Record<CallDirection, string> = { inbound: "Eingehend", outbound: "Ausgehend" };

/**
 * Phone number in a comparable form: `+49711123456`. `00` and a leading `0` become the country code,
 * "(0)" after the country code and all separators are removed. Numbers without area code stay digits only.
 * `null` = no digits.
 */
export function normalizePhoneNumber(raw: string | undefined | null, countryCode = "49"): string | null {
    if (!raw) return null;
    const text = String(raw).trim().replace(/\(0\)/g, "");
    const plus = text.startsWith("+");
    const digits = text.replace(/\D/g, "");
    if (!digits) return null;
    if (plus) return `+${digits}`;
    if (digits.startsWith("00")) return `+${digits.slice(2)}`;
    if (digits.startsWith("0")) return `+${countryCode}${digits.slice(1)}`;
    return digits;
}

/** Same number? Short numbers (without area code / extensions) only match exactly. */
export function phoneNumbersMatch(a: string | undefined | null, b: string | undefined | null, countryCode = "49"): boolean {
    const left = normalizePhoneNumber(a, countryCode);
    const right = normalizePhoneNumber(b, countryCode);
    if (!left || !right) return false;
    if (left === right) return true;
    // one side without "+…" (e.g. stored without area code): compare the end, at least 6 digits
    if (left.startsWith("+") === right.startsWith("+")) return false;
    const [full, short] = left.startsWith("+") ? [left, right] : [right, left];
    return short.length >= 6 && full.endsWith(short);
}

/** "1:05 min", "42 s" */
export function formatCallDuration(seconds: number | undefined | null): string {
    if (seconds === undefined || seconds === null || !Number.isFinite(seconds)) return "";
    const total = Math.max(0, Math.round(seconds));
    if (total < 60) return `${total} s`;
    const hours = Math.floor(total / 3600);
    const minutes = Math.floor((total % 3600) / 60);
    const rest = String(total % 60).padStart(2, "0");
    return hours ? `${hours}:${String(minutes).padStart(2, "0")}:${rest} h` : `${minutes}:${rest} min`;
}

/**
 * Who is calling: a contact (account with phone / mobile, bound to a customer) or a customer (phone of the customer
 * itself). Employees of the own company are not returned.
 */
export interface ICallerMatch {
    kind: "contact" | "customer";
    /** Contact: user id, customer: customer id */
    id: string;
    name: string;
    /** Customer of the contact (contact) or the customer itself */
    customer?: string;
    customerName?: string;
    email?: string;
    /** The number as stored at the contact / customer */
    phone: string;
}

/** Call in the timeline of a ticket (event `kind: "call"`, `channel: "phone"`, note = `text`). */
export interface ITicketCallData {
    direction: CallDirection;
    /** Normalized number of the other side */
    number: string;
    /** Seconds; missing while the call is still going on / not reported */
    duration?: number;
    /** Inbound call nobody answered */
    missed?: boolean;
    startedAt?: Date | string;
    /** Employee who took / made the call */
    user?: string;
    /** Contact (user) or customer the call was with */
    contact?: string;
    /** Id of the call in the telephony module */
    callId?: string;
    /** E.g. "3CX" */
    source?: string;
}
