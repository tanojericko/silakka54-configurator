/* Silakka54 Configurator -- a web configurator for the Silakka54, built on Bazecor.
 * Copyright (C) 2018, 2019  Keyboardio, Inc.
 * Copyright (C) 2019-2026  DygmaLab SE (Bazecor)
 *
 * This program is free software: you can redistribute it and/or modify it under
 * the terms of the GNU General Public License as published by the Free Software
 * Foundation, version 3.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with this program.  If not, see <http://www.gnu.org/licenses/>.
 */

import React, { useState, useEffect, useCallback, useRef, lazy, Suspense } from "react";
import { Routes, Navigate, Route, useNavigate, useLocation } from "react-router-dom";
import { toast } from "react-toastify";
import { ThemeProvider } from "styled-components";
import { ipcRenderer } from "electron";
import log from "electron-log/renderer";
import { i18n } from "@Renderer/i18n";

import GlobalStyles from "@Renderer/theme/GlobalStyles";
import Light from "@Renderer/theme/LightTheme";
import Dark from "@Renderer/theme/DarkTheme";

import Header from "@Renderer/modules/NavigationMenu";

import ToastMessage from "@Renderer/components/atoms/ToastMessage";
import { IconPlug } from "@Renderer/components/atoms/icons";

import Store from "@Renderer/utils/Store";
import getTranslator from "@Renderer/utils/translator";
import "../api/keymap";
import { useDevice } from "./DeviceContext";
import DeviceManager from "./views/DeviceManager";
import Device from "../api/comms/Device";

/* Pages load the first time they are opened, so the first visit only downloads the Keyboard
 * Manager. The installed app keeps every page for offline use (see PwaPlugin). */
const LayoutEditor = lazy(() => import(/* webpackChunkName: "layout-editor" */ "@Renderer/views/LayoutEditor"));
const Preferences = lazy(() => import(/* webpackChunkName: "settings" */ "@Renderer/views/Preferences"));
const KeyTester = lazy(() => import(/* webpackChunkName: "key-tester" */ "@Renderer/views/KeyTester"));
const MacrosEditor = lazy(() => import(/* webpackChunkName: "macros" */ "@Renderer/views/MacrosEditor"));
const TapDanceEditor = lazy(() => import(/* webpackChunkName: "tap-dance" */ "@Renderer/views/TapDanceEditor"));
const KeyOverridesEditor = lazy(() => import(/* webpackChunkName: "key-overrides" */ "@Renderer/views/KeyOverridesEditor"));
const CombosEditor = lazy(() => import(/* webpackChunkName: "combos" */ "@Renderer/views/CombosEditor"));
const QmkSettingsEditor = lazy(() => import(/* webpackChunkName: "qmk-settings" */ "@Renderer/views/QmkSettingsEditor"));
const FirmwareUpdate = lazy(() => import(/* webpackChunkName: "firmware" */ "@Renderer/views/FirmwareUpdate"));
const BackupView = lazy(() => import(/* webpackChunkName: "backup" */ "@Renderer/views/BackupView"));

const store = Store.getStore();

const applyTheme = async (mode: string) => {
  const isDark = mode === "dark" || (mode === "system" && Boolean(await ipcRenderer.invoke("get-NativeTheme")));
  document.documentElement.classList.remove("light", "dark", "system");
  document.documentElement.classList.add(isDark ? "dark" : "light");
  return isDark;
};

