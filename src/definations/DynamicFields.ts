/**
 * Dynamic fields ("Stammdaten" and "Messwerte" of systems and their units).
 *
 * All fields live in one catalog (administration "Felder"), so the same field (e.g. "Kältemittel", "Strom L1") is
 * defined once and reused. Unit types and system types only reference catalog fields by id; groups and switches
 * reference their child fields by id as well. Values are stored per catalog field id: `{ [fieldId]: value }`.
 *
 * Kinds:
 *  - string / number / boolean / enum – input fields (`IStrictDynamicField`, `IDynamicEnumField`)
 *  - group  – heading with child fields (`IDynamicFieldGroup`)
 *  - switch – shows child fields depending on a selection (`IConditionalDynamicField`): either its own selection
 *             (like an enum field) or a selection field referenced via `source` – e.g. "Stromaufnahme" shows 1 or 3
 *             current fields depending on "Spannungssystem" of the master data.
 *
 * Children of groups are input fields; a switch branch may also contain groups (e.g. at "Übergabepunkt Außeneinheit"
 * the group "Zuleitung / Absicherung"). No switches inside switches, so the depth stays limited.
 *
 * The `source` of a switch can be a selection field of the own master data or – for units and measurements – of the
 * master data of the system (e.g. "Zuleitung Übergabepunkt" at the system decides what the units ask for).
 *
 * Layout: a group with `layout: "row"` shows its fields side by side (e.g. "Niederdruck": Druck | Verdampfungstemperatur).
 * Computed fields: a number field with `compute` is not typed in but calculated (see `computeDynamicValues`), e.g. the
 * saturation temperature from a pressure and the refrigerant of the system, or superheat as difference of two fields.
 */

/** Glide of zeotropic blends: which saturation temperature is meant (dew point = low pressure side, bubble point = high pressure side) */
export type SaturationPoint = "dew" | "bubble" | "mid";
export const SaturationPointLabels: Record<SaturationPoint, string> = {
    dew: "Taupunkt (Niederdruck: Verdampfung t₀, für Überhitzung)",
    bubble: "Siedepunkt (Hochdruck: Flüssigkeit, für Unterkühlung)",
    mid: "Mittelwert (nominell)",
};

export type PressureReference = "gauge" | "absolute";
export const PressureReferenceLabels: Record<PressureReference, string> = {
    gauge: "Überdruck (Manometer, bar)",
    absolute: "Absolutdruck (bar abs)",
};

/**
 * Refrigerant data for computed fields – provided by the application (they aren't part of this package):
 *  - saturation: pressure (bar) → saturation temperature (°C) or a German reason text
 *  - gwp: GWP (100 years) of a refrigerant name, undefined if unknown
 */
export interface IRefrigerantProvider {
    saturation(refrigerant: string, pressure: number, point: SaturationPoint, reference: PressureReference): { ok: true; temperature: number } | { ok: false; message: string };
    gwp(refrigerant: string): number | undefined;
}

let refrigerantProvider: IRefrigerantProvider | undefined;

/** Registers the refrigerant data for computed fields ("saturation", "co2e"), once at start. */
export function setRefrigerantProvider(provider: IRefrigerantProvider | undefined) {
    refrigerantProvider = provider;
}

export type DynamicFieldInputType = "string" | "number" | "boolean" | "enum";
export type DynamicFieldType = DynamicFieldInputType | "group" | "switch";
export const DynamicFieldTypes: DynamicFieldType[] = ["string", "number", "boolean", "enum", "group", "switch"];
export const DynamicFieldInputTypes: DynamicFieldInputType[] = ["string", "number", "boolean", "enum"];
export const DynamicFieldTypeLabels: Record<DynamicFieldType, string> = {
    string: "Text",
    number: "Zahl",
    boolean: "Ja / Nein",
    enum: "Auswahl",
    group: "Gruppe",
    switch: "Umschaltung",
};

/**
 * Proposals of a text field while typing; any other text can still be entered.
 * `manufacturers`: names of the manufacturer list (Hersteller, administration) – new names stay text until taken over.
 */
