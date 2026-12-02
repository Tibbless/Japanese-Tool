const m = new Map<string, unknown>();
export const get = async (k: string) => m.get(k);
export const set = async (k: string, v: unknown) => { m.set(k, v); };
export const del = async (k: string) => { m.delete(k); };
