/**
 * Name of a permission: a core scope (`Scope`) or one a module registers itself (see `registerScopeDefinitions`).
 * `string & {}` keeps the autocompletion of the core scopes.
 */
export type ScopeName = Scope | (string & {});
export type Scopes = ScopeName | IFineGradedScope;
export type RequiredScopes = Scopes | Array<Scopes>;

export enum Scope {
    ADMINISTRATOR = "ADMINISTRATOR", // Super Administrator
    POST_ACCOUNTS = "POST_ACCOUNTS", GET_ACCOUNTS = "GET_ACCOUNTS", PUT_ACCOUNTS = "PUT_ACCOUNTS", DELETE_ACCOUNTS = "DELETE_ACCOUNTS",
    /** Grant platform access: create login accounts / send invitations (without it only contacts can be maintained) */
    INVITE_ACCOUNTS = "INVITE_ACCOUNTS",
    /** Edit the own profile (name, phone, ...) - only the own account, nothing else */
    PUT_OWN_ACCOUNT = "PUT_OWN_ACCOUNT",
    /** Maintain the qualification list (e.g. "Fortbildung Hebebühnen") – own company only. Assigning needs PUT_ACCOUNTS */
    MANAGE_QUALIFICATIONS = "MANAGE_QUALIFICATIONS",
    /** Certificates of qualifications (may contain sensitive data) – own company only; the employee always sees his own */
    GET_QUALIFICATION_FILES = "GET_QUALIFICATION_FILES",
    POST_CUSTOMERS = "POST_CUSTOMERS", GET_CUSTOMERS = "GET_CUSTOMERS", PUT_CUSTOMERS = "PUT_CUSTOMERS", DELETE_CUSTOMERS = "DELETE_CUSTOMERS",
    /** Change the quotas (accounts, contacts, objects, ...) of a customer */
    MANAGE_CUSTOMER_LIMITS = "MANAGE_CUSTOMER_LIMITS",
    POST_OBJECTS = "POST_OBJECTS", GET_OBJECTS = "GET_OBJECTS", PUT_OBJECTS = "PUT_OBJECTS", DELETE_OBJECTS = "DELETE_OBJECTS",
    /** Only the opening hours of an object (e.g. for the customer itself, without being allowed to change the object) */
    PUT_OBJECT_OPENING_HOURS = "PUT_OBJECT_OPENING_HOURS",
    POST_SYSTEMS = "POST_SYSTEMS", GET_SYSTEMS = "GET_SYSTEMS", PUT_SYSTEMS = "PUT_SYSTEMS", DELETE_SYSTEMS = "DELETE_SYSTEMS",
    POST_UNITS = "POST_UNITS", PUT_UNITS = "PUT_UNITS", DELETE_UNITS = "DELETE_UNITS",
    /** Technical data of systems (master data, later measurements) – own company only, customers can only read */
    PUT_SYSTEM_DATA = "PUT_SYSTEM_DATA",
    /** Administration of the field catalog, unit types and system types */
    MANAGE_SYSTEM_TYPES = "MANAGE_SYSTEM_TYPES",
    /** Capture / complete / correct protocols – own company only (customers read completed protocols) */
    POST_PROTOCOLS = "POST_PROTOCOLS",
    /** Manufacturers and suppliers (master data, own company only): view / create + edit / delete + merge */
    GET_PARTNERS = "GET_PARTNERS",
    MANAGE_PARTNERS = "MANAGE_PARTNERS",
    DELETE_PARTNERS = "DELETE_PARTNERS",

    // Tickets (Vorgänge) – for now only the own company (without context)
    GET_TICKETS = "GET_TICKETS", POST_TICKETS = "POST_TICKETS", PUT_TICKETS = "PUT_TICKETS", DELETE_TICKETS = "DELETE_TICKETS",
    /**
     * Office: finish (Erledigt / Storniert) and reopen tickets, take back a "fertig gemeldet". Only these accounts get
     * the automatic notifications of the tickets (push, bell, morning overview) – technicians are informed by the office.
     */
    CLOSE_TICKETS = "CLOSE_TICKETS",

