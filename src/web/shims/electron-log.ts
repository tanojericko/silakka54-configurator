/* Web build: electron-log on the browser console. */
/* eslint-disable no-console */
type LogFn = (...args: unknown[]) => void;
type Log = {
  error: LogFn;
  warn: LogFn;
  info: LogFn;
  verbose: LogFn;
  debug: LogFn;
  silly: LogFn;
  log: LogFn;
  transports: { console: { level: string | false }; file: { level: string | false } };
  scope: () => Log;
  initialize: () => void;
};

const log: Log = {
  error: console.error.bind(console),
  warn: console.warn.bind(console),
  info: console.info.bind(console),
  verbose: console.debug.bind(console),
  debug: console.debug.bind(console),
  silly: console.debug.bind(console),
  log: console.log.bind(console),
  transports: { console: { level: "info" }, file: { level: false } },
  scope: () => log,
  initialize: () => undefined,
};
export default log;
