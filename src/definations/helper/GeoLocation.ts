export interface IGeoLocation {
    street: string;
    city: string;
    state: string;
    /** Text, not a number: "01067" keeps its zero, other countries also use letters */
    zip: string;
    country: string;
    longitude?: number;
    latitude?: number;
}