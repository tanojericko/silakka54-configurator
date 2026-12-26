/* eslint-disable react/jsx-no-bind */
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-nocheck
// -*- mode: js-jsx -*-
/* Bazecor
 * Copyright (C) 2022  Dygmalab, Inc.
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
import { AnimatePresence, motion } from "framer-motion";
import { Link, useLocation, useNavigate } from "react-router-dom";

import SilakkaLogo from "@Assets/silakka-logo.svg";
import { Button } from "@Renderer/components/atoms/Button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@Renderer/components/atoms/Dialog";
import NavigationButton from "@Renderer/components/molecules/CustomButton/NavigationButton";
import { i18n } from "@Renderer/i18n";
import { NavigationMenuProps } from "@Renderer/types/navigation";
import { IconKeyboard2Stroke, IconPreferences, IconHome, IconKeyTester, IconRobot } from "@Renderer/components/atoms/icons";

import {
  IconNavBackup,
  IconNavCombos,
  IconNavKeyOverride,
  IconNavFirmware,
  IconNavTapDance,
  IconNavTuning,
} from "@Renderer/components/atoms/icons/NavIcons";

/* Pages that work on the connected keyboard, after the Layout Editor */
const DEVICE_PAGES = [
  { to: "/macros", text: "Macros", icon: <IconRobot size="lg" /> },
  { to: "/tap-dance", text: "Tap Dance", icon: <IconNavTapDance /> },
  { to: "/combos", text: "Combos", icon: <IconNavCombos /> },
  { to: "/key-overrides", text: "Key Overrides", icon: <IconNavKeyOverride /> },
  { to: "/qmk-settings", text: "QMK Settings", icon: <IconNavTuning /> },
  { to: "/key-tester", text: "Key Tester", icon: <IconKeyTester /> },
  { to: "/backup", text: "Backup", icon: <IconNavBackup /> },
];

function NavigationMenu(props: NavigationMenuProps) {
  const location = useLocation();
  const currentPage = location.pathname;
  const [targetURL, setTargetURL] = useState<string | null>(null);
  const [showAlertModal, setShowAlertModal] = useState(false);
  const navigate = useNavigate();
  const { connected, pages, modified, loading, saveButtonRef, discardChangesButtonRef } = props;

  // Leaving a page with unsaved changes asks first
  function linkHandler(event: React.MouseEvent<HTMLElement>) {
    if (modified) {
      event.preventDefault();
      const linkElement = event.currentTarget as HTMLAnchorElement;
      setTargetURL(new URL(linkElement.href).pathname);
      setShowAlertModal(true);
    }
  }
  const leaveVia = (button: React.RefObject<HTMLButtonElement>) => {
    if (button.current) {
      button.current.click();
      setShowAlertModal(false);
      if (targetURL) navigate(targetURL);
    }
  };
  const linkVariants = {
    hidden: { opacity: 0, x: -50 },
    visible: { opacity: 1, x: 0 },
  };
  return (
    <div>
      <div className="navbar navbar-expand navbar-light sticky-top left-navbar bg-gray-25 dark:bg-[#0B0219] sidebar fixed top-0 h-full flex flex-col p-[12px] justify-start items-center transition-all z-[49] wired overflow-y-auto overflow-x-hidden">
        <div className="brand-image block mt-5 mb-8 mx-0 w-full text-center">
          <img alt="Silakka54 Configurator" src={SilakkaLogo} className="block mx-auto my-0 w-10 aspect-square align-top" />
        </div>
        <div className="navbar-nav flex flex-wrap h-[inherit] justify-between">
          <div className="topMenu w-full flex flex-col gap-0.5">
            <AnimatePresence mode="popLayout">
              {connected && pages.keymap && (
                <motion.div initial={linkVariants.hidden} animate={linkVariants.visible} exit={linkVariants.hidden}>
                  <Link
                    to="/editor"
                    onClick={linkHandler}
                    className={`list-link flex hover:no-underline ${loading ? "disabled pointer-events-none" : ""}`}
                  >
                    <NavigationButton
                      selected={currentPage === "/editor"}
                      buttonText={i18n.app.menu.editor}
                      icoSVG={<IconKeyboard2Stroke />}
                      disabled={loading}
                    />
                  </Link>
                </motion.div>
              )}
            </AnimatePresence>
            <AnimatePresence mode="popLayout">
              {connected &&
                pages.keymap &&
                DEVICE_PAGES.map(p => (
                  <motion.div key={p.to} initial={linkVariants.hidden} animate={linkVariants.visible} exit={linkVariants.hidden}>
                    <Link
                      to={p.to}
                      onClick={linkHandler}
                      className={`list-link flex hover:no-underline ${loading ? "disabled pointer-events-none" : ""}`}
                    >
                      <NavigationButton selected={currentPage === p.to} buttonText={p.text} icoSVG={p.icon} disabled={loading} />
                    </Link>
                  </motion.div>
                ))}
            </AnimatePresence>
            <Link
              to="/device-manager"
              onClick={linkHandler}
              className={`list-link flex hover:no-underline ${loading ? "disabled pointer-events-none" : ""}`}
            >
              <NavigationButton
                selected={currentPage === "/device-manager"}
                showNotif={false}
                buttonText={i18n.deviceManager.title}
                icoSVG={<IconHome />}
                disabled={false}
              />
            </Link>
            <Link
              to="/firmware"
              onClick={linkHandler}
              className={`list-link flex hover:no-underline ${loading ? "disabled pointer-events-none" : ""}`}
            >
              <NavigationButton
                selected={currentPage === "/firmware"}
                showNotif={false}
                buttonText="Firmware"
                icoSVG={<IconNavFirmware />}
                disabled={false}
              />
            </Link>
          </div>
          <div className="bottomMenu w-full flex flex-col mt-auto">
            <Link
              to="/preferences"
              onClick={linkHandler}
              className={`list-link flex hover:no-underline ${loading ? "disabled pointer-events-none" : ""}`}
            >
              <NavigationButton
                selected={currentPage === "/preferences"}
                buttonText={i18n.app.menu.preferences}
                icoSVG={<IconPreferences size="lg" />}
                disabled={loading}
              />
            </Link>
          </div>
        </div>
      </div>

      <Dialog open={showAlertModal} onOpenChange={() => setShowAlertModal(false)}>
        <DialogContent className="max-w-96">
          <DialogHeader>
            <DialogTitle>{i18n.errors.alertUnsavedTitle}</DialogTitle>
          </DialogHeader>
          <div className="px-6 pb-0 -mb-4 mt-2">
            <p className="text-ssm text-gray-400 dark:text-gray-50 mb-0.5">{i18n.errors.alertUnsavedDescription1}</p>
            <p className="text-ssm text-gray-400 dark:text-gray-50">{i18n.errors.alertUnsavedDescription2}</p>
          </div>
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => leaveVia(discardChangesButtonRef)}>
              {i18n.general.discard} {i18n.general.changes}
            </Button>
            <Button variant="secondary" size="sm" onClick={() => leaveVia(saveButtonRef)}>
              {i18n.general.save} {i18n.general.changes}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default NavigationMenu;
