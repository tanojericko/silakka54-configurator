/* Bazecor web build: the renderer as a static site, for Chrome/Edge.
 *
 *   npx webpack serve --config webpack.web.config.ts     (dev server, http://localhost:3000)
 *   npx webpack --config webpack.web.config.ts --mode production   (static files in dist-web/)
 *
 * The desktop app is untouched. Here every desktop-only module the renderer
 * imports is replaced by a browser stand-in from src/web/shims:
 * Electron IPC, electron-store (-> localStorage), electron-log (-> console),
 * fs and path. The keyboard is reached with WebHID. */
import path from "path";
import fs from "fs";
import { createHash } from "crypto";
import webpack from "webpack";
import HtmlWebpackPlugin from "html-webpack-plugin";
import type { Configuration } from "webpack";
import type { Configuration as DevServerConfiguration } from "webpack-dev-server";

const shim = (name: string) => path.resolve(__dirname, "src", "web", "shims", name);

/* Files under this size are kept ready for offline use when the app is installed; bigger ones
 * (the background art) are cached the first time they are shown. */
const PRECACHE_MAX_BYTES = 400 * 1024;

const MANIFEST = {
  name: "Silakka54 Configurator",
  short_name: "Silakka54",
  description: "Configure your Silakka54 keyboard: keys, layers, macros, tap dance, combos and QMK settings.",
  start_url: ".",
  scope: ".",
  display: "standalone",
  background_color: "#F0F2F5",
  theme_color: "#1E1B3A",
  icons: [
    { src: "pwa/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
    { src: "pwa/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
    { src: "pwa/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
  ],
};

/* Adds what makes the site installable: the manifest, its icons, and the service worker with this
 * build's file list. */
class PwaPlugin {
  // eslint-disable-next-line class-methods-use-this
  apply(compiler: webpack.Compiler) {
    compiler.hooks.thisCompilation.tap("PwaPlugin", compilation => {
      compilation.hooks.processAssets.tap(
        { name: "PwaPlugin", stage: webpack.Compilation.PROCESS_ASSETS_STAGE_REPORT },
        assets => {
          const { RawSource } = webpack.sources;
          const iconDir = path.resolve(__dirname, "src", "static", "pwa");
          fs.readdirSync(iconDir).forEach(f =>
            compilation.emitAsset(`pwa/${f}`, new RawSource(fs.readFileSync(path.join(iconDir, f)))),
          );
          compilation.emitAsset("manifest.webmanifest", new RawSource(JSON.stringify(MANIFEST, null, 2)));
          // The app code always; other files when small (assets now include the manifest and icons)
          const precache = [
            ...new Set(
              Object.keys(assets)
                .filter(
                  name => !name.endsWith(".map") && !name.endsWith(".LICENSE.txt") && name !== "index.html" && name !== "sw.js",
                )
                .filter(name => /\.(js|css)$/.test(name) || assets[name].size() <= PRECACHE_MAX_BYTES),
            ),
          ].sort();
          const sw = fs
            .readFileSync(path.resolve(__dirname, "src", "web", "sw.js"), "utf8")
            // a new version whenever any precached file changes (their names carry content hashes)
            .replace("__BUILD_VERSION__", createHash("sha1").update(precache.join("\n")).digest("hex").slice(0, 12))
            .replace('"__PRECACHE__"', JSON.stringify(JSON.stringify(precache)));
          if (!sw.includes(precache[0] ?? ""))
            throw new Error("PwaPlugin: the precache placeholder is missing from src/web/sw.js");
          compilation.emitAsset("sw.js", new RawSource(sw));
        },
      );
    });
  }
}

const config: Configuration & { devServer?: DevServerConfiguration } = {
  mode: "development",
  target: "web",
  entry: { silakka54: "./src/renderer/index.tsx" },
  output: {
    path: path.resolve(__dirname, "dist-web"),
    filename: "[name].[contenthash].js",
    chunkFilename: "[name].[contenthash].js",
    publicPath: "auto",
    clean: true,
  },
  devtool: "source-map",
  optimization: {
    // Libraries in their own file: they rarely change, so browsers keep them cached across deploys
    splitChunks: {
      chunks: "all",
      cacheGroups: { vendor: { test: /[\\/]node_modules[\\/]/, name: "vendor", chunks: "initial", priority: 10 } },
    },
  },
  module: {
    rules: [
      {
        test: /\.jsx?$/,
        exclude: /node_modules/,
        use: { loader: "babel-loader", options: { presets: ["@babel/preset-react"] } },
      },
      {
        test: /\.tsx?$/,
        exclude: /(node_modules|\.webpack)/,
        use: {
          loader: "ts-loader",
          // ES modules for webpack, so pages can load on demand (import()) and unused code is dropped
          options: { transpileOnly: true, compilerOptions: { module: "ESNext", moduleResolution: "node" } },
        },
      },
      {
        test: /\.css$/,
        use: [
          "style-loader",
          "css-loader",
          {
            loader: "postcss-loader",
            options: {
              postcssOptions: {
                // eslint-disable-next-line global-require
                plugins: [require("tailwindcss"), require("autoprefixer")],
              },
            },
          },
        ],
      },
      {
        test: /\.(woff|woff2|eot|ttf|otf)$/i,
        type: "asset/resource",
        generator: { filename: "static/[name][hash][ext][query]" },
      },
      {
        test: /\.(svg|png|webp|mp4|gif|jpg)$/i,
        type: "asset/resource",
        generator: { filename: "static/[name][hash][ext][query]" },
      },
    ],
  },
  resolve: {
    extensions: [".js", ".ts", ".jsx", ".tsx", ".css"],
    alias: {
      "@Assets": path.resolve(__dirname, "src", "static"),
      "@Renderer": path.resolve(__dirname, "src", "renderer"),
      "@Types": path.resolve(__dirname, "src", "renderer", "types"),
      electron$: shim("electron.ts"),
      "electron-store$": shim("electron-store.ts"),
      "electron-log/renderer$": shim("electron-log.ts"),
      "electron-log$": shim("electron-log.ts"),
      fs$: shim("fs.ts"),
      path$: shim("path.ts"),
    },
  },
  plugins: [
    new HtmlWebpackPlugin({
      template: path.resolve(__dirname, "src", "renderer", "index.html"),
      title: "Silakka54 Configurator",
      favicon: path.resolve(__dirname, "src", "static", "silakka-logo.svg"),
      meta: { "theme-color": "#1E1B3A" },
    }),
    new PwaPlugin(),
    // A browser `process` for app code that reads process.platform and friends
    new webpack.ProvidePlugin({ process: shim("process.ts") }),
    new webpack.DefinePlugin({
      "process.env.NODE_ENV": JSON.stringify(process.env.NODE_ENV ?? "development"),
      __BAZECOR_WEB__: "true",
    }),
  ],
  performance: { hints: false },
  devServer: {
    port: 3000,
    host: "localhost",
    hot: true,
    historyApiFallback: true,
    client: { overlay: { errors: true, warnings: false } },
  },
};

export default config;
