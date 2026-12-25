import { fs } from "./node";

export const { existsSync, accessSync, readFileSync, statSync, readdirSync, writeFileSync, copyFileSync } = fs;
export const { mkdirSync, mkdtempSync, rmSync, writeFile, mkdir, promises, constants } = fs;
export default fs;
