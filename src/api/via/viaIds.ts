/* USB ids of the QMK keyboards Bazecor drives through VIA. Kept apart from
 * the hardware definitions so the main process can use them without pulling
 * in the keyboard drawings. */
export const VIA_USB_IDS: Array<{ vendorId: number; productId: number }> = [
  { vendorId: 0xfeed, productId: 0x1212 }, // Silakka54
];

export const isViaUsbId = (vendorId: number, productId: number) =>
  VIA_USB_IDS.some(id => id.vendorId === vendorId && id.productId === productId);
