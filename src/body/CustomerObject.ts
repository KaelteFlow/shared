import {CustomerObject, ICustomerObjectLimits, IOpeningHours} from "../definations/CustomerObject";

export type CreateCustomerObject = Omit<CustomerObject, "statistics" | "limits" | "ssoIdP"> & {
    limits?: Partial<ICustomerObjectLimits>;
    ignoreDoubles?: boolean;
};

export type UpdateCustomerObject = Partial<Omit<CreateCustomerObject, "ignoreDoubles">>;

/** Body of `PUT /v1/objects/:id/opening-hours` (PUT_OBJECTS or PUT_OBJECT_OPENING_HOURS). `null` removes them. */
export interface IUpdateObjectOpeningHours {
    openingHours: IOpeningHours | null;
}
