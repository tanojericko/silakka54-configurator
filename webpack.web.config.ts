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
import webpack from "webpack";
import HtmlWebpackPlugin from "html-webpack-plugin";
import type { Configuration } from "webpack";
import type { Configuration as DevServerConfiguration } from "webpack-dev-server";

const shim = (name: string) => path.resolve(__dirname, "src", "web", "shims", name);

const config: Configuration & { devServer?: DevServerConfiguration } = {
  mode: "development",
  target: "web",
  entry: "./src/renderer/index.tsx",
  output: {
    path: path.resolve(__dirname, "dist-web"),
    filename: "bazecor.[contenthash].js",
    publicPath: "auto",
    clean: true,
  },
  devtool: "source-map",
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
        use: { loader: "ts-loader", options: { transpileOnly: true } },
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
        test: /\.(svg|png|mp4|gif|jpg)$/i,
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
    }),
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
