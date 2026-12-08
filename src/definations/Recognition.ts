import {
    DynamicCatalog,
    DynamicField,
    DynamicInputField,
    DynamicValue,
    IConditionalDynamicField,
    isInputField,
    validateDynamicValues,
} from "./DynamicFields";

/**
 * Recognition of master data from a nameplate / document (text recognition result → dynamic field values).
 * Pure function, runs in the app on the device (no upload of the text).
 *
 * Per field (in this order):
 *  1. `recognition.pattern` – regex on the whole text, first capture group (or the match) is the value
 *  2. Label – `recognition.labels` or the field name, value = rest of the line (or the next line → uncertain)
 *  3. Selection fields: an option name somewhere in the text (e.g. "R32") → uncertain
 *  4. Number fields with a unit: exactly one "<number> <unit>" in the text (e.g. "2,5 kW") → uncertain
 * Values that break the validation of the field are dropped. Nothing is saved automatically – the user checks.
 */

export interface IRecognitionResult {
    values: Record<string, DynamicValue>;
    /** Fields whose value was guessed and should be checked */
    uncertain: string[];
}

type Candidate = DynamicInputField | IConditionalDynamicField;

const normalize = (text: string) => text.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** "S/N" → /(?:^|[^a-z0-9])S[^a-z0-9]*N(?![a-z0-9])/i – tolerant to spaces, dots, slashes, dashes. */
function labelRegex(label: string): RegExp | undefined {
    const parts = label.split(/[^A-Za-z0-9ÄÖÜäöüß]+/).filter(Boolean).map(escapeRegex);
    if (!parts.length) return undefined;
    return new RegExp(`(?:^|[^A-Za-z0-9ÄÖÜäöüß])(${parts.join("[^A-Za-z0-9ÄÖÜäöüß]*")})(?![A-Za-z0-9ÄÖÜäöüß])`, "i");
}

/** All input fields a template can show (top level, group children, every switch branch, own switches). */
export function recognizableFields(fieldIds: string[], catalog: DynamicCatalog): Candidate[] {
    const result: Candidate[] = [];
    const seen = new Set<string>();
    const add = (field?: DynamicField) => {
        if (!field || seen.has(field._id)) return;
        if (isInputField(field) || (field.type === "switch" && !field.source)) {
            seen.add(field._id);
            result.push(field as Candidate);
        }
    };
    for (const id of fieldIds) {
        const field = catalog[id];
        if (!field) continue;
        if (field.type === "group") field.fields.forEach(child => add(catalog[child]));
        else if (field.type === "switch") {
            add(field);
            for (const childId of Object.values(field.switch ?? {}).flat()) {
                const child = catalog[childId];
                if (child?.type === "group") child.fields.forEach(grandChild => add(catalog[grandChild]));
                else add(child);
            }
        } else add(field);
    }
    return result;
}

function labelsOf(field: Candidate): string[] {
    const labels = [...("recognition" in field ? field.recognition?.labels ?? [] : []), field.name]
        .map(label => label.trim()).filter(label => label.length >= 2);
    // Longer labels first ("Seriennummer" before "Nr")
    return [...new Set(labels)].sort((a, b) => b.length - a.length);
}

/** Number at the beginning of a text ("2,5 kW" → 2.5); `exact` = the text starts with it. */
function parseNumber(text: string): { value: number; exact: boolean; rest: string } | undefined {
    const match = /[-+]?\d+(?:[.,]\d+)?/.exec(text);
    if (!match) return undefined;
    const value = Number(match[0].replace(",", "."));
    if (!Number.isFinite(value)) return undefined;
    return { value, exact: text.slice(0, match.index).trim() === "", rest: text.slice(match.index + match[0].length) };
}

/** Option of a selection that appears in the text (longest name wins, e.g. "R404A" before "R404"). */
function matchOption(field: Candidate, text: string): string | undefined {
    const options = ("enum" in field ? field.enum ?? [] : []).map(option => ({ id: option._id, name: normalize(option.name) })).filter(option => option.name);
    const haystack = ` ${normalize(text)} `;
    const compact = haystack.replace(/ /g, "");
    const hits = options.filter(option => haystack.includes(` ${option.name} `) || (option.name.length >= 3 && compact.includes(option.name.replace(/ /g, ""))));
    if (!hits.length) return undefined;
    hits.sort((a, b) => b.name.length - a.name.length);
    // Two different options with the same length → ambiguous
    if (hits.length > 1 && hits[0].name.length === hits[1].name.length) return undefined;
    return hits[0].id;
}

