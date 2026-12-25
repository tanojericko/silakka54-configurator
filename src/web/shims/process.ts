/* Web build: the bits of Node's `process` the app reads. The platform picks
 * modifier labels (Win / Cmd / Super) and comes from the browser. */
const detectPlatform = () => {
  const p = typeof navigator !== "undefined" ? navigator.platform : "";
  if (/Mac/.test(p)) return "darwin";
  if (/Win/.test(p)) return "win32";
  return "linux";
};

const browserProcess = {
  platform: detectPlatform(),
  env: { NODE_ENV: process.env.NODE_ENV },
  versions: {},
  argv: [] as string[],
  type: "renderer",
  arch: "",
  cwd: () => "/",
};

export default browserProcess;
