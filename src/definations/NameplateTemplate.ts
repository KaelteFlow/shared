/**
 * Nameplate templates (Typenschild-Vorlagen) of a manufacturer: a photo of a typical nameplate with marked zones.
 * A zone says where on the plate a value is printed (text) or where a barcode / QR code is, and which fields of the
 * field catalog it fills. Used by the nameplate scanner in addition to labels / regex (Recognition.ts) – for plates
 * whose values have no label or whose label is far away from the value.
 *
 * All coordinates are relative (0–1). `crop` is relative to the uploaded photo, the zones are relative to the plate
 * after cropping and straightening – the same view the document scanner delivers in the app.
 */

/** Point relative to an image, 0–1 */
export interface INameplatePoint {
    x: number;
    y: number;
}

/** Rectangle relative to the (cropped) plate, 0–1 */
export interface INameplateRect {
    x: number;
    y: number;
    width: number;
    height: number;
}

/** Flat plate or plate on a cylinder (compressor, receiver): round plates get a wider tolerance and the scanner suggests sweeping */
export type NameplateShape = "flat" | "round";
export const NameplateShapes: NameplateShape[] = ["flat", "round"];
export const NameplateShapeLabels: Record<NameplateShape, string> = { flat: "Flach", round: "Rund (auf Zylinder)" };

export type NameplateZoneKind = "text" | "code";
export const NameplateZoneKinds: NameplateZoneKind[] = ["text", "code"];
export const NameplateZoneKindLabels: Record<NameplateZoneKind, string> = { text: "Text", code: "Barcode / QR-Code" };

/**
 * Field filled by a zone. Without `pattern` / `gs1` the whole content is the value.
 * Code zones often hold several values (e.g. "MODEL;SERIAL" or a URL with `?sn=`) – one entry per field.
 */
export interface INameplateZoneField {
    /** Id of the field in the field catalog */
    field: string;
    /** Regex on the content of the zone; the first capture group (or the match) is the value */
    pattern?: string;
    /** Code zones: GS1 application identifier, e.g. "21" = serial number, "01" = GTIN */
    gs1?: string;
}

export interface INameplateZone {
    kind: NameplateZoneKind;
    rect: INameplateRect;
    fields: INameplateZoneField[];
    /** Content in the template photo (shown in the editor, helps when checking the zone) */
    sample?: string;
}

export interface INameplateTemplate {
    /** Manufacturer id */
    manufacturer: string;
    /** E.g. "Außengerät RXM (ab 2019)" */
    name: string;
    /** Missing = flat */
    shape?: NameplateShape;
    /** Photo of the plate (file with purpose "nameplate-template") */
    image?: string;
    /** Corners of the plate in the photo: top left, top right, bottom right, bottom left. Missing = whole photo. */
    crop?: INameplatePoint[];
    /** Texts that are always printed on this plate (helps to pick the template, later: anchors) */
    anchors: string[];
    zones: INameplateZone[];
    note?: string;
}

export const NAMEPLATE_TEMPLATE_MAX_ZONES = 60;
export const NAMEPLATE_ZONE_MAX_FIELDS = 10;
export const NAMEPLATE_TEMPLATE_MAX_ANCHORS = 10;