/**
 * Meaning of a text field in requests to manufacturers / suppliers ("Typ", "Seriennummer") – set at the field like the
 * manufacturer (`suggestions: "manufacturers"`). Only marked fields go into the table of a request.
 */
export type DynamicFieldRequestRole = "model" | "serial";
export const DynamicFieldRequestRoles: DynamicFieldRequestRole[] = ["model", "serial"];
export const DynamicFieldRequestRoleLabels: Record<DynamicFieldRequestRole, string> = { model: "Typ", serial: "Seriennummer" };

export type DynamicFieldSuggestions = "manufacturers";
export const DynamicFieldSuggestionsList: DynamicFieldSuggestions[] = ["manufacturers"];
export const DynamicFieldSuggestionLabels: Record<DynamicFieldSuggestions, string> = {
    manufacturers: "Hersteller (aus der Herstellerliste)",
};

/** Hard validation: the value is rejected. */
export interface IValidation {
    value_min?: number;
    value_max?: number;
    length_min?: number;
    length_max?: number;
    regex?: string;
    /** Boolean: has to be answered (not: has to be "Ja") */
    required?: boolean;
}

/** Soft check (numbers): the value is saved, but marked (e.g. superheat outside the usual range). */
export interface IWarning {
    value_min?: number;
    value_max?: number;
    /** Text of the warning, default "außerhalb des üblichen Bereichs" */
    message?: string;
}

export interface IDynamicFieldMetadata {
    readonly _id: string;
    name: string;
    description?: string;
}

export interface IStrictDynamicField<T extends DynamicFieldInputType = "number" | "string" | "boolean"> extends IDynamicFieldMetadata {
    type: T;
    unit?: string;
    /** Numeral format of the display, e.g. "0,0.00" (German notation 1.234,56) */
    formation?: string;
    validation: IValidation;
    warning?: IWarning;
    /** How the value is found on a nameplate / document (see Recognition.ts) */
    recognition?: IFieldRecognition;
    /**
     * Optional default. Never filled in automatically – suggested when setting up a system / unit
     * (button per field and "Standardwerte übernehmen"). Enum: id of the option.
     */
    defaultValue?: DynamicValue;
    /** Number fields: calculated instead of typed in (read-only in the form) */
    compute?: DynamicComputation;
    /** Text fields: proposals while typing (e.g. manufacturer names) */
    suggestions?: DynamicFieldSuggestions;
    /** Text fields: "Typ" / "Seriennummer" in requests to manufacturers / suppliers */
    requestRole?: DynamicFieldRequestRole;
    /**
     * Text fields that were a selection before (`to-manufacturer-field`): option id → name. Values that still carry an
     * old option id (changes made offline before the conversion, cached data) are read as the name.
     */
    legacyOptions?: Record<string, string>;
}

/**
 * Calculation of a number field. Referenced fields can be in the same form or in the lookup (e.g. the refrigerant in
 * the master data of the system while capturing measurements of a unit).
 */
export type DynamicComputation = ISaturationComputation | IDifferenceComputation | ICo2eComputation;
export type DynamicComputationKind = DynamicComputation["kind"];
export const DynamicComputationLabels: Record<DynamicComputationKind, string> = {
    saturation: "Sättigungstemperatur aus Druck (Kältemittel)",
    difference: "Differenz zweier Felder (A − B)",
    co2e: "CO₂-Äquivalent aus Füllmenge und GWP (Kältemittel)",
};

/** Pressure → saturation temperature of the refrigerant (like the temperature scale of a manifold). */
export interface ISaturationComputation {
    kind: "saturation";
    /** Number field with the pressure in bar */
    pressure: string;
    /** Field with the refrigerant: selection (option name, e.g. "R410A") or text */
    refrigerant: string;
    /** Glide of zeotropic blends: dew point (low pressure side) or bubble point (high pressure side) */
    point: SaturationPoint;
    /** Pressure is gauge (manometer) or absolute */
    reference: PressureReference;
}

