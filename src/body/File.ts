import {FilePurpose} from "../definations/File";
import {ICompleteFileUploadPart} from "../definations/File";

export interface ICreateFileUploadBody {
    name: string;
    type: string;
    size: number;
    hash: string;
    /** Purpose of the upload (temporary until attached to its owner). */
    purpose?: FilePurpose;
}

export interface ICompleteFileUploadBody {
    parts: ICompleteFileUploadPart[];
}