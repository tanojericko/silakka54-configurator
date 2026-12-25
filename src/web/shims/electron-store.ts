/* Web build: electron-store on top of localStorage.
 * Same API the renderer uses (get / set / has / delete with dotted keys),
 * with the schema's top-level defaults applied like electron-store does. */

const STORAGE_KEY = "bazecor-web-config";

type Json = { [key: string]: unknown };
type SchemaEntry = { default?: unknown };

const getPath = (obj: Json, key: string): unknown =>
  key.split(".").reduce<unknown>((o, k) => (o && typeof o === "object" ? (o as Json)[k] : undefined), obj);

const setPath = (obj: Json, key: string, value: unknown) => {
  const parts = key.split(".");
  let o: Json = obj;
  parts.slice(0, -1).forEach(k => {
    if (!o[k] || typeof o[k] !== "object") o[k] = {};
    o = o[k] as Json;
  });
  o[parts[parts.length - 1]] = value;
};

const clone = <T>(v: T): T => (v === undefined ? v : JSON.parse(JSON.stringify(v)));

class ElectronStore<T = Json> {
  private data: Json;

  constructor(options: { schema?: { [key: string]: SchemaEntry } } = {}) {
    let saved: Json = {};
    try {
      saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}");
    } catch {
      saved = {};
    }
    const defaults: Json = {};
    Object.entries(options.schema ?? {}).forEach(([k, entry]) => {
      if (entry && entry.default !== undefined) defaults[k] = clone(entry.default);
    });
    this.data = { ...defaults, ...saved };
  }

  private save() {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
  }

  get store(): T {
    return clone(this.data) as T;
  }

  get(key: string, defaultValue?: unknown): any {
    const v = getPath(this.data, key);
    return v === undefined ? defaultValue : clone(v);
  }

  set(key: string | Json, value?: unknown) {
    if (typeof key === "object") Object.entries(key).forEach(([k, v]) => setPath(this.data, k, clone(v)));
    else setPath(this.data, key, clone(value));
    this.save();
  }

  has(key: string) {
    return getPath(this.data, key) !== undefined;
  }

  delete(key: string) {
    const parts = key.split(".");
    const parent = parts.length > 1 ? getPath(this.data, parts.slice(0, -1).join(".")) : this.data;
    if (parent && typeof parent === "object") delete (parent as Json)[parts[parts.length - 1]];
    this.save();
  }

  clear() {
    this.data = {};
    this.save();
  }
}

export type Schema<T> = { [K in keyof T]?: unknown };
export default ElectronStore;