/**
 * CO₂ equivalent in tonnes = filling quantity (kg) × GWP ÷ 1000 (GWP according to Regulation (EU) 2024/573),
 * e.g. for the leak check intervals (5 / 50 / 500 t CO₂e).
 */
export interface ICo2eComputation {
    kind: "co2e";
    /** Number field with the filling quantity in kg */
    amount: string;
    /** Field with the refrigerant: selection (option name) or text */
    refrigerant: string;
}

/** A − B, e.g. superheat = suction gas temperature − evaporation temperature. */
export interface IDifferenceComputation {
    kind: "difference";
    minuend: string;
    subtrahend: string;
}

/** Recognition of a field on nameplates / scanned documents. */
export interface IFieldRecognition {
    /** Labels as printed, e.g. "S/N", "Serial No.", "Ser.-Nr." (the field name is always tried, too) */
    labels?: string[];
    /** Regex on the whole text; the first capture group (or the match) is the value, e.g. "\b(R\d{2,3}[A-Z]?)\b" */
    pattern?: string;
}

export interface IDynamicEnumField extends IStrictDynamicField<"enum"> {
    /** Options; the value of the field is the `_id` of the selected option */
    enum: IDynamicFieldMetadata[];
}

export interface IDynamicFieldGroup extends IDynamicFieldMetadata {
    type: "group";
    /** Ids of child input fields */
    fields: string[];
    /** "row": the fields side by side (e.g. pressure | temperature), otherwise below each other */
    layout?: "row";
}

export interface IConditionalDynamicField extends IDynamicFieldMetadata {
    type: "switch";
    /**
     * Id of an enum field whose value decides (e.g. "Spannungssystem" of the master data).
     * Without `source` the switch is a selection itself (`enum` + `validation`, value stored under its own id).
     */
    source?: string;
    enum?: IDynamicFieldMetadata[];
    validation?: IValidation;
    /** Option id → ids of the child fields shown for this option (input fields or groups) */
    switch: Record<string, string[]>;
    /**
     * Hide the name of the switch: the child fields appear without heading / indentation like normal fields
     * (e.g. "Strom L1" alone at 230 V, "Strom L1 – L3" at 400 V). With an own selection only the heading of the
     * children is hidden – the selection itself keeps its label.
     */
    hideLabel?: boolean;
    /** Default option of an own selection (switch without `source`), suggested like the defaults of input fields */
    defaultValue?: string;
}

export type DynamicInputField = IStrictDynamicField | IDynamicEnumField;
export type DynamicField = DynamicInputField | IDynamicFieldGroup | IConditionalDynamicField;

export type DynamicValue = string | number | boolean;
export type DynamicValues = Record<string, DynamicValue>;

export const isInputField = (field?: DynamicField): field is DynamicInputField =>
    !!field && (DynamicFieldInputTypes as string[]).includes(field.type);

/** Ids of all fields a field refers to (children, source). */
export function referencedFieldIds(field: DynamicField): string[] {
    if (field.type === "group") return [...field.fields];
    if (field.type === "switch") return [...(field.source ? [field.source] : []), ...Object.values(field.switch ?? {}).flat()];
    return [];
}

/** Ids of the fields a computed field reads (not part of the form structure). */
export function computeSourceIds(field?: DynamicField): string[] {
    const compute = field && field.type === "number" ? field.compute : undefined;
    if (!compute) return [];
    if (compute.kind === "saturation") return [compute.pressure, compute.refrigerant];
    if (compute.kind === "co2e") return [compute.amount, compute.refrigerant];
    return [compute.minuend, compute.subtrahend];
}

export const isComputedField = (field?: DynamicField): boolean => !!field && field.type === "number" && !!field.compute;

// ============================================================================
// Resolving & validating (shared by backend and frontend)
// ============================================================================

export type DynamicCatalog = Record<string, DynamicField>;

