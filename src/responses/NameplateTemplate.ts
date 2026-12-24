import {IDefaultResponse} from "./helper/DefaultResponse";
import {IDatabaseEntry} from "../definations/helper/DatabaseEntry";
import {INameplateTemplate} from "../definations/NameplateTemplate";

/** Manufacturer of a template: name and other spellings (to recognize it on a plate without partner permissions) */
export interface INameplateTemplateManufacturer {
    name: string;
    aliases: string[];
}

/** `entities.manufacturers`: the manufacturers of the listed templates */
export type NameplateTemplatesResponse = IDefaultResponse<IDatabaseEntry<INameplateTemplate>[], {
    manufacturers?: Record<string, INameplateTemplateManufacturer>;
}>;
export type NameplateTemplateResponse = IDefaultResponse<IDatabaseEntry<INameplateTemplate>>;
