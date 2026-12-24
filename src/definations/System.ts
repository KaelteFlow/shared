import {EntryStatus} from "./helper/EntryStatus";
import {IUserContact} from "./UserContact";
import {DynamicValues} from "./DynamicFields";

/**
 * Location inside the object ("Lage im Objekt"). Systems and their units have no address of their own –
 * the address is always the one of the object; units of one system can be spread over the building.
 */
export interface IBuildingPlacement {
    /** Building / part of the building, e.g. "Haus B", "Anbau Nord" */
    building?: string;
    /** E.g. "UG", "EG", "3. OG", "Dach" */
    floor?: string;
    /** E.g. "Technikraum 0.12", "Kühlzelle 2" */
    room?: string;
    /** Area, e.g. "Verkaufsraum", "Hof" */
    area?: string;
}

export const BUILDING_PLACEMENT_FIELDS: (keyof IBuildingPlacement)[] = ["building", "floor", "room", "area"];
export const BuildingPlacementLabels: Record<keyof IBuildingPlacement, string> = {
    building: "Gebäude / Gebäudeteil",
    floor: "Etage",
    room: "Raum",
    area: "Bereich",
};

/** "Haus B · 3. OG · Technikraum 0.12" (empty parts are skipped) */
export const formatBuildingPlacement = (placement?: IBuildingPlacement | null): string =>
    BUILDING_PLACEMENT_FIELDS.map(key => placement?.[key]?.trim()).filter(Boolean).join(" · ");

/**
 * Anlage (system) of an object, e.g. a cooling or air conditioning system.
 * Hierarchy: Kunde → Objekt → Anlage → Bauteile; protocols and documents belong to an Anlage (documents optionally
 * to a single Bauteil). Permissions with context `{ system }` cover the system and everything below it.
 */
export interface ISystem {
    /** Customer of the object (set by the server, follows the object). */
    customer: string;
    object: string;
    status: EntryStatus;

    name: string;
    description?: string;

    /** Location inside the object (the address is always the one of the object). */
    placement?: IBuildingPlacement;
    contacts: IUserContact[];

    /** Anlagenart (ISystemType id) – decides the master data fields and the possible units */
    type?: string;
    /**
     * Master data (dynamic fields of the system type, `{ [fieldId]: value }`).
     * Only changeable with PUT_SYSTEM_DATA (own company), customers can read them.
     */
    values?: DynamicValues;
    /** Photo of the nameplate (file id, purpose "nameplate") – kept for later checks of the recognized master data */
    nameplate?: string;
    /**
     * Qualifications a technician needs for this system (tickets). Replaces the list of the Anlagenart;
     * missing = the one of the Anlagenart. Own company (PUT_SYSTEM_DATA).
     */
    requiredQualifications?: string[];
}

/**
 * Bauteil (unit) of a system, e.g. "Außeneinheit A". Same structure as a system, but no contact persons
 * (it is part of the system) and the units of one system can be spread over the building.
 * Creating / changing / deleting needs POST/PUT/DELETE_UNITS of the own company (not customer bound).
 */
export interface ISystemUnit {
    /** Set by the server (follow the system) */
    customer: string;
    object: string;
    system: string;

    /**
     * Parent unit for sub units (one level, e.g. Verdichter 2 of Außeneinheit A). The unit type then has to be one of the
     * `subUnitTypes` of the parent's unit type, otherwise one of the system type's `unitTypes`.
     */
    parent?: string;
    /** Bauteiltyp (IUnitType id) */
    unitType: string;
    name: string;
    status: EntryStatus;
    placement?: IBuildingPlacement;
    /** Master data (dynamic fields of the unit type), e.g. "Anzahl Verdichter: 5" */
    values?: DynamicValues;
    /** Photo of the nameplate (file id, purpose "nameplate") */
    nameplate?: string;
    /** Free remark, e.g. "Lüfter läuft laut", "Zugang nur über Leiter" */
    remark?: string;
}

// ============================================================================
// Prepared – not implemented yet (no endpoints, no schemas).
// The types fix the structure so that the following steps fit together.
// ============================================================================

/* Protocols: see Protocol.ts */

/** Dokument of a system or a single unit (manual, data sheet, certificate, photo, ...). */
export interface ISystemDocument {
    customer: string;
    object: string;
    system: string;
    /** Set if the document only concerns one unit */
    unit?: string;

    name: string;
    /** E.g. "Bedienungsanleitung", "Datenblatt", "Zertifikat" */
    category?: string;
    /** File (files module); read permission derived from the system (see core/CLAUDE.md "Dateien") */
    file: string;
}
