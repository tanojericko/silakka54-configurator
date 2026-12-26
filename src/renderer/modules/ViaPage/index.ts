/* Helpers shared by the pages that edit a Vial keyboard directly. */
import { useEffect } from "react";
import { useDevice } from "@Renderer/DeviceContext";
import type ViaKeyboard from "../../../api/via/ViaKeyboard";

/** Props App gives every editing page, for the navigation's "unsaved changes" prompt. */
export type EditPageProps = {
  startContext: () => void;
  cancelContext: () => void;
  saveButtonRef?: React.RefObject<HTMLButtonElement>;
  discardChangesButtonRef?: React.RefObject<HTMLButtonElement>;
};

/** The connected keyboard and its VIA connection. */
export const useVia = () => {
  const { state } = useDevice();
  const device = state.currentDevice;
  return { device, via: device?.port as ViaKeyboard | undefined };
};

/** Tells App whether the page has unsaved changes. */
export const useUnsaved = (dirty: boolean, { startContext, cancelContext }: EditPageProps) => {
  useEffect(() => {
    if (dirty) startContext();
    else cancelContext();
  }, [dirty, startContext, cancelContext]);
  useEffect(() => () => cancelContext(), [cancelContext]);
};
