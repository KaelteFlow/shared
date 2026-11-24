export interface IMetadata {
    manufacturer?: string;
    manufacturingDate?: Date;
    model?: string;
    serialNumber?: string;
    dynamicDetails: unknown[]; // TODO: Add dynamic fields
}