    // Groups (roles) & permissions
    POST_ROLES = "POST_ROLES", GET_ROLES = "GET_ROLES", PUT_ROLES = "PUT_ROLES", DELETE_ROLES = "DELETE_ROLES",
    GET_PERMISSIONS = "GET_PERMISSIONS", PUT_PERMISSIONS = "PUT_PERMISSIONS",
    MANAGE_SSO = "MANAGE_SSO",

    /** See the synchronizations of all devices, start and repeat them – own company only */
    MANAGE_SYNCHRONIZATIONS = "MANAGE_SYNCHRONIZATIONS",
    /** Read the audit log (who changed what) – own company only */
    GET_AUDIT_LOG = "GET_AUDIT_LOG",
    /** All central settings of the server – own company only. The following ones only allow a part of them. */
    MANAGE_SETTINGS = "MANAGE_SETTINGS",
    MANAGE_COMPANY_SETTINGS = "MANAGE_COMPANY_SETTINGS",
    MANAGE_MAIL_SETTINGS = "MANAGE_MAIL_SETTINGS",
    MANAGE_SECURITY_SETTINGS = "MANAGE_SECURITY_SETTINGS",
    MANAGE_TICKET_SETTINGS = "MANAGE_TICKET_SETTINGS",
    MANAGE_SYSTEM_SETTINGS = "MANAGE_SYSTEM_SETTINGS",

    // Permissions of modules (e.g. the Tool Pool) are not part of the core – modules register them, see `registerScopeDefinitions`

    GET_USER_CALENDARS = "GET_USER_CALENDARS",

    GET_FILES = "GET_FILES", POST_FILES = "POST_FILES", PUT_FILES = "PUT_FILES", DELETE_FILES = "DELETE_FILES"
}

export const Scopes: Scope[] = [Scope.ADMINISTRATOR];
/** Core scopes only – the scopes of modules are in the registry (`getScopeDefinitions`, `isKnownScope`) */
export const AllScopes: Scope[] = Object.values(Scope) as Scope[];

export type ScopeFlags = "user" | "customer" | "object" | "system";
export const ScopeFlagList: ScopeFlags[] = ["user", "customer", "object", "system"];

/**
 * Context ("Bezug") of a permission. Every key that is set restricts the permission:
 * a scope with `{ customer: A }` is valid for customer A **and everything below it**
 * (objects, systems and accounts of customer A). An empty context means "global".
 */
export interface IFineGradedScopeContext {
    user?: string;
    customer?: string;
    object?: string;
    system?: string;
}

export type FineGradedSdasdasdcopeContext = Record<ScopeFlags, string>;
export interface IFineGradedScope {
    scope: ScopeName;
    context: IFineGradedScopeContext;
}

// ============================================================================
// Scope catalog (labels for the administration UI)
// ============================================================================
export interface IScopeDefinition {
    scope: ScopeName;
    label: string;
    group: string;
    /** Context types for which this scope makes sense (UI hint only). */
    contexts: ScopeFlags[];
    /** Opens the page "Server-Einstellungen" (at least a part of it) */
    settings?: boolean;
    /** Id of the module that registered the scope (missing = core) */
    module?: string;
}

const anyCtx: ScopeFlags[] = ["customer", "object", "system"];
const accountCtx: ScopeFlags[] = ["customer", "user"];

