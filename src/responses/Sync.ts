import {IOfflineGrant, ISyncCommand, ISyncEntities, ISyncRun, SyncDeviceEntry, SyncRunFilter} from "../definations/Sync";
import {IDatabaseEntry} from "../definations/helper/DatabaseEntry";
import {IDefaultResponse} from "./helper/DefaultResponse";
import {ISearchResponse} from "./helper/SearchResponse";

export type SyncDevicesResponse = ISearchResponse<SyncDeviceEntry, ISyncEntities> & {
    /** `limit` null = unlimited, `licensed` = the license contains offline work */
    offline: { licensed: boolean; used: number; limit: number | null };
};
export type SyncRunsResponse = ISearchResponse<IDatabaseEntry<ISyncRun>, ISyncEntities> & { facets?: Partial<Record<SyncRunFilter, number>> };
export type SyncCommandResponse = IDefaultResponse<IDatabaseEntry<ISyncCommand>>;
/** Answer to the report of a device: what it still has to do */
export type SyncReportResponse = IDefaultResponse<{ commands: IDatabaseEntry<ISyncCommand>[]; offline: IOfflineGrant }>;
