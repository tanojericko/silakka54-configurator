# Silakka54 Configurator

A web configurator for the [Silakka54](https://github.com/Squalius-cephalus/silakka54) split keyboard running QMK with Vial. Change keys and layers in the browser and they are saved to the keyboard straight away. Nothing to install and no firmware to compile.

It is built on [Bazecor](https://github.com/Dygmalab/Bazecor), the configurator of Dygma's keyboards, and keeps its interface. It is not made by or affiliated with Dygma.

## Use it

You need Chrome, Edge or another Chromium browser: they have WebHID, which the page uses to talk to the keyboard.

1. Plug in the half with the USB cable (the other half is connected through the TRRS cable).
2. Open the configurator and click **Scan keyboards**. The browser asks which device to allow: pick **silakka54**. It is remembered after the first time.
3. Click **Configure**, pick a key on the board, choose what it does, and click **Save changes**.

The half with the USB cable holds the keymap of both halves. Plug in the same half every time: the other half keeps its own, separate keymap.

## What it can do

- **Layout Editor:** all 8 layers of all 54 keys. Letters, symbols, shortcuts (Ctrl+C, AltGr+E ...), layer keys (hold, toggle, move to), one-shot keys, media and mouse keys, tap/hold keys (a modifier or a layer when held, a key when tapped), and QMK keys: Bootloader, Reboot, Caps Word, Layer lock, Repeat key, your macros and tap dances. Key labels follow your computer's keyboard layout (Settings > Key Layout).
- **Macros:** type text, tap, press or release keys, wait. Vial only saves macros once you hold ESC and 1 for a few seconds to unlock it.
- **Tap Dance:** one key, four actions: tap, hold, double tap, tap then hold.
- **Combos:** press up to four keys together to get another key.
- **Key Overrides:** hold modifiers and press a key to send a different one, like Shift + Backspace for Delete. Pick the layers it works on and when it activates.
- **QMK Settings:** tapping term, permissive hold, chordal hold, combo time out, one-shot keys, Auto Shift and more, as your firmware offers them.
- **Key Tester:** press each key and watch it light up, on both halves. Handy for checking switches, solder joints and the TRRS cable. Also asks for the ESC + 1 unlock, and locks the keyboard again when you leave.
- **Print keymap:** a cheat sheet of every layer, to print or save as PDF (Layout Editor, layer menu).
- **Firmware:** step-by-step update of each half with a `.uf2` file, and a button that restarts the half on USB into update mode.
- **Backup:** save everything to a .vil file and restore it. Vial reads these files too, and this app reads Vial's.
- **Reset:** Reset keymap to default (Layout Editor, layer menu) puts the keys back to your firmware's layout and keeps macros, tap dances, combos and settings. Reset everything (Backup page) puts the whole keyboard back to how the firmware ships.
- **Works offline:** install it from the browser's address bar (Install app) and it opens without a connection.

## How it works

Bazecor's editors speak Kaleidoscope's Focus protocol (`keymap.custom ...`). `src/api/via/ViaKeyboard.ts` answers those commands over VIA's raw HID protocol, and `src/api/via/keycodes.ts` translates keycodes between QMK and Kaleidoscope. QMK keys with no Bazecor equivalent keep their value, so a key you don't touch is never rewritten. Saving only writes the keys that changed.

The board drawing (`src/api/hardware-silakka54`) is generated from the firmware's Vial layout. The desktop-only parts of Bazecor are replaced by browser stand-ins in `src/web/shims`.

## License

GPL-3.0, like Bazecor: see [COPYING](COPYING). Bazecor is copyright DygmaLab SE and Keyboardio, Inc. The Silakka54 photo is from the Silakka54 repository (MIT, Squalius-cephalus).