function App() {
  const [pages, setPages] = useState({});
  const [contextBar, setContextBar] = useState(false);
  // index.html already picked the theme before the app loaded: start from it, not from light
  const [darkMode, setDarkMode] = useState(() => document.documentElement.classList.contains("dark"));
  const [connected, setConnected] = useState(false);
  const [loading, setLoading] = useState(false);

  const saveButtonRef = useRef(null);
  const discardChangesButtonRef = useRef(null);

  const { state, dispatch } = useDevice();
  const navigate = useNavigate();
  const location = useLocation();
  const page = useRef(location.pathname);
  page.current = location.pathname;
  const device: React.MutableRefObject<Device | null> = useRef(null);

  useEffect(() => {
    const init = async () => {
      // First visit: settings from the browser's language and theme
      if (store.get("settings.language") === undefined) {
        const locale = await ipcRenderer.invoke("get-Locale");
        store.set("settings", { language: getTranslator(locale), darkMode: "system", showDefaults: false });
      }
      if (store.get("neurons") === undefined) store.set("neurons", []);
      i18n.setLanguage(String(store.get("settings.language")));
      setDarkMode(await applyTheme(String(store.get("settings.darkMode") ?? "system")));
      setLoading(true);
    };
    init();
  }, []);

  const startContext = useCallback(() => setContextBar(true), []);
  const cancelContext = useCallback(() => setContextBar(false), []);

  const onKeyboardDisconnect = useCallback(() => {
    log.verbose("disconnecting keyboard");
    setConnected(false);
    device.current = null;
    setPages({});
    // the firmware guide stays up: restarting into update mode unplugs the keyboard on purpose
    if (page.current !== "/firmware") navigate("/device-manager");
  }, [navigate]);

  const onKeyboardConnect = async (currentDevice: Device): Promise<void> => {
    log.verbose("Connecting to", currentDevice.type, currentDevice.device);
    setConnected(true);
    device.current = currentDevice;
    setPages({ keymap: true });
    setLoading(true);
    navigate("/editor");
  };

  const toggleDarkMode = async (mode: string) => {
    setDarkMode(await applyTheme(mode));
    store.set("settings.darkMode", mode);
  };

  useEffect(() => {
    // The keyboard was unplugged (WebHID disconnect event, see src/web/shims/electron.ts)
    const onUnplugged = async () => {
      const present = await navigator.hid.getDevices();
      const missing = state.deviceList
        .filter(
          d =>
            !present.some(
              p => String(p.vendorId) === d.vendorId && String(p.productId) === d.productId && p.collections.length > 0,
            ),
        )
        .map(d => d.serialNumber.toLowerCase());
      if (missing.length === 0) return;
      dispatch({ type: "disconnect", payload: missing });
      toast.warn(
        <ToastMessage
          icon={<IconPlug />}
          title={i18n.errors.deviceDisconnected}
          content={i18n.errors.deviceDisconnectedContent}
        />,
        { autoClose: 3000, icon: "" },
      );
      if (connected && missing.includes(state.currentDevice?.serialNumber.toLowerCase())) onKeyboardDisconnect();
    };
    const onThemeChange = () => {
      const mode = String(store.get("settings.darkMode") ?? "system");
      if (mode === "system") toggleDarkMode(mode);
    };

    ipcRenderer.on("via-disconnected", onUnplugged);
    ipcRenderer.on("darkTheme-update", onThemeChange);
    return () => {
      ipcRenderer.off("via-disconnected", onUnplugged);
      ipcRenderer.off("darkTheme-update", onThemeChange);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [connected, dispatch, onKeyboardDisconnect, state.currentDevice, state.deviceList]);

  return (
    <ThemeProvider theme={darkMode ? Dark : Light}>
      <GlobalStyles />
      <Header
        connected={connected}
        pages={pages}
        flashing={!connected}
        fwUpdate={false}
        allowBeta={false}
        modified={contextBar}
        loading={loading}
        saveButtonRef={saveButtonRef}
        discardChangesButtonRef={discardChangesButtonRef}
      />
      <div className="main-container">
        <Suspense fallback={null}>
          <Routes>
            <Route path="/" element={<Navigate to="/device-manager" />} />
            <Route
              path="/device-manager"
              element={
                <DeviceManager
                  connected={connected}
                  onConnect={onKeyboardConnect}
                  onDisconnect={onKeyboardDisconnect}
                  device={device.current}
                  darkMode={darkMode}
                  setLoading={setLoading}
                  restoredOk
                />
              }
            />
            <Route
              path="/editor"
              element={
                <LayoutEditor
                  onDisconnect={onKeyboardDisconnect}
                  startContext={startContext}
                  cancelContext={cancelContext}
                  darkMode={darkMode}
                  setLoading={setLoading}
                  inContext={contextBar}
                  restoredOk
                  handleSetRestoredOk={() => undefined}
                  saveButtonRef={saveButtonRef}
                  discardChangesButtonRef={discardChangesButtonRef}
                />
              }
            />
            <Route
              path="/macros"
              element={
                <MacrosEditor
                  startContext={startContext}
                  cancelContext={cancelContext}
                  saveButtonRef={saveButtonRef}
                  discardChangesButtonRef={discardChangesButtonRef}
                />
              }
            />
            <Route
              path="/tap-dance"
              element={
                <TapDanceEditor
                  startContext={startContext}
                  cancelContext={cancelContext}
                  saveButtonRef={saveButtonRef}
                  discardChangesButtonRef={discardChangesButtonRef}
                />
              }
            />
            <Route
              path="/combos"
              element={
                <CombosEditor
                  startContext={startContext}
                  cancelContext={cancelContext}
                  saveButtonRef={saveButtonRef}
                  discardChangesButtonRef={discardChangesButtonRef}
                />
              }
            />
            <Route
              path="/key-overrides"
              element={
                <KeyOverridesEditor
                  startContext={startContext}
                  cancelContext={cancelContext}
                  saveButtonRef={saveButtonRef}
                  discardChangesButtonRef={discardChangesButtonRef}
                />
              }
            />
            <Route
              path="/qmk-settings"
              element={
                <QmkSettingsEditor
                  startContext={startContext}
                  cancelContext={cancelContext}
                  saveButtonRef={saveButtonRef}
                  discardChangesButtonRef={discardChangesButtonRef}
                />
              }
            />
            <Route path="/key-tester" element={<KeyTester />} />
            <Route path="/backup" element={<BackupView />} />
            <Route path="/firmware" element={<FirmwareUpdate connected={connected} />} />
            <Route path="/preferences" element={<Preferences toggleDarkMode={toggleDarkMode} />} />
          </Routes>
        </Suspense>
      </div>
    </ThemeProvider>
  );
}

export default App;