/** A visible input field (flattened: groups and active switch branches resolved). */
export interface IResolvedDynamicField {
    field: DynamicInputField | IConditionalDynamicField;
    /** Heading (name of the group / switch) the field belongs to */
    section?: string;
    /** true for children of a group / switch */
    nested: boolean;
    /** Id of the group whose fields are shown side by side (`layout: "row"`) */
    row?: string;
}

/** All field ids a template can show (incl. children of groups and of every switch branch, also groups in branches). */
export function reachableFieldIds(fieldIds: string[], catalog: DynamicCatalog): Set<string> {
    const ids = new Set<string>();
    const visit = (id: string, depth: number) => {
        if (ids.has(id) || depth > 3) return;
        ids.add(id);
        const field = catalog[id];
        if (field) referencedFieldIds(field).forEach(child => visit(child, depth + 1));
    };
    fieldIds.forEach(id => visit(id, 0));
    return ids;
}

/** Fields that appear in the form of a template: listed fields, group children, branch children – not the sources. */
function formFieldIds(fieldIds: string[], catalog: DynamicCatalog): Set<string> {
    const ids = new Set<string>();
    const addGroup = (id: string) => {
        ids.add(id);
        const field = catalog[id];
        if (field?.type === "group") field.fields.forEach(child => ids.add(child));
    };
    for (const id of fieldIds) {
        addGroup(id);
        const field = catalog[id];
        if (field?.type === "switch") Object.values(field.switch ?? {}).flat().forEach(addGroup);
    }
    return ids;
}

/**
 * Visible input fields for the given template fields and values.
 * @param lookup further values for `source` of switches that are not part of `values`, e.g. the master data of the
 *               system for a unit, or the master data when capturing measurements. Own values win.
 */
export function resolveDynamicFields(fieldIds: string[], catalog: DynamicCatalog, values: DynamicValues = {}, lookup: DynamicValues = values): IResolvedDynamicField[] {
    const result: IResolvedDynamicField[] = [];
    const seen = new Set<string>();
    // Fields of this form (without the sources of switches): a source among them has to be chosen here
    const own = formFieldIds(fieldIds, catalog);
    const sourceValue = (source: string): DynamicValue | undefined => {
        const value = values[source] ?? lookup[source];
        if (value !== undefined && value !== null && value !== "") return value;
        // Not part of this form and no value in the referenced master data (e.g. the field doesn't exist there):
        // the default of the selection field decides
        return own.has(source) ? undefined : dynamicDefault(catalog[source]);
    };
    const push = (id: string, section?: string, row?: string) => {
        const field = catalog[id];
        if (!field || seen.has(id)) return;
        if (isInputField(field)) {
            seen.add(id);
            result.push({ field, section, nested: !!section, ...(row ? { row } : {}) });
        }
    };
    const rowOf = (group: IDynamicFieldGroup) => (group.layout === "row" ? group._id : undefined);

    for (const id of fieldIds) {
        const field = catalog[id];
        if (!field) continue;
        if (field.type === "group") {
            for (const child of field.fields) push(child, field.name, rowOf(field));
        } else if (field.type === "switch") {
            if (!field.source && !seen.has(id)) {
                seen.add(id);
                result.push({ field, nested: false });
            }
            const selected = field.source ? sourceValue(field.source) : values[id];
            for (const childId of (selected !== undefined ? field.switch?.[String(selected)] : undefined) ?? []) {
                const child = catalog[childId];
                // A group inside a branch: its fields under the group heading
                if (child?.type === "group") child.fields.forEach(grandChild => push(grandChild, child.name, rowOf(child)));
                else push(childId, field.hideLabel ? undefined : field.name);
            }
        } else {
            push(id);
        }
    }
    return result;
}

/** Default of a field (input fields and own selections), undefined for groups / switches with source / computed fields. */
export const dynamicDefault = (field?: DynamicField): DynamicValue | undefined =>
    field && field.type !== "group" && !isComputedField(field) ? (field as { defaultValue?: DynamicValue }).defaultValue : undefined;

const isEmptyValue = (value: unknown) => value === undefined || value === null || (typeof value === "string" && value.trim() === "");