/** Scopes of the core. Modules add theirs with `registerScopeDefinitions`. */
export const CoreScopeDefinitions: IScopeDefinition[] = [
    { scope: Scope.ADMINISTRATOR, label: "Super-Administrator (alle Rechte)", group: "System", contexts: [] },
    { scope: Scope.GET_AUDIT_LOG, label: "Audit-Protokoll anzeigen (nur eigene Firma)", group: "System", contexts: [] },
    { scope: Scope.MANAGE_SYNCHRONIZATIONS, label: "Synchronisierungen aller Geräte anzeigen, anstoßen & wiederholen (nur eigene Firma)", group: "System", contexts: [] },

    // Every one opens the page "Server-Einstellungen", it only shows the areas that are allowed
    { scope: Scope.MANAGE_SETTINGS, label: "Alle Server-Einstellungen (nur eigene Firma)", group: "Server-Einstellungen", contexts: [], settings: true },
    { scope: Scope.MANAGE_COMPANY_SETTINGS, label: "Firma & Erscheinungsbild (nur eigene Firma)", group: "Server-Einstellungen", contexts: [], settings: true },
    { scope: Scope.MANAGE_MAIL_SETTINGS, label: "E-Mail: Mailserver & Absender (nur eigene Firma)", group: "Server-Einstellungen", contexts: [], settings: true },
    { scope: Scope.MANAGE_TICKET_SETTINGS, label: "Vorgänge & Postfächer (nur eigene Firma)", group: "Server-Einstellungen", contexts: [], settings: true },
    { scope: Scope.MANAGE_SECURITY_SETTINGS, label: "Sicherheit: Captcha & Anfragelimits (nur eigene Firma)", group: "Server-Einstellungen", contexts: [], settings: true },
    { scope: Scope.MANAGE_SYSTEM_SETTINGS, label: "System & Zeitpläne, inkl. Aufbewahrung des Audit-Protokolls (nur eigene Firma)", group: "Server-Einstellungen", contexts: [], settings: true },

    { scope: Scope.GET_ACCOUNTS, label: "Accounts & Kontakte anzeigen", group: "Accounts", contexts: accountCtx },
    { scope: Scope.GET_USER_CALENDARS, label: "Kalender anderer Mitarbeiter anzeigen", group: "Accounts", contexts: accountCtx },
    { scope: Scope.POST_ACCOUNTS, label: "Kontakte / Accounts anlegen", group: "Accounts", contexts: ["customer"] },
    { scope: Scope.INVITE_ACCOUNTS, label: "Plattformzugang gewähren / einladen", group: "Accounts", contexts: accountCtx },
    { scope: Scope.PUT_ACCOUNTS, label: "Accounts bearbeiten", group: "Accounts", contexts: accountCtx },
    { scope: Scope.PUT_OWN_ACCOUNT, label: "Eigenen Account (Profil) bearbeiten", group: "Accounts", contexts: ["customer"] },
    { scope: Scope.DELETE_ACCOUNTS, label: "Accounts deaktivieren & reaktivieren", group: "Accounts", contexts: accountCtx },
    { scope: Scope.MANAGE_QUALIFICATIONS, label: "Qualifikationen (Auswahlliste) verwalten (nur eigene Firma)", group: "Accounts", contexts: [] },
    { scope: Scope.GET_QUALIFICATION_FILES, label: "Qualifikationsnachweise einsehen & prüfen (vertraulich, nur eigene Firma)", group: "Accounts", contexts: [] },

    { scope: Scope.GET_ROLES, label: "Gruppen anzeigen", group: "Rechteverwaltung", contexts: anyCtx },
    { scope: Scope.POST_ROLES, label: "Gruppen anlegen", group: "Rechteverwaltung", contexts: anyCtx },
    { scope: Scope.PUT_ROLES, label: "Gruppen bearbeiten", group: "Rechteverwaltung", contexts: anyCtx },
    { scope: Scope.DELETE_ROLES, label: "Gruppen löschen", group: "Rechteverwaltung", contexts: anyCtx },
    { scope: Scope.GET_PERMISSIONS, label: "Rechte anzeigen", group: "Rechteverwaltung", contexts: accountCtx },
    { scope: Scope.PUT_PERMISSIONS, label: "Rechte & Gruppenmitgliedschaften vergeben", group: "Rechteverwaltung", contexts: accountCtx },
    { scope: Scope.MANAGE_SSO, label: "SSO & Gruppen-Übersetzung verwalten", group: "Rechteverwaltung", contexts: ["customer"] },

    { scope: Scope.GET_CUSTOMERS, label: "Kunden anzeigen", group: "Kunden", contexts: ["customer"] },
    { scope: Scope.POST_CUSTOMERS, label: "Kunden anlegen", group: "Kunden", contexts: [] },
    { scope: Scope.PUT_CUSTOMERS, label: "Kunden bearbeiten", group: "Kunden", contexts: ["customer"] },
    { scope: Scope.DELETE_CUSTOMERS, label: "Kunden löschen", group: "Kunden", contexts: ["customer"] },
    { scope: Scope.MANAGE_CUSTOMER_LIMITS, label: "Kontingente (Limits) festlegen", group: "Kunden", contexts: ["customer"] },

    { scope: Scope.GET_OBJECTS, label: "Objekte anzeigen", group: "Objekte", contexts: ["customer", "object"] },
    { scope: Scope.POST_OBJECTS, label: "Objekte anlegen", group: "Objekte", contexts: ["customer"] },
    { scope: Scope.PUT_OBJECTS, label: "Objekte bearbeiten", group: "Objekte", contexts: ["customer", "object"] },
    { scope: Scope.PUT_OBJECT_OPENING_HOURS, label: "Öffnungszeiten von Objekten bearbeiten", group: "Objekte", contexts: ["customer", "object"] },
    { scope: Scope.DELETE_OBJECTS, label: "Objekte löschen", group: "Objekte", contexts: ["customer", "object"] },

    { scope: Scope.GET_SYSTEMS, label: "Anlagen anzeigen", group: "Anlagen", contexts: anyCtx },
    { scope: Scope.POST_SYSTEMS, label: "Anlagen anlegen", group: "Anlagen", contexts: ["customer", "object"] },
    { scope: Scope.PUT_SYSTEMS, label: "Anlagen bearbeiten", group: "Anlagen", contexts: anyCtx },
    { scope: Scope.DELETE_SYSTEMS, label: "Anlagen löschen", group: "Anlagen", contexts: anyCtx },
    // Technical data: only valid without context (own company) – customers can read, but not change them
    { scope: Scope.PUT_SYSTEM_DATA, label: "Stammdaten von Anlagen pflegen (nur eigene Firma)", group: "Anlagen", contexts: [] },
    { scope: Scope.POST_UNITS, label: "Bauteile anlegen (nur eigene Firma)", group: "Anlagen", contexts: [] },
    { scope: Scope.PUT_UNITS, label: "Bauteile bearbeiten (nur eigene Firma)", group: "Anlagen", contexts: [] },
    { scope: Scope.DELETE_UNITS, label: "Bauteile löschen (nur eigene Firma)", group: "Anlagen", contexts: [] },
    { scope: Scope.MANAGE_SYSTEM_TYPES, label: "Anlagenarten, Bauteiltypen & Felder verwalten", group: "Anlagen", contexts: [] },
    { scope: Scope.POST_PROTOCOLS, label: "Protokolle erfassen & abschließen (nur eigene Firma)", group: "Anlagen", contexts: [] },
    { scope: Scope.GET_PARTNERS, label: "Hersteller & Lieferanten anzeigen (nur eigene Firma)", group: "Hersteller & Lieferanten", contexts: [] },
    { scope: Scope.MANAGE_PARTNERS, label: "Hersteller & Lieferanten anlegen & bearbeiten (nur eigene Firma)", group: "Hersteller & Lieferanten", contexts: [] },
    { scope: Scope.DELETE_PARTNERS, label: "Hersteller & Lieferanten löschen & zusammenführen (nur eigene Firma)", group: "Hersteller & Lieferanten", contexts: [] },

    { scope: Scope.GET_TICKETS, label: "Vorgänge anzeigen (nur eigene Firma)", group: "Vorgänge", contexts: [] },
    { scope: Scope.POST_TICKETS, label: "Vorgänge anlegen (nur eigene Firma)", group: "Vorgänge", contexts: [] },
    { scope: Scope.PUT_TICKETS, label: "Vorgänge bearbeiten & Status ändern (nur eigene Firma)", group: "Vorgänge", contexts: [] },
    { scope: Scope.DELETE_TICKETS, label: "Vorgänge löschen (nur eigene Firma)", group: "Vorgänge", contexts: [] },
    { scope: Scope.CLOSE_TICKETS, label: "Vorgänge abschließen & abrechnen – Büro (nur eigene Firma; nur diese Accounts bekommen automatische Benachrichtigungen zu Vorgängen)", group: "Vorgänge", contexts: [] },

    { scope: Scope.GET_FILES, label: "Dateien anzeigen", group: "Dateien", contexts: anyCtx },
    { scope: Scope.POST_FILES, label: "Dateien hochladen", group: "Dateien", contexts: anyCtx },
    { scope: Scope.PUT_FILES, label: "Dateien bearbeiten", group: "Dateien", contexts: anyCtx },
    { scope: Scope.DELETE_FILES, label: "Dateien löschen", group: "Dateien", contexts: anyCtx },

];

