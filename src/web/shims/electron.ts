/* Web build: the slice of Electron the renderer uses, i.e. ipcRenderer.
 *
 * In the desktop app these calls reach the main process. In the browser there
 * is none, so each channel gets a browser answer (theme, locale), a harmless
 * "not available" answer (Layer Lens, drives, devtools), or a browser
 * equivalent (message boxes). WebHID's own disconnect event stands in for the
 * main process's HID-removed notification. */
import { isViaUsbId } from "../../api/via/viaIds";

type Listener = (event: unknown, ...args: unknown[]) => void;
const listeners = new Map<string, Set<Listener>>();

const emit = (channel: string, ...args: unknown[]) => {
  listeners.get(channel)?.forEach(fn => fn({ sender: null }, ...args));
};

const isDark = () => window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false;

window.matchMedia?.("(prefers-color-scheme: dark)").addEventListener?.("change", e => emit("darkTheme-update", e.matches));

if (typeof navigator !== "undefined" && navigator.hid) {
  navigator.hid.addEventListener("disconnect", (e: HIDConnectionEvent) => {
    const { vendorId, productId, productName } = e.device;
    if (isViaUsbId(vendorId, productId)) emit("via-disconnected", JSON.stringify({ vendorId, productId, productName }));
  });
}

type MessageBoxOptions = { message?: string; detail?: string; buttons?: string[]; cancelId?: number };

const handlers: { [channel: string]: (...args: unknown[]) => unknown } = {
  "get-NativeTheme": () => isDark(),
  "get-Locale": () => navigator.language,
  "get-userPath": () => "",
  "get-defaultBackupPath": () => "",
  "is-devtools-opened": () => false,
  "manage-devtools": () => false,
  "list-drives": () => [],
  "ask-for-accessibility": () => false,
  // No native file dialogs: report a cancelled dialog
  "open-dialog": () => ({ canceled: true, filePaths: [] }),
  "save-dialog": () => ({ canceled: true, filePath: undefined }),
  "show-message-box": (options: unknown) => {
    const o = (options ?? {}) as MessageBoxOptions;
    const text = [o.message, o.detail].filter(Boolean).join("\n\n");
    const buttons = o.buttons ?? ["OK"];
    if (buttons.length < 2) {
      window.alert(text);
      return { response: 0 };
    }
    // Two or more choices: OK picks the first, Cancel the cancel button (or the last one)
    const ok = window.confirm(text);
    return { response: ok ? 0 : (o.cancelId ?? buttons.length - 1) };
  },
};

export const ipcRenderer = {
  // Typed like Electron's: callers know what each channel answers
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  invoke: async (channel: string, ...args: unknown[]): Promise<any> => {
    const handler = handlers[channel];
    if (handler) return handler(...args);
    // eslint-disable-next-line no-console
    console.debug(`[web] ipc '${channel}' has no browser equivalent`);
    return undefined;
  },
  send: (channel: string) => {
    // eslint-disable-next-line no-console
    console.debug(`[web] ipc send '${channel}' ignored`);
  },
  sendSync: (): undefined => undefined,
  on: (channel: string, fn: Listener) => {
    if (!listeners.has(channel)) listeners.set(channel, new Set());
    listeners.get(channel).add(fn);
    return ipcRenderer;
  },
  once: (channel: string, fn: Listener) => {
    const wrapped: Listener = (...a) => {
      ipcRenderer.off(channel, wrapped);
      fn(...a);
    };
    return ipcRenderer.on(channel, wrapped);
  },
  off: (channel: string, fn: Listener) => {
    listeners.get(channel)?.delete(fn);
    return ipcRenderer;
  },
  removeListener: (channel: string, fn: Listener) => ipcRenderer.off(channel, fn),
  removeAllListeners: (channel: string) => {
    listeners.delete(channel);
    return ipcRenderer;
  },
};

export const shell = {
  openExternal: async (url: string) => {
    window.open(url, "_blank", "noopener");
  },
};

export default { ipcRenderer, shell };