/** Visible fields that are empty but have a default (= what "Standardwerte übernehmen" would fill). */
export function pendingDynamicDefaults(fieldIds: string[], catalog: DynamicCatalog, values: Record<string, unknown> = {}, lookup?: DynamicValues): string[] {
    return resolveDynamicFields(fieldIds, catalog, values as DynamicValues, lookup ?? {})
        .filter(({ field }) => field.defaultValue !== undefined && isEmptyValue(values[field._id]))
        .map(({ field }) => field._id);
}

/**
 * Fills all empty visible fields with their defaults. Repeats, because a default of a selection can reveal further
 * fields with defaults (e.g. "Spannungssystem: 400 V" → "Absicherung: 16 A"). Values that are set are never changed.
 */
export function applyDynamicDefaults(fieldIds: string[], catalog: DynamicCatalog, values: Record<string, unknown> = {}, lookup?: DynamicValues): { values: Record<string, unknown>; applied: string[] } {
    const result = { ...values };
    const applied: string[] = [];
    for (let round = 0; round < 5; round++) {
        const pending = pendingDynamicDefaults(fieldIds, catalog, result, lookup);
        if (!pending.length) break;
        for (const id of pending) {
            result[id] = dynamicDefault(catalog[id]) as DynamicValue;
            applied.push(id);
        }
    }
    return { values: result, applied };
}

export interface IDynamicValidationResult {
    /** Only values of visible fields, converted to the right type */
    values: DynamicValues;
    errors: Record<string, string>;
    warnings: Record<string, string>;
}

const isEmpty = (value: unknown) => value === undefined || value === null || (typeof value === "string" && value.trim() === "");

/** Number of a raw value ("8,5" from an input, 8.5) – undefined if empty or not a number */
const toNumber = (value: unknown): number | undefined => {
    if (isEmpty(value) || typeof value === "boolean") return undefined;
    const number = typeof value === "number" ? value : Number(String(value).replace(",", "."));
    return Number.isFinite(number) ? number : undefined;
};

export interface IDynamicComputeResult {
    /** Input values with the computed values set (or removed, if they can't be computed) */
    values: Record<string, unknown>;
    /** Computed values by field id */
    computed: Record<string, number>;
    /** Why a visible computed field has no value (e.g. "Druck fehlt", "Kältemittel „R999“ ist nicht hinterlegt") */
    issues: Record<string, string>;
}

/**
 * Calculates the visible computed fields of a template from the other values (own values first, then the lookup).
 * Repeated a few times, so computed fields can build on each other (superheat = suction temperature − t₀ computed
 * from the low pressure).
 */
