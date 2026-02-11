export interface DrugMetadata {
    name: string;
    doseMaps: Array<{
        dose: number;
        price: number;
    }>;
    dateOf: Date;
    extrAttrs?: Partial<{
        provider: string;
        pharmacy: string;
        location: string;
        currency: string;
        url: string;
    }>;
    conditions?: string[];
}

export interface DrugMetadataCollected {
    drug: DrugMetadata;
    sideEffects: string[];
    interactions: string[];
}

export type USState = 'AL' | 'AK' | 'AZ' | 'AR' | 'CA' | 'CO' | 'CT' | 'DE' | 'FL' | 'GA' | 'HI' | 'ID' | 'IL' | 'IN' | 'IA' | 'KS' | 'KY' | 'LA' | 'ME' | 'MD' | 'MA' | 'MI' |
    'MN' | 'MS' | 'MO' | 'MT' | 'NE' | 'NV' | 'NH' | 'NJ' | 'NM' | 'NY' | 'NC' |
    'ND' | 'OH' | 'OK' | 'OR' | 'PA' | 'RI' | 'SC' | 'SD' | 'TN' | 'TX' |
    'UT' | 'VT' | 'VA' | 'WA' | 'WV' | 'WI' | 'WY';

export enum DrugProhibition {
    None = 'None',
    Alcohol = 'Alcohol',
    Tobacco = 'Tobacco',
    Cannabis = 'Cannabis',
    Opioids = 'Opioids',
    Stimulants = 'Stimulants',
    Depressants = 'Depressants',
    Hallucinogens = 'Hallucinogens',
    Inhalants = 'Inhalants'
}

export interface ConsumerProperties {
    region: USState;
    ageRange: 'minor' | 'adult' | 'senior';
    conditions: DrugProhibition[];
}

export abstract class DrugProvider {
    constructor(public name: string, public debounce: number) {}

    abstract seek(drugName: string, consumerProps: ConsumerProperties): Promise<DrugMetadata[]>;
}