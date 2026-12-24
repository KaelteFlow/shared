import {INameplateTemplate} from "../definations/NameplateTemplate";

export type CreateNameplateTemplate = Pick<INameplateTemplate, "manufacturer" | "name" | "zones"> & Partial<Pick<INameplateTemplate, "shape" | "image" | "crop" | "anchors" | "note">>;

/** `null` removes optional values; lists replace the stored ones. The manufacturer can't be changed. */
export type UpdateNameplateTemplate = Partial<{
    name: string;
    shape: INameplateTemplate["shape"];
    image: string | null;
    crop: INameplateTemplate["crop"] | null;
    anchors: string[];
    zones: INameplateTemplate["zones"];
    note: string | null;
}>;
