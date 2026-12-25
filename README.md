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

- Edit all 8 layers of all 54 keys.
- Letters, symbols, shortcuts (Ctrl+C, AltGr+E ...), layer keys (hold, toggle, move to), one-shot keys, media and mouse keys.
- Tap/hold keys: a modifier or a layer when held, a key when tapped (QMK's `MT()` and `LT()`).
- QMK keys: Bootloader, Reboot, Clear EEPROM, Caps Word, Layer lock, Repeat key, Grave escape.
- Key labels follow your computer's keyboard layout (Settings > Key Layout).

Vial macros, tap dance and combos show on the keys that use them, but are edited in [Vial](https://get.vial.today/) for now.

## Run it locally

Needs Node 22 and yarn 1.

```sh
yarn install
yarn start        # http://localhost:3000
```

`yarn build` writes a static site to `dist-web/`, ready for any static host (GitHub Pages, Netlify ...). Browsers only allow WebHID on `https://` pages and on `localhost`.

Checks: `yarn typeCheck`, `yarn lint`, `yarn test`.

## Deploy to GitHub Pages

`.github/workflows/deploy.yml` tests, builds and publishes the site on every push to `main`.

1. Create an empty repository on GitHub and push this folder to it.
2. In the repository, go to **Settings > Pages** and set **Source** to **GitHub Actions**.
3. Push to `main` (or run the workflow from the **Actions** tab). The site appears at `https://<user>.github.io/<repository>/`.

## How it works

Bazecor's editors speak Kaleidoscope's Focus protocol (`keymap.custom ...`). `src/api/via/ViaKeyboard.ts` answers those commands over VIA's raw HID protocol, and `src/api/via/keycodes.ts` translates keycodes between QMK and Kaleidoscope. QMK keys with no Bazecor equivalent keep their value, so a key you don't touch is never rewritten. Saving only writes the keys that changed.

The board drawing (`src/api/hardware-silakka54`) is generated from the firmware's Vial layout. The desktop-only parts of Bazecor are replaced by browser stand-ins in `src/web/shims`.

## License

GPL-3.0, like Bazecor: see [COPYING](COPYING). Bazecor is copyright DygmaLab SE and Keyboardio, Inc. The Silakka54 photo is from the Silakka54 repository (MIT, Squalius-cephalus).
