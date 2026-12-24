import {IDefaultResponse} from "./helper/DefaultResponse";
import {IModulManifest, IModulManifestWithDownload, IRejectedModule} from "../definations/ModulManifest";
import {ISearchResponse} from "./helper/SearchResponse";

export type ModulManifestsResponse = ISearchResponse<IModulManifest>;
export type ModulManifestResponse = IDefaultResponse<IModulManifest>;
export type ModulManifestsWithDownloadResponse = ISearchResponse<IModulManifestWithDownload>;
export type ModulManifestWithDownloadResponse = IDefaultResponse<IModulManifestWithDownload>;
export type RejectedModulesResponse = IDefaultResponse<IRejectedModule[]>;
