/* Web build: stand-ins for the Node modules the renderer imports.
 *
 * fs:          there is no file system, so backups and file imports are off;
 *              reads fail like a missing file would, writes do nothing.
 * path:        the few string helpers that are used.
 */

const notFound = (p: unknown) => {
  const err = new Error(`ENOENT: no such file or directory (web build), '${String(p)}'`) as Error & { code: string };
  err.code = "ENOENT";
  return err;
};

export const fs = {
  constants: { F_OK: 0, R_OK: 4, W_OK: 2, X_OK: 1 },
  existsSync: () => false,
  accessSync: (p: unknown): never => {
    throw notFound(p);
  },
  readFileSync: (p: unknown): never => {
    throw notFound(p);
  },
  statSync: (p: unknown): never => {
    throw notFound(p);
  },
  readdirSync: (): string[] => [],
  writeFileSync: (): undefined => undefined,
  copyFileSync: (): undefined => undefined,
  mkdirSync: (): undefined => undefined,
  mkdtempSync: (prefix: string) => `${prefix}web`,
  rmSync: (): undefined => undefined,
  writeFile: (_p: unknown, _d: unknown, cb?: (err: Error | null) => void) => cb?.(null),
  mkdir: (_p: unknown, _o: unknown, cb?: (err: Error | null) => void) => (typeof _o === "function" ? _o(null) : cb?.(null)),
  promises: {
    readFile: async (p: unknown): Promise<never> => {
      throw notFound(p);
    },
    writeFile: async (): Promise<undefined> => undefined,
    mkdir: async (): Promise<undefined> => undefined,
    readdir: async (): Promise<string[]> => [],
  },
};

const normalize = (p: string) => p.replace(/\\/g, "/").replace(/\/+/g, "/");

export const path = {
  sep: "/",
  delimiter: ":",
  join: (...parts: string[]) => normalize(parts.filter(Boolean).join("/")),
  resolve: (...parts: string[]) => normalize(parts.filter(Boolean).join("/")),
  normalize,
  basename: (p: string, ext?: string) => {
    const b = normalize(p).split("/").pop() ?? "";
    return ext && b.endsWith(ext) ? b.slice(0, -ext.length) : b;
  },
  dirname: (p: string) => normalize(p).split("/").slice(0, -1).join("/") || ".",
  extname: (p: string) => {
    const b = normalize(p).split("/").pop() ?? "";
    const i = b.lastIndexOf(".");
    return i > 0 ? b.slice(i) : "";
  },
  isAbsolute: (p: string) => /^([a-zA-Z]:)?[\\/]/.test(p),
  parse: (p: string) => {
    const n = normalize(p);
    const base = n.split("/").pop() ?? "";
    const i = base.lastIndexOf(".");
    const ext = i > 0 ? base.slice(i) : "";
    return {
      root: n.startsWith("/") ? "/" : "",
      dir: n.split("/").slice(0, -1).join("/"),
      base,
      ext,
      name: ext ? base.slice(0, -ext.length) : base,
    };
  },
  format: (o: { dir?: string; base?: string; name?: string; ext?: string }) =>
    normalize([o.dir, o.base ?? `${o.name ?? ""}${o.ext ?? ""}`].filter(Boolean).join("/")),
};
