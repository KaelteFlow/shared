import {IDefaultResponse} from "./helper/DefaultResponse";
import {IDatabaseEntry} from "../definations/helper/DatabaseEntry";
import {IUser, UserListFilter} from "../definations/User";
import {ISearchResponse} from "./helper/SearchResponse";

export type UsersResponse = ISearchResponse<IDatabaseEntry<IUser>> & {
    /** Number of hits per filter (chips in the UI) for the current search. */
    facets?: Partial<Record<UserListFilter, number>>;
};
export type UserResponse = IDefaultResponse<IDatabaseEntry<IUser>>;