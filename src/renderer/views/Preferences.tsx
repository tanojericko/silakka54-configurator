/* Silakka54 Configurator -- Settings
 * Copyright (C) 2018  Keyboardio, Inc.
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

import React, { useState } from "react";
import { i18n } from "@Renderer/i18n";
import GeneralSettings from "@Renderer/modules/Settings/GeneralSettings";
import { PageHeader } from "@Renderer/modules/PageHeader";
import Store from "@Renderer/utils/Store";

const store = Store.getStore();

export interface PreferencesProps {
  toggleDarkMode: (mode: string) => void;
}

/* Settings that apply as soon as they are picked, so there is nothing to save. */
const Preferences = ({ toggleDarkMode }: PreferencesProps) => {
  const [darkMode, setDarkMode] = useState(String(store.get("settings.darkMode") ?? "system"));

  const selectDarkMode = (mode: string) => {
    toggleDarkMode(mode);
    setDarkMode(mode);
  };

  return (
    <div className="px-3 h-full">
      <PageHeader text={i18n.preferences.title} contentSelector={false} showSaving={false} />
      <div className="pb-6">
        <GeneralSettings selectDarkMode={selectDarkMode} darkMode={darkMode} />
      </div>
    </div>
  );
};

export default Preferences;
