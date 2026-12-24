import {IFineGradedScopeContext, ScopeName} from "./Scopes";

/**
 * Purpose of an upload. Files with a purpose must be attached to their owner (`attachedTo`);
 * if that never happens they are deleted automatically after 24 h, and they are deleted together with the owner.
 * Files without purpose (e.g. Tool Pool images) are never cleaned up automatically.
 */
export type FilePurpose = "business-card" | "nameplate" | "nameplate-template" | "protocol" | "qualification" | "ticket";
export const FilePurposes: FilePurpose[] = ["business-card", "nameplate", "nameplate-template", "protocol", "qualification", "ticket"];

/** Owner of a file (e.g. `{ kind: "user", id, field: "businessCard" }`). */
export interface IFileAttachment {
    kind: string;
    id: string;
    field?: string;
}

/**
 * Access to a file derived from its owner: whoever holds `scope` within `context` may read the file
 * (e.g. business card → GET_ACCOUNTS for the contact). Without `access` GET_FILES is required.
 * The uploader can always read own files.
 */
export interface IFileAccess {
    scope: ScopeName;
    context: IFineGradedScopeContext;
}

export interface IFile {
    storage: string;
    name: string;
    type: IFileType;
    size: number;
    purpose?: FilePurpose;
    attachedTo?: IFileAttachment;
    access?: IFileAccess;
    hash?: string;
    pHash?: string;
    preview?: string;
    metadata?: Record<string, unknown>;
    user: string;
}

export type FileWithDownload = IFile & {
    download: string;
}

export interface IFileType {
    tag: string;
    type: string;
    ext: string | string[];
    mime: string;
    score?: number;
    pattern?: RegExp;
    zipped?: boolean | string[];
    magic?: number[] | number[][];
}

export interface IUploadFile {
    isMultipart: boolean;
    chunkSize: number;
    parts: IFilePart[];
}

export interface IFilePart {
    part: number;
    start: number;
    end: number;
}

export type UploadFilePart = IFilePart & {
    url: string;
};

export interface ICompleteFileUploadPart {
    part: number;
    etag: string;
}