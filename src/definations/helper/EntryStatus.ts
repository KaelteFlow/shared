export type EntryStatus = 'active' | 'inactive';
export const EntryStatuses: EntryStatus[] = ['active', 'inactive'];

/** Filter chips of lists with a status (customers, objects). */
export type StatusListFilter = "all" | EntryStatus;
export const StatusListFilters: StatusListFilter[] = ["all", "active", "inactive"];
