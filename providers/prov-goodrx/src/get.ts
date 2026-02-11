import type { ConsumerProperties, DrugMetadata, DrugProvider } from "prov-roots";
import puppet from "puppeteer-core";

const tinyUndetPuppet = () => puppet.launch({
    headless: true,
    executablePath: process.env.CHROME_PATH,
    args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-accelerated-2d-canvas',
        '--disable-gpu',
        '--window-size=1920x1080',
        '--hide-scrollbars',
        '--disable-features=VizDisplayCompositor,IsolateOrigins,site-per-process',
        '--disable-web-security',
        '--disable-blink-features=AutomationControlled',
        '--disable-infobars',
        '--disable-notifications',
        '--disable-extensions',
        '--disable-default-apps',
        '--disable-popup-blocking',
    ]
});

export class GoodRXProvider implements DrugProvider {
    public name = "GoodRX";
    public debounce: number = 5000;

    async seek(name: string, consumer: ConsumerProperties): Promise<DrugMetadata[]> {
        const pup = await tinyUndetPuppet();
        const p = await pup.newPage();
        await p.goto(`https://www.goodrx.com/${name.toLowerCase()}`, { waitUntil: 'networkidle0' });

        const d = await p.evaluate(async () => {
            let results = [];
            const elem = await p.$eval('[data-qa="pharmacy-selector-container"]', (el) => [...el.children] as HTMLLIElement[]);
            for (const child of elem) {
                const button = await child.querySelector('button');
                if (button) {
                    const pharmacy = await button.children[1]?.textContent;
                    const price = await button.children[2]?.textContent.slice(1);
                    if (pharmacy && price) {
                        results.push({
                            pharmacy: pharmacy.trim(),
                            price: parseFloat(price.replace(',', '')),
                        });
                    }
                }
            }
            return results;
        });

        const now = new Date();
        await p.close();
        await pup.close();
        
        return d.map((entry: { pharmacy: string; price: number }) => {
            const drugMeta: DrugMetadata = {
                name: name,
                doseMaps: [],
                dateOf: now,
                extrAttrs: {
                    provider: this.name,
                    pharmacy: entry.pharmacy,
                    url: `https://www.goodrx.com/${name.toLowerCase()}`,
                    currency: 'USD',
                },
            };
            return drugMeta;
        });
    };
}