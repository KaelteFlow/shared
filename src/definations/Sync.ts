import {IUser} from "./User";
import {IDatabaseEntry} from "./helper/DatabaseEntry";

/**
 * Synchronizations of the offline mode (exe, Android): every device reports what it has sent, the administration can ask
 * a device for its list, start a synchronization or repeat one.
 */

/** user = asked and agreed, automatic = continued after an interruption, background = app not visible, admin = started by the administration */
export type SyncTrigger = "user" | "automatic" | "background" | "admin";
export const SyncTriggers: SyncTrigger[] = ["user", "automatic", "background", "admin"];
export const SyncTriggerLabels: Record<SyncTrigger, string> = { user: "Benutzer", automatic: "Automatisch fortgesetzt", background: "Im Hintergrund", admin: "Verwaltung" };

/** completed = everything confirmed, incomplete = something needs a decision, interrupted = connection lost or app closed */
export type SyncRunStatus = "running" | "completed" | "incomplete" | "interrupted";
export const SyncRunStatuses: SyncRunStatus[] = ["running", "completed", "incomplete", "interrupted"];
export const SyncRunStatusLabels: Record<SyncRunStatus, string> = { running: "Läuft", completed: "Vollständig", incomplete: "Unvollständig", interrupted: "Abgebrochen" };

export type SyncRunFilter = "all" | Exclude<SyncRunStatus, "running">;
export const SyncRunFilters: SyncRunFilter[] = ["all", "completed", "incomplete", "interrupted"];

/** present = was already stored on the server when a synchronization was repeated */
export type SyncItemOutcome = "sent" | "present" | "conflict" | "failed";
export const SyncItemOutcomes: SyncItemOutcome[] = ["sent", "present", "conflict", "failed"];
export const SyncItemOutcomeLabels: Record<SyncItemOutcome, string> = { sent: "Übertragen", present: "War schon vorhanden", conflict: "Konflikt", failed: "Fehler" };

export interface ISyncItem {
    /** E.g. `Objekt „Edeka“ ändern` */
    label: string;
    /** E.g. `v1/objects` */
    collection: string;
    outcome: SyncItemOutcome;
    /** Id on the server */
    entity?: string;
    error?: string;
    at: string;
}

export interface ISyncRun {
    /** Created by the device (UUID) */
    run: string;
    device: string;
    user: string;
    trigger: SyncTrigger;
    /** Command of the administration that started it */
    command?: string;
    status: SyncRunStatus;
    startedAt: string;
    finishedAt?: string;
    /** Why it was interrupted */
    message?: string;
    items: ISyncItem[];
    /** Changes that were still on the device afterwards */
    open: number;
}

/** Change that is still on the device */
export interface ISyncPendingItem {
    label: string;
    collection: string;
    status: "pending" | "conflict" | "failed";
    error?: string;
    createdAt: string;
}

export interface ISyncDevice {
    /** Created by the device (UUID) */
    device: string;
    /** One device can be used by several accounts, each has its own list */
    user: string;
    name: string;
    platform: string;
    appVersion: string;
    pending: ISyncPendingItem[];
    /** Last report of the list */
    reportedAt: string;
}

/** list = report the list again, sync = send everything that is waiting, repeat = check a synchronization and send what is missing again */
export type SyncCommandType = "list" | "sync" | "repeat";
export const SyncCommandTypes: SyncCommandType[] = ["list", "sync", "repeat"];
export const SyncCommandTypeLabels: Record<SyncCommandType, string> = { list: "Liste anfordern", sync: "Synchronisieren", repeat: "Wiederholen" };

export type SyncCommandStatus = "waiting" | "done" | "failed";

export interface ISyncCommand {
    device: string;
    user: string;
    type: SyncCommandType;
    /** `repeat`: the synchronization to repeat */
    run?: string;
    requestedBy: string;
    status: SyncCommandStatus;
    message?: string;
    finishedAt?: string;
}

export type SyncDeviceEntry = IDatabaseEntry<ISyncDevice> & {
    /** Connected at the moment */
    online: boolean;
    /** Commands the device has not executed yet */
    waiting: IDatabaseEntry<ISyncCommand>[];
};

export interface ISyncEntities {
    users: Record<string, IDatabaseEntry<IUser>>;
    /** `<device>|<user>` */
    devices?: Record<string, IDatabaseEntry<ISyncDevice>>;
}

/** Realtime channels (see `IRealtimeChannel`) */
export const SYNC_CHANNEL = "core/sync";
/** Key = id of the device */
export const SYNC_DEVICE_CHANNEL = "core/sync-device";
