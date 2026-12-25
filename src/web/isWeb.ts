/* True in the web build (webpack.web.config.ts defines __BAZECOR_WEB__), false in the desktop app. */
// eslint-disable-next-line @typescript-eslint/naming-convention -- set by webpack DefinePlugin
declare const __BAZECOR_WEB__: boolean | undefined;

export const isWeb = typeof __BAZECOR_WEB__ !== "undefined" && __BAZECOR_WEB__ === true;
