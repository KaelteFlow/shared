// =============================================================================
// Notification center: notifications of the own account (bubble in the header), settings per category.
// Modules send them over the backend-sdk (`getNotifier()`); the core stores them and sends a push if wanted.
// =============================================================================

import {IDefaultResponse} from "../responses/helper/DefaultResponse";

/** Realtime channel: the notifications of the account have changed (only a hint, without content). Key = id of the account */
export const NOTIFICATION_CHANNEL = "core/notifications";

/** Kind of notification a user can switch on / off (registered by the core and by modules). */
export interface INotificationCategory {
    /** unique, e.g. `toolpool.packlist-morning` (modules: prefixed with their id) */
    id: string;
    /** heading in the settings, e.g. "Werkzeugverwaltung" */
    group: string;
    label: string;
    description?: string;
    /** default when the user hasn't changed it (default `true`) */
    defaultEnabled?: boolean;
    /** push to the phone by default (default `true`) */
    defaultPush?: boolean;
    /** No switch for e-mails, e.g. because the category sends its own ones */
    noEmail?: boolean;
    /** also as e-mail by default (default `false`) */
    defaultEmail?: boolean;
    /** only shown to users with one of these permissions (the server sends anyway only where it applies) */
    requiredScopes?: string[];
}

/** Route data of a notification (same as push `data`): `type` + `id` → page in the app. */
export interface INotificationData {
    type: string;
    id?: string;
    [key: string]: string | undefined;
}

/** Notification of the own account. */
export interface IAccountNotification {
    _id: string;
    category: string;
    title: string;
    body?: string;
    data?: INotificationData;
    createdAt: Date | string;
    readAt?: Date | string | null;
}

/** GET /v1/account/notifications: newest first, `unread` = number of unread notifications. */
export interface AccountNotificationsResponse extends IDefaultResponse<IAccountNotification[]> {
    unread: number;
}

/** Setting of a category for the own account. */
export interface INotificationSetting extends INotificationCategory {
    enabled: boolean;
    push: boolean;
    /** also as e-mail, always `false` if the category offers none */
    email: boolean;
}

/** GET /v1/account/notification-settings */
export interface NotificationSettingsResponse extends IDefaultResponse<INotificationSetting[]> {
    /** push usable on this server (license) */
    pushAvailable: boolean;
    /** e-mails usable: a mail server is set up and the account has an address (missing on older servers) */
    emailAvailable?: boolean;
}

/** PUT /v1/account/notification-settings */
export interface UpdateNotificationSettingsBody {
    /** without `email` (older apps) the saved value stays */
    settings: { category: string; enabled: boolean; push: boolean; email?: boolean }[];
}

/** PUT /v1/account/notifications/read – without `ids`: all */
export interface MarkNotificationsReadBody {
    ids?: string[];
}
