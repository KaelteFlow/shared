import {ICustomer, ICustomerLimits} from "../definations/Customer";

/** `limits` can only be set with the MANAGE_CUSTOMER_LIMITS scope. */
export type CreateCustomerBody = Omit<ICustomer, "ssoIdP" | "statistics" | "limits"> & {
    limits?: Partial<ICustomerLimits>;
    ignoreDoubles?: boolean;
}

export type UpdateCustomerBody = Partial<Omit<CreateCustomerBody, "ignoreDoubles">>;