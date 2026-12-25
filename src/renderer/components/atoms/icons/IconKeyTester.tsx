import * as React from "react";

/* Navigation icon for the Key Tester: a keycap being pressed, with motion lines. */
function IconKeyTester() {
  return (
    <svg width={42} height={42} viewBox="0 0 42 42" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M11 20a2 2 0 012-2h16a2 2 0 012 2v10a2 2 0 01-2 2H13a2 2 0 01-2-2V20zm18 0H13v10h16V20zM7 34h28v2H7v-2zM20 6h2v6h-2V6zm-7.6 1.9l1.4-1.4 3.5 3.5-1.4 1.4-3.5-3.5zm15.6-1.4l1.4 1.4-3.5 3.5-1.4-1.4 3.5-3.5zM17 23h8v2h-8v-2z"
        fill="currentColor"
      />
    </svg>
  );
}

export default IconKeyTester;
