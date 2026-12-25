import React from "react";
import SilakkaLogo from "@Assets/silakka-logo.svg";

interface LogoLoaderProps {
  width?: string;
  warning?: boolean;
  error?: boolean;
  paused?: boolean;
  centered?: boolean;
  firmwareLoader?: boolean;
}

/* Loading indicator: the Silakka54 herring, pulsing while the keyboard is read. */
const LogoLoader = ({
  width = "52px",
  warning = false,
  error = false,
  paused = false,
  centered = false,
  firmwareLoader = false,
}: LogoLoaderProps) => (
  <div
    className={`${centered ? "w-full h-full flex justify-center items-center" : ""} ${
      firmwareLoader ? "w-full max-w-[960px] mx-auto my-auto" : ""
    }`}
  >
    <div
      className={`loader-container block my-0 mx-auto text-center ${warning ? "loader-warning" : ""} ${error ? "loader-error" : ""} ${
        paused ? "paused" : "running"
      }`}
      style={{ width }}
      role="status"
      aria-label="Loading"
    >
      <img
        src={SilakkaLogo}
        alt=""
        className={`block w-full max-w-full ${paused ? "" : "animate-pulse motion-reduce:animate-none"} ${
          error ? "grayscale" : ""
        }`}
      />
    </div>
  </div>
);

export default LogoLoader;