/** Converts a raw text to the type of the field; `certain` false if the conversion had to guess. */
function convert(field: Candidate, raw: string): { value: DynamicValue; certain: boolean } | undefined {
    const text = raw.trim();
    if (!text) return undefined;
    if (field.type === "number") {
        const parsed = parseNumber(text);
        if (!parsed) return undefined;
        const unit = field.unit?.trim();
        const unitOk = !unit || normalize(parsed.rest).startsWith(normalize(unit)) || parsed.rest.trim() === "";
        return { value: parsed.value, certain: parsed.exact && unitOk };
    }
    if (field.type === "enum" || field.type === "switch") {
        const option = matchOption(field, text);
        return option ? { value: option, certain: true } : undefined;
    }
    if (field.type === "boolean") {
        const value = normalize(text);
        if (/^(ja|yes|x|true|1)\b/.test(value)) return { value: true, certain: false };
        if (/^(nein|no|false|0)\b/.test(value)) return { value: false, certain: false };
        return undefined;
    }
    let value = text.slice(0, 200);
    const regex = field.validation?.regex;
    if (regex) {
        try {
            const pattern = new RegExp(regex);
            if (!pattern.test(value)) {
                // e.g. the serial number is followed by further text on the same line
                const inner = new RegExp(regex.replace(/^\^/, "").replace(/\$$/, "")).exec(value);
                if (!inner) return { value, certain: false };
                value = inner[0];
            }
        } catch { /* invalid regex: ignore */ }
    }
    return { value, certain: true };
}

export function recognizeDynamicValues(lines: string[], fieldIds: string[], catalog: DynamicCatalog): IRecognitionResult {
    const cleanLines = lines.map(line => line.replace(/\s+/g, " ").trim()).filter(Boolean);
    const fullText = cleanLines.join("\n");
    const candidates = recognizableFields(fieldIds, catalog);
    const values: Record<string, DynamicValue> = {};
    const uncertain = new Set<string>();

    // Labels of all fields – a value ends where the next label starts ("Modell: X  S/N: Y")
    const allLabels = candidates.flatMap(field => labelsOf(field).map(label => labelRegex(label)).filter((regex): regex is RegExp => !!regex));
    const cutAtNextLabel = (value: string) => {
        let end = value.length;
        for (const regex of allLabels) {
            const match = regex.exec(value);
            if (match && match.index > 0) end = Math.min(end, match.index + (match[0].length - match[1].length));
        }
        const gap = /\s{2,}|\t| \| /.exec(value);
        if (gap && gap.index > 0) end = Math.min(end, gap.index);
        return value.slice(0, end).trim();
    };

    const set = (field: Candidate, result: { value: DynamicValue; certain: boolean } | undefined, certain: boolean) => {
        if (!result) return false;
        values[field._id] = result.value;
        if (!certain || !result.certain) uncertain.add(field._id);
        return true;
    };

    for (const field of candidates) {
        // 1. Pattern
        const pattern = "recognition" in field ? field.recognition?.pattern : undefined;
        if (pattern) {
            try {
                const match = new RegExp(pattern, "im").exec(fullText);
                if (match && set(field, convert(field, match[1] ?? match[0]), true)) continue;
            } catch { /* invalid regex: ignore */ }
        }

        // 2. Label in a line
        let found = false;
        for (const label of labelsOf(field)) {
            const regex = labelRegex(label);
            if (!regex) continue;
            for (let i = 0; i < cleanLines.length && !found; i++) {
                const match = regex.exec(cleanLines[i]);
                if (!match) continue;
                const after = cleanLines[i].slice(match.index + match[0].length).replace(/^[\s:.=\-–#]+/, "");
                const sameLine = cutAtNextLabel(after);
                if (sameLine) found = set(field, convert(field, sameLine), true);
                else if (cleanLines[i + 1]) found = set(field, convert(field, cutAtNextLabel(cleanLines[i + 1])), false);
            }
            if (found) break;
        }
        if (found) continue;

        // 3. Option somewhere in the text
        if (field.type === "enum" || field.type === "switch") {
            const option = matchOption(field, fullText);
            if (option) set(field, { value: option, certain: false }, false);
            continue;
        }

        // 4. Number with unit somewhere in the text (only if unique)
        if (field.type === "number" && field.unit?.trim()) {
            const unit = escapeRegex(field.unit.trim());
            const regex = new RegExp(`([-+]?\\d+(?:[.,]\\d+)?)\\s?${unit}(?![A-Za-z])`, "gi");
            const numbers = [...new Set([...fullText.matchAll(regex)].map(match => Number(match[1].replace(",", "."))))];
            if (numbers.length === 1) set(field, { value: numbers[0], certain: false }, false);
        }
    }

    // Drop values that break the validation (min / max / length / regex / options)
    const ids = Object.keys(values);
    const checked = validateDynamicValues(ids, catalog, values);
    for (const id of Object.keys(checked.errors)) {
        delete values[id];
        uncertain.delete(id);
    }
    return { values, uncertain: [...uncertain].filter(id => id in values) };
}
