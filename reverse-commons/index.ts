export function parseRSCResponse(response: string): any {
    const quoted = response.replace(/^([a-zA-Z0-9]+):/gm, '"$1":');
    return JSON.parse('{' + quoted + '}');
}

export function extractMetadata(parsed: any): any {
    function findPromises(obj: any, visited = new Set()): any[] {
        if (visited.has(obj)) return [];
        visited.add(obj);

        if (typeof obj === 'string' && obj.startsWith('$@')) {
            const id = obj.slice(2);
            const promise = parsed[id];
            if (promise && promise.metadata) {
                return [promise.metadata];
            }
            return [];
        }

        if (Array.isArray(obj)) {
            return obj.flatMap(item => findPromises(item, visited));
        }

        if (typeof obj === 'object' && obj !== null) {
            return Object.values(obj).flatMap(value => findPromises(value, visited));
        }

        return [];
    }

    const metadatas = findPromises(parsed);
    return metadatas.length > 0 ? metadatas[0] : null;
}