export function computeDynamicValues(fieldIds: string[], catalog: DynamicCatalog, input: Record<string, unknown> = {}, lookup?: DynamicValues): IDynamicComputeResult {
    const values: Record<string, unknown> = { ...input };
    const computed: Record<string, number> = {};
    let issues: Record<string, string> = {};
    const read = (id: string): unknown => (isEmpty(values[id]) ? lookup?.[id] : values[id]);
    const name = (id: string) => catalog[id]?.name ?? "Feld";
    /** Refrigerant as text: name of the selected option or the typed text */
    const refrigerantName = (id: string): string | undefined => {
        const field = catalog[id];
        const raw = read(id);
        if (isEmpty(raw)) return undefined;
        return field?.type === "enum" || field?.type === "switch" ? (field.enum ?? []).find(option => option._id === String(raw))?.name : String(raw);
    };

    for (let round = 0; round < 4; round++) {
        issues = {};
        let changed = false;
        const visible = resolveDynamicFields(fieldIds, catalog, values as DynamicValues, lookup ?? (values as DynamicValues));
        for (const { field } of visible) {
            if (field.type !== "number" || !field.compute) continue;
            const compute = field.compute;
            let result: number | undefined;
            if (compute.kind === "saturation") {
                const pressure = toNumber(read(compute.pressure));
                const refrigerant = refrigerantName(compute.refrigerant);
                if (pressure === undefined) issues[field._id] = `${name(compute.pressure)} fehlt`;
                else if (!refrigerant) issues[field._id] = `${name(compute.refrigerant)} fehlt`;
                else if (!refrigerantProvider) issues[field._id] = "Kältemittel-Daten sind nicht verfügbar";
                else {
                    const saturation = refrigerantProvider.saturation(refrigerant, pressure, compute.point, compute.reference);
                    if (saturation.ok) result = Math.round(saturation.temperature * 100) / 100;
                    else issues[field._id] = saturation.message;
                }
            } else if (compute.kind === "co2e") {
                const amount = toNumber(read(compute.amount));
                const refrigerant = refrigerantName(compute.refrigerant);
                const gwp = refrigerant ? refrigerantProvider?.gwp(refrigerant) : undefined;
                if (amount === undefined) issues[field._id] = `${name(compute.amount)} fehlt`;
                else if (!refrigerant) issues[field._id] = `${name(compute.refrigerant)} fehlt`;
                else if (!refrigerantProvider) issues[field._id] = "Kältemittel-Daten sind nicht verfügbar";
                else if (gwp === undefined) issues[field._id] = `Für „${refrigerant}“ ist kein GWP hinterlegt`;
                else result = Math.round(amount * gwp) / 1000;
            } else if (compute.kind === "difference") {
                const a = toNumber(read(compute.minuend));
                const b = toNumber(read(compute.subtrahend));
                if (a === undefined) issues[field._id] = `${name(compute.minuend)} fehlt`;
                else if (b === undefined) issues[field._id] = `${name(compute.subtrahend)} fehlt`;
                else result = Math.round((a - b) * 100) / 100;
            }
            const previous = values[field._id];
            if (result === undefined) {
                delete computed[field._id];
                if (previous !== undefined) { delete values[field._id]; changed = true; }
            } else {
                computed[field._id] = result;
                if (previous !== result) { values[field._id] = result; changed = true; }
            }
        }
        if (!changed) break;
    }
    return { values, computed, issues };
}

/** Validates values against the template fields (hard: errors, soft: warnings). Values of hidden fields are dropped. */
export function validateDynamicValues(
    fieldIds: string[],
    catalog: DynamicCatalog,
    input: Record<string, unknown> = {},
    lookup?: DynamicValues,
    /** Drafts (e.g. protocols): empty required fields are allowed, everything else is checked */
    options: { ignoreRequired?: boolean } = {},
): IDynamicValidationResult {
    const values: DynamicValues = {};
    const errors: Record<string, string> = {};
    const warnings: Record<string, string> = {};

    // Computed fields are always calculated here (never taken from the client)
    input = computeDynamicValues(fieldIds, catalog, input, lookup).values;

    // Resolve with the raw input, so the selected switch branches count
    const visible = resolveDynamicFields(fieldIds, catalog, input as DynamicValues, lookup ?? {});

    for (const { field } of visible) {
        const raw = input[field._id];
        const validation: IValidation = field.validation ?? {};
        if (isEmpty(raw)) {
            // A computed field without value: its inputs are missing – those carry the required flag
            if (validation.required && !options.ignoreRequired && !isComputedField(field)) errors[field._id] = "Pflichtfeld";
            continue;
        }

        if (field.type === "number") {
            const value = typeof raw === "number" ? raw : Number(String(raw).replace(",", "."));
            if (!Number.isFinite(value)) { errors[field._id] = "Keine gültige Zahl"; continue; }
            if (validation.value_min !== undefined && value < validation.value_min) { errors[field._id] = `Mindestens ${validation.value_min}`; continue; }
            if (validation.value_max !== undefined && value > validation.value_max) { errors[field._id] = `Höchstens ${validation.value_max}`; continue; }
            const warning = field.warning;
            if (warning && ((warning.value_min !== undefined && value < warning.value_min) || (warning.value_max !== undefined && value > warning.value_max)))
                warnings[field._id] = warning.message?.trim() || "Außerhalb des üblichen Bereichs";
            values[field._id] = value;
        } else if (field.type === "boolean") {
            if (typeof raw !== "boolean") { errors[field._id] = "Ja oder Nein angeben"; continue; }
            values[field._id] = raw;
        } else if (field.type === "enum" || field.type === "switch") {
            const options = field.enum ?? [];
            if (!options.some(option => option._id === String(raw))) { errors[field._id] = "Ungültige Auswahl"; continue; }
            values[field._id] = String(raw);
        } else {
            const value = (field.type === "string" ? field.legacyOptions?.[String(raw)] : undefined) ?? String(raw).trim();
            if (validation.length_min !== undefined && value.length < validation.length_min) { errors[field._id] = `Mindestens ${validation.length_min} Zeichen`; continue; }
            if (validation.length_max !== undefined && value.length > validation.length_max) { errors[field._id] = `Höchstens ${validation.length_max} Zeichen`; continue; }
            if (validation.regex) {
                let regex: RegExp | undefined;
                try { regex = new RegExp(validation.regex); } catch { regex = undefined; }
                if (regex && !regex.test(value)) { errors[field._id] = "Ungültiges Format"; continue; }
            }
            values[field._id] = value;
        }
    }
    return { values, errors, warnings };
}

