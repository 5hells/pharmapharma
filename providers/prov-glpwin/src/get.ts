import { fetch } from 'undici';
import { parseRSCResponse, extractMetadata } from 'reverse-commons';
import type { DrugProvider, DrugMetadata, ConsumerProperties } from 'prov-roots';

const state = ["",{"children":["(app)",{"children":["(metasearch)",{"children":["providers",{"children":["(list)",{"children":["__PAGE__",{},null,null]},null,null]},null,null,true]},null,null]},null,null]},null,null,true];

interface GlpWinnerPricingProps {
    region: string;
    path: 'ozempic' | 'wegovy' | 'wegovy-pill' | 'mounjaro' | 'zepbound';
    drug: 'SEMAGLUTIDE' | 'TIRZEPATIDE';
    sort: 'best' | undefined;
    form: 'COMPOUNDED' | 'BRAND_NAME';
    dose: number;
}

export async function glpWinnerGetPricing(props: GlpWinnerPricingProps): Promise<any> {
    const response = await fetch(`https://www.glpwinner.com/${props.path}?region=${props.region}&drug=${props.drug}&form=${props.form}&sort=best&dose=${props.dose}`, {
        headers: {
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.9',
            'Accept-Language': 'en-US,en;q=0.9',
            'Cache-Control': 'no-cache',
            'Pragma': 'no-cache',
            'Sec-Fetch-Dest': 'document',
            'Sec-Fetch-Mode': 'navigate',
            'Sec-Fetch-Site': 'none',
            'Sec-Fetch-User': '?1',
            'Upgrade-Insecure-Requests': '1',
            'Content-Type': 'application/json'
        },
        method: 'POST',
        body: '[]'
    });
    if (!response.ok) {
        throw new Error(`Failed to fetch data: ${response.statusText}`);
    }
    const text = await response.text();
    const data = parseRSCResponse(text);
    const metadata = extractMetadata(data);
    return {
        meta: metadata,
        data: data.find((item: Array<any>) => (Object.entries(item[3] || {})[0]?.[0] || "") === "initialState")[3].initialState
    };
}

const drugMap: Record<string, GlpWinnerPricingProps['path']> = {
    "SEMAGLUTIDE": "ozempic",
    "TIRZEPATIDE": "mounjaro",
};

export default class GlpWinnerProvider implements DrugProvider {
    public name = "GLP Winner";
    public debounce: number = 10000;

    async seek(name: string, consumer: ConsumerProperties): Promise<DrugMetadata[]> {
        const d = await glpWinnerGetPricing({
            path: drugMap[name.toUpperCase()] as 'ozempic' | 'mounjaro',
            form: "BRAND_NAME",
            dose: 0,
            drug: name.toUpperCase() as "SEMAGLUTIDE" | "TIRZEPATIDE",
            region: consumer.region as string,
            sort: 'best',
        });

        const root = d.drugToProviderResults[name.toUpperCase() as "SEMAGLUTIDE" | "TIRZEPATIDE"];

        let out: DrugMetadata[] = [];
        for (const provider of root) {
            const dosageMaps = provider['drugToMonthDosage'] as Record<string, any>;
            let proc: [number,number][] = [];
            for (const dosage of Object.entries(dosageMaps[name.toUpperCase() as "SEMAGLUTIDE" | "TIRZEPATIDE"])) {
                const key = dosage[0];
                const price = dosage[1];
                const dosageNum = parseFloat(key);
                proc.push([dosageNum, parseFloat(price as string)]);
            }
            out.push({
                name: name.toUpperCase() as "SEMAGLUTIDE" | "TIRZEPATIDE",
                extrAttrs: {
                    provider: provider['name'] as string,
                    url: provider['url'] as string,
                },
                doseMaps: proc.map((x) => {return {
                    dose: x[0],
                    price: x[1],
                }}),
                dateOf: new Date(),
            });
        }

        return out;
    }
}