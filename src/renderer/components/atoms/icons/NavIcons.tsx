import * as React from "react";

/* 42px navigation icons, drawn in the stroke weight of the other menu icons. */
const Nav = ({ children }: { children: React.ReactNode }) => (
  <svg
    width={42}
    height={42}
    viewBox="0 0 42 42"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    {children}
  </svg>
);

/* A key tapped twice: two ripples over a keycap */
export const IconNavTapDance = () => (
  <Nav>
    <rect x="12" y="20" width="18" height="13" rx="2" />
    <path d="M16 15a7 7 0 0 1 10 0M13 11a11.5 11.5 0 0 1 16 0" />
  </Nav>
);

/* Two keys joined into one result */
export const IconNavCombos = () => (
  <Nav>
    <rect x="7" y="9" width="11" height="10" rx="2" />
    <rect x="24" y="9" width="11" height="10" rx="2" />
    <path d="M12.5 19v4c0 2 1.5 3 3.5 3h10c2 0 3.5-1 3.5-3v-4M21 26v4" />
    <rect x="15" y="30" width="12" height="5" rx="2" />
  </Nav>
);

/* A modifier and a key, swapped for another key: key overrides */
export const IconNavKeyOverride = () => (
  <Nav>
    <rect x="6" y="8" width="12" height="10" rx="2" />
    <path d="M12 11v4M10 13h4" />
    <rect x="24" y="8" width="12" height="10" rx="2" />
    <path d="M12 22v4c0 2 1.5 3.5 3.5 3.5H24" />
    <path d="m21 26.5 3 3-3 3" />
    <rect x="26" y="25" width="10" height="9" rx="2" />
  </Nav>
);

/* A chip with an arrow down into it: firmware update */
export const IconNavFirmware = () => (
  <Nav>
    <rect x="11" y="17" width="20" height="17" rx="2" />
    <path d="M15 34v3M21 34v3M27 34v3M15 14v3M27 14v3" />
    <path d="M21 5v14M16.5 14.5 21 19l4.5-4.5" />
  </Nav>
);

/* Sliders: QMK settings */
export const IconNavTuning = () => (
  <Nav>
    <path d="M9 13h24M9 21h24M9 29h24" />
    <circle cx="16" cy="13" r="3" fill="currentColor" />
    <circle cx="27" cy="21" r="3" fill="currentColor" />
    <circle cx="19" cy="29" r="3" fill="currentColor" />
  </Nav>
);

/* A box with an arrow in and out: backup */
export const IconNavBackup = () => (
  <Nav>
    <path d="M9 22v9a2 2 0 0 0 2 2h20a2 2 0 0 0 2-2v-9" />
    <path d="M21 8v16M15 18l6 6 6-6" />
  </Nav>
);
