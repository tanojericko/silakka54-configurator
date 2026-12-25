import React from "react";

import Heading from "@Renderer/components/atoms/Heading";
import { IconRefresh } from "@Renderer/components/atoms/icons";
import { Button } from "@Renderer/components/atoms/Button";

import { i18n } from "@Renderer/i18n";

interface CardAddDeviceProps {
  scanDevices: () => void;
  devicesNumber: number;
  animationLoadingDevice: boolean;
}

const CardAddDevice = React.forwardRef<HTMLDivElement, CardAddDeviceProps>(
  ({ scanDevices, devicesNumber, animationLoadingDevice }, ref) => (
    <div
      ref={ref}
      className="card-device card-filter-on card-all select-none flex flex-col h-full relative p-0 rounded-[24px] border-2 border-solid border-gray-50 bg-gray-25/50 dark:border-gray-700 dark:bg-gray-700/50 overflow-hidden"
    >
      <div className="card-header relative bg-transparent border-none pt-6 px-6 min-h-min h-full flex flex-col justify-between gap-4">
        <div className="card-header-wrapper flex flex-col">
          <Heading headingLevel={3} renderAs="h3">
            Add keyboard
          </Heading>
          <p className="text-gray-600 dark:text-gray-300 text-base font-semibold tracking-tight pt-2 pb-4">
            Plug in the half with the USB cable, then scan
          </p>
        </div>
        <div className="devices-buttons-group flex flex-col items-center justify-center gap-2 mt-6 pb-6 [&_button]:min-w-full">
          <Button
            variant={`${devicesNumber > 0 ? "supportive" : "primaryIcon"}`}
            size="md"
            icon={<IconRefresh />}
            onClick={scanDevices}
            className={`${animationLoadingDevice ? "[&_.buttonIcon]:animate-spin-fast" : ""}`}
          >
            <div className="button-content">
              <Heading
                headingLevel={4}
                className={`text-[1.125rem] ${devicesNumber > 0 ? "" : "text-gray-25 dark:text-gray-25"}`}
              >
                {i18n.deviceManager.scanDevices}
              </Heading>
              <p className={`${devicesNumber > 0 ? "" : "!text-gray-25 !dark:text-gray-25"}`}>
                {i18n.deviceManager.checkForDevices}
              </p>
            </div>
          </Button>
        </div>
      </div>
    </div>
  ),
);

export default CardAddDevice;
