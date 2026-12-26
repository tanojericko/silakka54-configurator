/* Bazecor
 * Copyright (C) 2024  DygmaLab SE.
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

import React, { useState, useEffect } from "react";
import Styled from "styled-components";
import { toast } from "react-toastify";
import log from "electron-log/renderer";

// Types

// Own Components
import { useDevice } from "@Renderer/DeviceContext";
import { flags, languages, languageNames } from "@Renderer/modules/Settings/GeneralSettingsLanguages";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@Renderer/components/atoms/Card";
import { IconHanger, IconSun, IconMoon, IconScreen, IconKeyboard, IconVersion } from "@Renderer/components/atoms/icons";
import ToggleGroup from "@Renderer/components/molecules/CustomToggleGroup/ToggleGroup";
import { KeyPickerPreview } from "@Renderer/modules/KeyPickerKeyboard";
import getLanguage from "@Renderer/utils/language";
import ToastMessage from "@Renderer/components/atoms/ToastMessage";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@Renderer/components/atoms/Select";
import { Button } from "@Renderer/component/Button";

import { i18n } from "@Renderer/i18n";
import Keymap from "../../../api/keymap";
import Store from "../../utils/Store";
import packageJson from "../../../../package.json";
import { LangOptions } from "../KeyPickerKeyboard/KeyPickerLanguage";

const GeneralSettingsWrapper = Styled.div`
.dropdown-menu {
  min-width: 13rem;
}
`;

const store = Store.getStore();

interface GeneralSettingsProps {
  selectDarkMode: (item: string) => void;
  darkMode: string;
}

const GeneralSettings = ({ selectDarkMode, darkMode }: GeneralSettingsProps) => {
  const [selectedLanguage, setSelectedLanguage] = useState<LangOptions>();
  const { state } = useDevice();

  useEffect(() => {
    setSelectedLanguage(getLanguage(store.get("settings.language") as string));
  }, []);

  const changeLanguage = (language: LangOptions) => {
    try {
      setSelectedLanguage(language);
      store.set("settings.language", `${language}`);
      if (state.currentDevice && !state.currentDevice.isClosed) {
        const deviceLang = { ...state.currentDevice.device, language: true };
        state.currentDevice.commands.keymap = new Keymap(deviceLang);
      }
      toast.success(<ToastMessage title={`${i18n.success.languageSaved} ${language}`} icon={<IconKeyboard />} />, {
        position: "top-right",
        autoClose: 2000,
        hideProgressBar: false,
        closeOnClick: true,
        pauseOnHover: false,
        draggable: false,
        progress: undefined,
        icon: "",
      });
    } catch (error) {
      log.error(error);
    }
  };

  const languageElements = languages.map((item, index) => ({
    text: languageNames[index],
    value: item,
    icon: flags[index],
    index,
  }));

  const layoutsModes = [
    { name: "System", value: "system", icon: <IconScreen />, index: 0 },
    { name: "Dark", value: "dark", icon: <IconMoon />, index: 1 },
    { name: "Light", value: "light", icon: <IconSun />, index: 2 },
  ];
  const code = { base: 0, modified: 0 };

  return (
    <GeneralSettingsWrapper>
      <Card className="max-w-2xl mx-auto" variant="default">
        <CardHeader>
          <CardTitle variant="default">
            <IconHanger /> {i18n.preferences.darkMode.label}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ToggleGroup
            triggerFunction={selectDarkMode}
            value={darkMode}
            listElements={layoutsModes}
            variant="regular"
            size="sm"
          />
        </CardContent>
      </Card>
      <Card className="mt-3 max-w-2xl mx-auto" variant="default">
        <CardHeader>
          <CardTitle variant="default">
            <IconKeyboard /> Key Layout
          </CardTitle>
          <CardDescription className="mt-1">
            The keyboard layout your computer uses. Key labels in the editor follow it.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Select value={selectedLanguage} onValueChange={changeLanguage}>
            <SelectTrigger className="w-full [&_span]:!flex [&_span]:!gap-3 [&_span]:!items-center">
              <SelectValue placeholder="Select language" />
            </SelectTrigger>
            <SelectContent>
              {languageElements.map(item => (
                <SelectItem
                  value={item.value}
                  key={`languageItem-${item.index}`}
                  className="[&_span]:!flex [&_span]:!gap-3 [&_span]:!items-center"
                >
                  {item.icon && <img className="h-6 w-6" src={item.icon} alt={`${item.text}`} />}
                  {item.text}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <KeyPickerPreview
            code={code}
            disableMods={false}
            disableMove={false}
            disableAll={false}
            selectedlanguage={selectedLanguage}
          />
        </CardContent>
      </Card>
      <Card className="mt-3 max-w-2xl mx-auto" variant="default">
        <CardHeader>
          <CardTitle variant="default">
            <IconVersion /> About <span className="text-lg font-thin">{packageJson.version}</span>
          </CardTitle>
          <CardDescription className="mt-1">
            A web configurator for the Silakka54, built on Bazecor (GPL-3.0). Not affiliated with Dygma.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="my-3 flex justify-end gap-3">
            <a href="https://github.com/Squalius-cephalus/silakka54" target="_blank" rel="noreferrer">
              <Button variant="outline" size="sm" onClick={() => {}}>
                Silakka54
              </Button>
            </a>
            <a href="https://github.com/Dygmalab/Bazecor" target="_blank" rel="noreferrer">
              <Button variant="outline" size="sm" onClick={() => {}}>
                Bazecor source
              </Button>
            </a>
          </div>
        </CardContent>
      </Card>
    </GeneralSettingsWrapper>
  );
};

export default GeneralSettings;