// ============================================================================
// Templates (administration)
// ============================================================================

/** Bauteiltyp, e.g. "Außeneinheit", "Inneneinheit", "Verdichter". */
export interface IUnitType {
    name: string;
    description?: string;
    /** Font Awesome icon, e.g. "fa-fan" */
    icon?: string;
    /** Master data fields (catalog ids, in this order) */
    fields: string[];
    /** Measurement fields captured in protocols (catalog ids); switches may refer to master data fields */
    measurements: string[];
    /**
     * Unit types a unit of this type can contain as sub units (one level), e.g. Außeneinheit → Verdichter, Lüftermotor.
     * Sub units are full units (own master data, nameplate, later measurements / documents / replacement).
     */
    subUnitTypes?: string[];
    /** Intended number per sub unit type – created automatically together with the unit (like `ISystemType.unitCounts`) */
    subUnitCounts?: Record<string, number>;
}

/** Anlagenart, e.g. "Split-Klimaanlage", "Verbundkälteanlage". */
export interface ISystemType {
    name: string;
    description?: string;
    /** Master data fields of the system (catalog ids, in this order) */
    fields: string[];
    /** Unit types a system of this type can have (several units per type possible, e.g. Außeneinheit A and B) */
    unitTypes: string[];
    /**
     * Intended number per unit type (`{ [unitTypeId]: count }`), e.g. "Klimaanlage Duo": 1 × Außeneinheit, 2 × Inneneinheit.
     * When the type is assigned to a system, the missing units are created automatically. 0 / missing = allowed, not created.
     */
    unitCounts?: Record<string, number>;
    /** Qualifications (ids of the qualification list) a technician needs for systems of this type (tickets) */
    requiredQualifications?: string[];
}

/**
 * Names of automatically created units: "Inneneinheit" for one, "Inneneinheit A", "Inneneinheit B", … for several.
 * Sub units are numbered ("Verdichter 1", "Verdichter 2", …), also a single one, so a later second one fits in.
 */
export function defaultUnitNames(typeName: string, count: number, taken: string[] = [], style: "letter" | "number" = "letter"): string[] {
    if (count <= 0) return [];
    const used = new Set(taken);
    if (style === "letter" && count === 1 && !used.has(typeName) && !taken.some(name => name.startsWith(`${typeName} `))) return [typeName];
    const names: string[] = [];
    for (let i = 0; names.length < count && i < 702; i++) {
        // A … Z, AA … ZZ  or  1, 2, 3, …
        const suffix = style === "number" ? String(i + 1)
            : i < 26 ? String.fromCharCode(65 + i) : String.fromCharCode(64 + Math.floor(i / 26)) + String.fromCharCode(65 + (i % 26));
        const name = `${typeName} ${suffix}`;
        if (!used.has(name)) names.push(name);
    }
    return names;
}
