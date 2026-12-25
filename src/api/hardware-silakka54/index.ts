/* bazecor-hardware-silakka54 -- Bazecor support for the Silakka54
 *
 * Silakka54: a 54-key column-staggered split keyboard with an RP2040-Zero in
 * each half, running QMK with Vial (https://github.com/Squalius-cephalus/silakka54).
 * Bazecor drives it through VIA's raw HID protocol (see src/api/via); only the
 * half plugged into the computer is seen, and it carries the whole keymap.
 */
import { ViaDeviceType } from "../via/ViaKeyboard";
import { VIA_USB_IDS } from "../via/viaIds";
import KeymapSilakka54 from "./components/Keymap";
import { COLUMNS, GRID_TO_MATRIX, LEFT_LEDS, MATRIX_COLS, MATRIX_ROWS, RIGHT_LEDS, ROWS } from "./layout";

const aRange = (from: number, to: number) => Array.from({ length: to - from }, (_, i) => from + i);

const Silakka54: ViaDeviceType = {
  info: {
    vendor: "Squalius-cephalus",
    product: "Silakka54",
    keyboardType: "wired",
    displayName: "Silakka54",
    urls: [
      {
        name: "Homepage",
        url: "https://github.com/Squalius-cephalus/silakka54",
      },
    ],
  },
  usb: VIA_USB_IDS[0],
  keyboard: {
    rows: ROWS,
    columns: COLUMNS,
    left: aRange(0, ROWS).map(r => aRange(r * COLUMNS, r * COLUMNS + 6)),
    right: aRange(0, ROWS).map(r => aRange(r * COLUMNS + 6, (r + 1) * COLUMNS)),
    ledsLeft: LEFT_LEDS,
    ledsRight: RIGHT_LEDS,
  },
  keyboardUnderglow: {
    rows: 0,
    columns: 0,
    ledsLeft: [],
    ledsRight: [],
  },
  RGBWMode: false,
  hasRF: false,
  sides: 2,
  components: {
    keymap: KeymapSilakka54,
  },
  via: {
    matrixRows: MATRIX_ROWS,
    matrixCols: MATRIX_COLS,
    gridToMatrix: GRID_TO_MATRIX,
  },
  instructions: {
    en: {
      updateInstructions:
        "The Silakka54 runs QMK/Vial firmware, which Bazecor does not flash. To update it, hold BOOT while plugging in each half (or press a QK_BOOT key) and copy the .uf2 file for that half onto the RPI-RP2 drive.",
    },
  },
  isDeviceSupported: async () => true,
};

export default Silakka54;