// ============================================================================
// Registry: permissions of modules
// ============================================================================
const moduleScopeDefinitions = new Map<string, IScopeDefinition[]>();
const SCOPE_NAME = /^[A-Z][A-Z0-9_]*$/;

/**
 * Registers the permissions of a module (backend: ModuleManager when loading the module, frontend: catalog of the
 * server). Replaces earlier definitions of the same module. Names already used by the core or another module and
 * invalid names (only `A-Z`, `0-9`, `_`) are skipped.
 *
 * @returns the skipped scopes (empty if all were registered)
 */
export function registerScopeDefinitions(module: string, definitions: IScopeDefinition[]): string[] {
    moduleScopeDefinitions.delete(module);
    const taken = new Set(getScopeDefinitions().map(definition => definition.scope));
    const accepted: IScopeDefinition[] = [], skipped: string[] = [];
    for (const definition of definitions) {
        if (!SCOPE_NAME.test(definition.scope) || taken.has(definition.scope)) {
            skipped.push(definition.scope);
            continue;
        }
        taken.add(definition.scope);
        accepted.push({ ...definition, contexts: [...(definition.contexts ?? [])], module });
    }
    if (accepted.length) moduleScopeDefinitions.set(module, accepted);
    return skipped;
}

/** Removes the permissions of a module (module unloaded). Scopes already granted stay in the groups, they are just unknown. */
export function unregisterScopeDefinitions(module?: string): void {
    if (module === undefined) moduleScopeDefinitions.clear();
    else moduleScopeDefinitions.delete(module);
}

/** All known permissions: core first, then the registered modules. */
export function getScopeDefinitions(): IScopeDefinition[] {
    return [...CoreScopeDefinitions, ...[...moduleScopeDefinitions.values()].flat()];
}

/** The scope is part of the core or of a loaded module (only those can be granted). */
export function isKnownScope(scope: string): boolean {
    return getScopeDefinitions().some(definition => definition.scope === scope);
}

export function getScopeDefinition(scope: ScopeName): IScopeDefinition {
    return getScopeDefinitions().find(def => def.scope === scope)
        ?? { scope, label: scope, group: "Sonstige", contexts: anyCtx };
}

/** Removes empty keys and normalises all ids to strings. */
export function normalizeScopeContext(context?: IFineGradedScopeContext | null): IFineGradedScopeContext {
    const result: IFineGradedScopeContext = {};
    if (!context) return result;
    for (const flag of ScopeFlagList) {
        const value = context[flag];
        if (value !== undefined && value !== null && String(value).trim() !== "")
            result[flag] = String(value);
    }
    return result;
}

/**
 * Checks whether a granted scope covers the target scope + context.
 *
 * A granted scope covers a target if every key of the granted context is present with the same value
 * in the (hierarchically expanded) target context. A granted scope without context covers everything.
 *
 * @param granted granted scope (from the session / database)
 * @param scope required scope
 * @param target context of the target (should already contain the parents, e.g. object → customer)
 * @param lenient if true, an empty target context is covered by every granted scope of the same type
 *                (used for list endpoints, which have to filter their results themselves).
 */
export function scopeCovers(granted: IFineGradedScope, scope: ScopeName, target: IFineGradedScopeContext, lenient: boolean = false): boolean {
    if (granted.scope !== scope) return false;

    const grantedContext = normalizeScopeContext(granted.context);
    const keys = Object.keys(grantedContext) as ScopeFlags[];
    if (keys.length === 0) return true;

    const normalizedTarget = normalizeScopeContext(target);
    if (lenient && Object.keys(normalizedTarget).length === 0) return true;

    return keys.every(key => normalizedTarget[key] === grantedContext[key]);
}
