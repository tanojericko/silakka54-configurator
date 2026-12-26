/* eslint-disable no-bitwise */
/* QMK keycode names, as Vial writes them in .vil files (keycodes_v6 of
 * vial-gui, GPL-2.0-or-later), and a reader for the expressions Vial accepts:
 * KC_A, LCTL(KC_C), LT1(KC_SPACE), LT(1, KC_SPC), MO(2), OSM(MOD_LCTL|MOD_LSFT),
 * 0x7C00 ...
 *
 * keycodeName() gives the canonical name Vial would write; parseKeycode()
 * reads canonical names, the aliases Vial accepts (KC_SPC, KC_BSPC ...),
 * wrapper expressions, and numbers. */

/* Canonical names in Vial's order: the first name for a value wins when writing. */
const CANONICAL: Array<[string, number]> = [
  ["KC_NO", 0x00],
  ["KC_TRNS", 0x01],
  ["KC_A", 0x04],
  ["KC_B", 0x05],
  ["KC_C", 0x06],
  ["KC_D", 0x07],
  ["KC_E", 0x08],
  ["KC_F", 0x09],
  ["KC_G", 0x0a],
  ["KC_H", 0x0b],
  ["KC_I", 0x0c],
  ["KC_J", 0x0d],
  ["KC_K", 0x0e],
  ["KC_L", 0x0f],
  ["KC_M", 0x10],
  ["KC_N", 0x11],
  ["KC_O", 0x12],
  ["KC_P", 0x13],
  ["KC_Q", 0x14],
  ["KC_R", 0x15],
  ["KC_S", 0x16],
  ["KC_T", 0x17],
  ["KC_U", 0x18],
  ["KC_V", 0x19],
  ["KC_W", 0x1a],
  ["KC_X", 0x1b],
  ["KC_Y", 0x1c],
  ["KC_Z", 0x1d],
  ["KC_1", 0x1e],
  ["KC_2", 0x1f],
  ["KC_3", 0x20],
  ["KC_4", 0x21],
  ["KC_5", 0x22],
  ["KC_6", 0x23],
  ["KC_7", 0x24],
  ["KC_8", 0x25],
  ["KC_9", 0x26],
  ["KC_0", 0x27],
  ["KC_ENTER", 0x28],
  ["KC_ESCAPE", 0x29],
  ["KC_BSPACE", 0x2a],
  ["KC_TAB", 0x2b],
  ["KC_SPACE", 0x2c],
  ["KC_MINUS", 0x2d],
  ["KC_EQUAL", 0x2e],
  ["KC_LBRACKET", 0x2f],
  ["KC_RBRACKET", 0x30],
  ["KC_BSLASH", 0x31],
  ["KC_NONUS_HASH", 0x32],
  ["KC_SCOLON", 0x33],
  ["KC_QUOTE", 0x34],
  ["KC_GRAVE", 0x35],
  ["KC_COMMA", 0x36],
  ["KC_DOT", 0x37],
  ["KC_SLASH", 0x38],
  ["KC_CAPSLOCK", 0x39],
  ["KC_F1", 0x3a],
  ["KC_F2", 0x3b],
  ["KC_F3", 0x3c],
  ["KC_F4", 0x3d],
  ["KC_F5", 0x3e],
  ["KC_F6", 0x3f],
  ["KC_F7", 0x40],
  ["KC_F8", 0x41],
  ["KC_F9", 0x42],
  ["KC_F10", 0x43],
  ["KC_F11", 0x44],
  ["KC_F12", 0x45],
  ["KC_PSCREEN", 0x46],
  ["KC_SCROLLLOCK", 0x47],
  ["KC_PAUSE", 0x48],
  ["KC_INSERT", 0x49],
  ["KC_HOME", 0x4a],
  ["KC_PGUP", 0x4b],
  ["KC_DELETE", 0x4c],
  ["KC_END", 0x4d],
  ["KC_PGDOWN", 0x4e],
  ["KC_RIGHT", 0x4f],
  ["KC_LEFT", 0x50],
  ["KC_DOWN", 0x51],
  ["KC_UP", 0x52],
  ["KC_NUMLOCK", 0x53],
  ["KC_KP_SLASH", 0x54],
  ["KC_KP_ASTERISK", 0x55],
  ["KC_KP_MINUS", 0x56],
  ["KC_KP_PLUS", 0x57],
  ["KC_KP_ENTER", 0x58],
  ["KC_KP_1", 0x59],
  ["KC_KP_2", 0x5a],
  ["KC_KP_3", 0x5b],
  ["KC_KP_4", 0x5c],
  ["KC_KP_5", 0x5d],
  ["KC_KP_6", 0x5e],
  ["KC_KP_7", 0x5f],
  ["KC_KP_8", 0x60],
  ["KC_KP_9", 0x61],
  ["KC_KP_0", 0x62],
  ["KC_KP_DOT", 0x63],
  ["KC_NONUS_BSLASH", 0x64],
  ["KC_APPLICATION", 0x65],
  ["KC_KP_EQUAL", 0x67],
  ["KC_F13", 0x68],
  ["KC_F14", 0x69],
  ["KC_F15", 0x6a],
  ["KC_F16", 0x6b],
  ["KC_F17", 0x6c],
  ["KC_F18", 0x6d],
  ["KC_F19", 0x6e],
  ["KC_F20", 0x6f],
  ["KC_F21", 0x70],
  ["KC_F22", 0x71],
  ["KC_F23", 0x72],
  ["KC_F24", 0x73],
  ["KC_EXEC", 0x74],
  ["KC_HELP", 0x75],
  ["KC_SLCT", 0x77],
  ["KC_STOP", 0x78],
  ["KC_AGIN", 0x79],
  ["KC_UNDO", 0x7a],
  ["KC_CUT", 0x7b],
  ["KC_COPY", 0x7c],
  ["KC_PSTE", 0x7d],
  ["KC_FIND", 0x7e],
  ["KC__VOLUP", 0x80],
  ["KC__VOLDOWN", 0x81],
  ["KC_LCAP", 0x82],
  ["KC_LNUM", 0x83],
  ["KC_LSCR", 0x84],
  ["KC_KP_COMMA", 0x85],
  ["KC_RO", 0x87],
  ["KC_KANA", 0x88],
  ["KC_JYEN", 0x89],
  ["KC_HENK", 0x8a],
  ["KC_MHEN", 0x8b],
  ["KC_LANG1", 0x90],
  ["KC_LANG2", 0x91],
  ["KC_PWR", 0xa5],
  ["KC_SLEP", 0xa6],
  ["KC_WAKE", 0xa7],
  ["KC_MUTE", 0xa8],
  ["KC_VOLU", 0xa9],
  ["KC_VOLD", 0xaa],
  ["KC_MNXT", 0xab],
  ["KC_MPRV", 0xac],
  ["KC_MSTP", 0xad],
  ["KC_MPLY", 0xae],
  ["KC_MSEL", 0xaf],
  ["KC_EJCT", 0xb0],
  ["KC_MAIL", 0xb1],
  ["KC_CALC", 0xb2],
  ["KC_MYCM", 0xb3],
  ["KC_WSCH", 0xb4],
  ["KC_WHOM", 0xb5],
  ["KC_WBAK", 0xb6],
  ["KC_WFWD", 0xb7],
  ["KC_WSTP", 0xb8],
  ["KC_WREF", 0xb9],
  ["KC_WFAV", 0xba],
  ["KC_MFFD", 0xbb],
  ["KC_MRWD", 0xbc],
  ["KC_BRIU", 0xbd],
  ["KC_BRID", 0xbe],
  ["KC_MS_U", 0xcd],
  ["KC_MS_D", 0xce],
  ["KC_MS_L", 0xcf],
  ["KC_MS_R", 0xd0],
  ["KC_BTN1", 0xd1],
  ["KC_BTN2", 0xd2],
  ["KC_BTN3", 0xd3],
  ["KC_BTN4", 0xd4],
  ["KC_BTN5", 0xd5],
  ["KC_WH_U", 0xd9],
  ["KC_WH_D", 0xda],
  ["KC_WH_L", 0xdb],
  ["KC_WH_R", 0xdc],
  ["KC_ACL0", 0xdd],
  ["KC_ACL1", 0xde],
  ["KC_ACL2", 0xdf],
  ["KC_LCTRL", 0xe0],
  ["KC_LSHIFT", 0xe1],
  ["KC_LALT", 0xe2],
  ["KC_LGUI", 0xe3],
  ["KC_RCTRL", 0xe4],
  ["KC_RSHIFT", 0xe5],
  ["KC_RALT", 0xe6],
  ["KC_RGUI", 0xe7],
  ["KC_GESC", 0x7c16],
  ["KC_LCPO", 0x7c18],
  ["KC_RCPC", 0x7c19],
  ["KC_LSPO", 0x7c1a],
  ["KC_RSPC", 0x7c1b],
  ["KC_LAPO", 0x7c1c],
  ["KC_RAPC", 0x7c1d],
  ["KC_SFTENT", 0x7c1e],
  ["KC_ASDN", 0x7c10],
  ["KC_ASUP", 0x7c11],
  ["KC_ASRP", 0x7c12],
  ["KC_ASON", 0x7c13],
  ["KC_ASOFF", 0x7c14],
  ["KC_ASTG", 0x7c15],
  ["CMB_ON", 0x7c50],
  ["CMB_OFF", 0x7c51],
  ["CMB_TOG", 0x7c52],
  ["DYN_REC_START1", 0x7c53],
  ["DYN_REC_START2", 0x7c54],
  ["DYN_REC_STOP", 0x7c55],
  ["DYN_MACRO_PLAY1", 0x7c56],
  ["DYN_MACRO_PLAY2", 0x7c57],
  ["QK_BOOT", 0x7c00],
  ["QK_REBOOT", 0x7c01],
  ["QK_CLEAR_EEPROM", 0x7c03],
  ["QK_CAPS_WORD_TOGGLE", 0x7c73],
  ["FN_MO13", 0x7c77],
  ["FN_MO23", 0x7c78],
  ["QK_REPEAT_KEY", 0x7c79],
  ["QK_ALT_REPEAT_KEY", 0x7c7a],
  ["QK_LAYER_LOCK", 0x7c7b],
  ["MAGIC_SWAP_CONTROL_CAPSLOCK", 0x7000],
  ["MAGIC_UNSWAP_CONTROL_CAPSLOCK", 0x7001],
  ["MAGIC_UNCAPSLOCK_TO_CONTROL", 0x7003],
  ["MAGIC_CAPSLOCK_TO_CONTROL", 0x7004],
  ["MAGIC_SWAP_LALT_LGUI", 0x7005],
  ["MAGIC_UNSWAP_LALT_LGUI", 0x7006],
  ["MAGIC_SWAP_RALT_RGUI", 0x7007],
  ["MAGIC_UNSWAP_RALT_RGUI", 0x7008],
  ["MAGIC_UNNO_GUI", 0x7009],
  ["MAGIC_NO_GUI", 0x700a],
  ["MAGIC_TOGGLE_GUI", 0x700b],
  ["MAGIC_SWAP_GRAVE_ESC", 0x700c],
  ["MAGIC_UNSWAP_GRAVE_ESC", 0x700d],
  ["MAGIC_SWAP_BACKSLASH_BACKSPACE", 0x700e],
  ["MAGIC_UNSWAP_BACKSLASH_BACKSPACE", 0x700f],
  ["MAGIC_HOST_NKRO", 0x7011],
  ["MAGIC_UNHOST_NKRO", 0x7012],
  ["MAGIC_TOGGLE_NKRO", 0x7013],
  ["MAGIC_SWAP_ALT_GUI", 0x7014],
  ["MAGIC_UNSWAP_ALT_GUI", 0x7015],
  ["MAGIC_TOGGLE_ALT_GUI", 0x7016],
  ["MAGIC_SWAP_LCTL_LGUI", 0x7017],
  ["MAGIC_UNSWAP_LCTL_LGUI", 0x7018],
  ["MAGIC_SWAP_RCTL_RGUI", 0x7019],
  ["MAGIC_UNSWAP_RCTL_RGUI", 0x701a],
  ["MAGIC_SWAP_CTL_GUI", 0x701b],
  ["MAGIC_UNSWAP_CTL_GUI", 0x701c],
  ["MAGIC_TOGGLE_CTL_GUI", 0x701d],
  ["MAGIC_EE_HANDS_LEFT", 0x701e],
  ["MAGIC_EE_HANDS_RIGHT", 0x701f],
  ["AU_ON", 0x7480],
  ["AU_OFF", 0x7481],
  ["AU_TOG", 0x7482],
  ["CLICKY_TOGGLE", 0x748a],
  ["CLICKY_UP", 0x748d],
  ["CLICKY_DOWN", 0x748e],
  ["CLICKY_RESET", 0x748f],
  ["MU_ON", 0x7490],
  ["MU_OFF", 0x7491],
  ["MU_TOG", 0x7492],
  ["MU_MOD", 0x7493],
  ["BL_ON", 0x7800],
  ["BL_OFF", 0x7801],
  ["BL_TOGG", 0x7802],
  ["BL_DEC", 0x7803],
  ["BL_INC", 0x7804],
  ["BL_STEP", 0x7805],
  ["BL_BRTG", 0x7806],
  ["RGB_TOG", 0x7820],
  ["RGB_MOD", 0x7821],
  ["RGB_RMOD", 0x7822],
  ["RGB_HUI", 0x7823],
  ["RGB_HUD", 0x7824],
  ["RGB_SAI", 0x7825],
  ["RGB_SAD", 0x7826],
  ["RGB_VAI", 0x7827],
  ["RGB_VAD", 0x7828],
  ["RGB_SPI", 0x7829],
  ["RGB_SPD", 0x782a],
  ["RGB_M_P", 0x782b],
  ["RGB_M_B", 0x782c],
  ["RGB_M_R", 0x782d],
  ["RGB_M_SW", 0x782e],
  ["RGB_M_SN", 0x782f],
  ["RGB_M_K", 0x7830],
  ["RGB_M_X", 0x7831],
  ["RGB_M_G", 0x7832],
  ["RGB_M_T", 0x7833],
  ["RM_ON", 0x7840],
  ["RM_OFF", 0x7841],
  ["RM_TOGG", 0x7842],
  ["RM_NEXT", 0x7843],
  ["RM_PREV", 0x7844],
  ["RM_HUEU", 0x7845],
  ["RM_HUED", 0x7846],
  ["RM_SATU", 0x7847],
  ["RM_SATD", 0x7848],
  ["RM_VALU", 0x7849],
  ["RM_VALD", 0x784a],
  ["RM_SPDU", 0x784b],
  ["RM_SPDD", 0x784c],
  ["OSM(MOD_LCTL)", 0x52a1],
  ["OSM(MOD_LSFT)", 0x52a2],
  ["OSM(MOD_LCTL|MOD_LSFT)", 0x52a3],
  ["OSM(MOD_LALT)", 0x52a4],
  ["OSM(MOD_LCTL|MOD_LALT)", 0x52a5],
  ["OSM(MOD_LSFT|MOD_LALT)", 0x52a6],
  ["OSM(MOD_MEH)", 0x52a7],
  ["OSM(MOD_LGUI)", 0x52a8],
  ["OSM(MOD_LCTL|MOD_LGUI)", 0x52a9],
  ["OSM(MOD_LSFT|MOD_LGUI)", 0x52aa],
  ["OSM(MOD_LCTL|MOD_LSFT|MOD_LGUI)", 0x52ab],
  ["OSM(MOD_LALT|MOD_LGUI)", 0x52ac],
  ["OSM(MOD_LCTL|MOD_LALT|MOD_LGUI)", 0x52ad],
  ["OSM(MOD_LSFT|MOD_LALT|MOD_LGUI)", 0x52ae],
  ["OSM(MOD_HYPR)", 0x52af],
  ["OSM(MOD_RCTL)", 0x52b1],
  ["OSM(MOD_RSFT)", 0x52b2],
  ["OSM(MOD_RCTL|MOD_RSFT)", 0x52b3],
  ["OSM(MOD_RALT)", 0x52b4],
  ["OSM(MOD_RCTL|MOD_RALT)", 0x52b5],
  ["OSM(MOD_RSFT|MOD_RALT)", 0x52b6],
  ["OSM(MOD_RCTL|MOD_RSFT|MOD_RALT)", 0x52b7],
  ["OSM(MOD_RGUI)", 0x52b8],
  ["OSM(MOD_RCTL|MOD_RGUI)", 0x52b9],
  ["OSM(MOD_RSFT|MOD_RGUI)", 0x52ba],
  ["OSM(MOD_RCTL|MOD_RSFT|MOD_RGUI)", 0x52bb],
  ["OSM(MOD_RALT|MOD_RGUI)", 0x52bc],
  ["OSM(MOD_RCTL|MOD_RALT|MOD_RGUI)", 0x52bd],
  ["OSM(MOD_RSFT|MOD_RALT|MOD_RGUI)", 0x52be],
  ["OSM(MOD_RCTL|MOD_RSFT|MOD_RALT|MOD_RGUI)", 0x52bf],
];

/* Wrappers that take a key: "LCTL(kc)" -> 0x0100 | kc. Their values are Vial's "masked" set. */
const WRAPPERS: Array<[string, number]> = [
  ["ALL_T", 0x2f00],
  ["C_S_T", 0x2300],
  ["C_S", 0x300],
  ["HYPR", 0xf00],
  ["LALT_T", 0x2400],
  ["LALT", 0x400],
  ["LCA_T", 0x2500],
  ["LCA", 0x500],
  ["LAG_T", 0x2c00],
  ["LAG", 0xc00],
  ["LCAG_T", 0x2d00],
  ["LCAG", 0xd00],
  ["LCG_T", 0x2900],
  ["LCG", 0x900],
  ["LCTL_T", 0x2100],
  ["LCTL", 0x100],
  ["LGUI_T", 0x2800],
  ["LGUI", 0x800],
  ["LSA_T", 0x2600],
  ["LSA", 0x600],
  ["LSFT_T", 0x2200],
  ["LSFT", 0x200],
  ["MEH_T", 0x2700],
  ["MEH", 0x700],
  ["RALT_T", 0x3400],
  ["RALT", 0x1400],
  ["RCAG_T", 0x3d00],
  ["RCG_T", 0x3900],
  ["RCG", 0x1900],
  ["RCTL_T", 0x3100],
  ["RCTL", 0x1100],
  ["RGUI_T", 0x3800],
  ["RGUI", 0x1800],
  ["RSFT_T", 0x3200],
  ["RSFT", 0x1200],
  ["SGUI_T", 0x2a00],
  ["SGUI", 0xa00],
  ...Array.from({ length: 16 }, (_, l): [string, number] => [`LT${l}`, 0x4000 | (l << 8)]),
];
/* Aliases Vial accepts when reading (it never writes them) */
const WRAPPER_ALIASES: Array<[string, string]> = [
  ["CTL_T", "LCTL_T"],
  ["SFT_T", "LSFT_T"],
  ["ALT_T", "LALT_T"],
  ["GUI_T", "LGUI_T"],
  ["LOPT", "LALT"],
  ["LCMD", "LGUI"],
  ["LWIN", "LGUI"],
  ["ROPT", "RALT"],
  ["RCMD", "RGUI"],
  ["RWIN", "RGUI"],
  ["ALGR", "RALT"],
  ["LOPT_T", "LALT_T"],
  ["LCMD_T", "LGUI_T"],
  ["LWIN_T", "LGUI_T"],
  ["ROPT_T", "RALT_T"],
  ["ALGR_T", "RALT_T"],
  ["RCMD_T", "RGUI_T"],
  ["RWIN_T", "RGUI_T"],
  ["HYPR_T", "ALL_T"],
];
const ALIASES: Array<[string, string]> = [
  ["KC_TRANSPARENT", "KC_TRNS"],
  ["_______", "KC_TRNS"],
  ["XXXXXXX", "KC_NO"],
  ["KC_ENT", "KC_ENTER"],
  ["KC_ESC", "KC_ESCAPE"],
  ["KC_BSPC", "KC_BSPACE"],
  ["KC_BACKSPACE", "KC_BSPACE"],
  ["KC_SPC", "KC_SPACE"],
  ["KC_MINS", "KC_MINUS"],
  ["KC_EQL", "KC_EQUAL"],
  ["KC_LBRC", "KC_LBRACKET"],
  ["KC_LEFT_BRACKET", "KC_LBRACKET"],
  ["KC_RBRC", "KC_RBRACKET"],
  ["KC_RIGHT_BRACKET", "KC_RBRACKET"],
  ["KC_BSLS", "KC_BSLASH"],
  ["KC_BACKSLASH", "KC_BSLASH"],
  ["KC_SCLN", "KC_SCOLON"],
  ["KC_SEMICOLON", "KC_SCOLON"],
  ["KC_QUOT", "KC_QUOTE"],
  ["KC_GRV", "KC_GRAVE"],
  ["KC_ZKHK", "KC_GRAVE"],
  ["KC_COMM", "KC_COMMA"],
  ["KC_SLSH", "KC_SLASH"],
  ["KC_CLCK", "KC_CAPSLOCK"],
  ["KC_CAPS", "KC_CAPSLOCK"],
  ["KC_CAPS_LOCK", "KC_CAPSLOCK"],
  ["KC_APP", "KC_APPLICATION"],
  ["KC_LCTL", "KC_LCTRL"],
  ["KC_LEFT_CTRL", "KC_LCTRL"],
  ["KC_LSFT", "KC_LSHIFT"],
  ["KC_LEFT_SHIFT", "KC_LSHIFT"],
  ["KC_LOPT", "KC_LALT"],
  ["KC_LEFT_ALT", "KC_LALT"],
  ["KC_LCMD", "KC_LGUI"],
  ["KC_LWIN", "KC_LGUI"],
  ["KC_LEFT_GUI", "KC_LGUI"],
  ["KC_RCTL", "KC_RCTRL"],
  ["KC_RIGHT_CTRL", "KC_RCTRL"],
  ["KC_RSFT", "KC_RSHIFT"],
  ["KC_RIGHT_SHIFT", "KC_RSHIFT"],
  ["KC_ALGR", "KC_RALT"],
  ["KC_ROPT", "KC_RALT"],
  ["KC_RIGHT_ALT", "KC_RALT"],
  ["KC_RCMD", "KC_RGUI"],
  ["KC_RWIN", "KC_RGUI"],
  ["KC_RIGHT_GUI", "KC_RGUI"],
  ["KC_NLCK", "KC_NUMLOCK"],
  ["KC_NUM", "KC_NUMLOCK"],
  ["KC_PSLS", "KC_KP_SLASH"],
  ["KC_PAST", "KC_KP_ASTERISK"],
  ["KC_PMNS", "KC_KP_MINUS"],
  ["KC_PPLS", "KC_KP_PLUS"],
  ["KC_PENT", "KC_KP_ENTER"],
  ["KC_P1", "KC_KP_1"],
  ["KC_P2", "KC_KP_2"],
  ["KC_P3", "KC_KP_3"],
  ["KC_P4", "KC_KP_4"],
  ["KC_P5", "KC_KP_5"],
  ["KC_P6", "KC_KP_6"],
  ["KC_P7", "KC_KP_7"],
  ["KC_P8", "KC_KP_8"],
  ["KC_P9", "KC_KP_9"],
  ["KC_P0", "KC_KP_0"],
  ["KC_PDOT", "KC_KP_DOT"],
  ["KC_PEQL", "KC_KP_EQUAL"],
  ["KC_PCMM", "KC_KP_COMMA"],
  ["KC_PSCR", "KC_PSCREEN"],
  ["KC_SLCK", "KC_SCROLLLOCK"],
  ["KC_SCRL", "KC_SCROLLLOCK"],
  ["KC_BRMD", "KC_SCROLLLOCK"],
  ["KC_PAUS", "KC_PAUSE"],
  ["KC_BRK", "KC_PAUSE"],
  ["KC_BRMU", "KC_PAUSE"],
  ["KC_INS", "KC_INSERT"],
  ["KC_DEL", "KC_DELETE"],
  ["KC_PGDN", "KC_PGDOWN"],
  ["KC_PAGE_UP", "KC_PGUP"],
  ["KC_PAGE_DOWN", "KC_PGDOWN"],
  ["KC_RGHT", "KC_RIGHT"],
  ["KC_NUHS", "KC_NONUS_HASH"],
  ["KC_NUBS", "KC_NONUS_BSLASH"],
  ["KC_INT1", "KC_RO"],
  ["KC_INT2", "KC_KANA"],
  ["KC_INT3", "KC_JYEN"],
  ["KC_INT4", "KC_HENK"],
  ["KC_INT5", "KC_MHEN"],
  ["KC_HAEN", "KC_LANG1"],
  ["KC_HANJ", "KC_LANG2"],
  ["KC_SYSTEM_POWER", "KC_PWR"],
  ["KC_SYSTEM_SLEEP", "KC_SLEP"],
  ["KC_SYSTEM_WAKE", "KC_WAKE"],
  ["KC_EXECUTE", "KC_EXEC"],
  ["KC_SELECT", "KC_SLCT"],
  ["KC_AGAIN", "KC_AGIN"],
  ["KC_PASTE", "KC_PSTE"],
  ["KC_CALCULATOR", "KC_CALC"],
  ["KC_MEDIA_SELECT", "KC_MSEL"],
  ["KC_MY_COMPUTER", "KC_MYCM"],
  ["KC_WWW_SEARCH", "KC_WSCH"],
  ["KC_WWW_HOME", "KC_WHOM"],
  ["KC_WWW_BACK", "KC_WBAK"],
  ["KC_WWW_FORWARD", "KC_WFWD"],
  ["KC_WWW_STOP", "KC_WSTP"],
  ["KC_WWW_REFRESH", "KC_WREF"],
  ["KC_WWW_FAVORITES", "KC_WFAV"],
  ["KC_BRIGHTNESS_UP", "KC_BRIU"],
  ["KC_BRIGHTNESS_DOWN", "KC_BRID"],
  ["KC_MEDIA_PREV_TRACK", "KC_MPRV"],
  ["KC_MEDIA_NEXT_TRACK", "KC_MNXT"],
  ["KC_AUDIO_MUTE", "KC_MUTE"],
  ["KC_AUDIO_VOL_DOWN", "KC_VOLD"],
  ["KC_AUDIO_VOL_UP", "KC_VOLU"],
  ["KC_MEDIA_STOP", "KC_MSTP"],
  ["KC_MEDIA_PLAY_PAUSE", "KC_MPLY"],
  ["KC_MEDIA_REWIND", "KC_MRWD"],
  ["KC_MEDIA_FAST_FORWARD", "KC_MFFD"],
  ["KC_MEDIA_EJECT", "KC_EJCT"],
  ["KC_MS_UP", "KC_MS_U"],
  ["KC_MS_DOWN", "KC_MS_D"],
  ["KC_MS_LEFT", "KC_MS_L"],
  ["KC_MS_RIGHT", "KC_MS_R"],
  ["KC_MS_BTN1", "KC_BTN1"],
  ["KC_MS_BTN2", "KC_BTN2"],
  ["KC_MS_BTN3", "KC_BTN3"],
  ["KC_MS_BTN4", "KC_BTN4"],
  ["KC_MS_BTN5", "KC_BTN5"],
  ["KC_MS_WH_UP", "KC_WH_U"],
  ["KC_MS_WH_DOWN", "KC_WH_D"],
  ["KC_MS_WH_LEFT", "KC_WH_L"],
  ["KC_MS_WH_RIGHT", "KC_WH_R"],
  ["KC_MS_ACCEL0", "KC_ACL0"],
  ["KC_MS_ACCEL1", "KC_ACL1"],
  ["KC_MS_ACCEL2", "KC_ACL2"],
  ["KC_LOCKING_CAPS", "KC_LCAP"],
  ["KC_LOCKING_NUM", "KC_LNUM"],
  ["KC_LOCKING_SCROLL", "KC_LSCR"],
  ["CW_TOGG", "QK_CAPS_WORD_TOGGLE"],
  ["QK_REP", "QK_REPEAT_KEY"],
  ["QK_AREP", "QK_ALT_REPEAT_KEY"],
  ["QK_LLCK", "QK_LAYER_LOCK"],
  ["QK_RBT", "QK_REBOOT"],
  ["EE_CLR", "QK_CLEAR_EEPROM"],
  ["QK_GESC", "KC_GESC"],
  ["RESET", "QK_BOOT"],
  ["DM_REC1", "DYN_REC_START1"],
  ["DM_REC2", "DYN_REC_START2"],
  ["DM_RSTP", "DYN_REC_STOP"],
  ["DM_PLY1", "DYN_MACRO_PLAY1"],
  ["DM_PLY2", "DYN_MACRO_PLAY2"],
  // shifted symbols: Vial writes them as LSFT(...), but reads these too
  ["KC_TILD", "LSFT(KC_GRAVE)"],
  ["KC_EXLM", "LSFT(KC_1)"],
  ["KC_AT", "LSFT(KC_2)"],
  ["KC_HASH", "LSFT(KC_3)"],
  ["KC_DLR", "LSFT(KC_4)"],
  ["KC_PERC", "LSFT(KC_5)"],
  ["KC_CIRC", "LSFT(KC_6)"],
  ["KC_AMPR", "LSFT(KC_7)"],
  ["KC_ASTR", "LSFT(KC_8)"],
  ["KC_LPRN", "LSFT(KC_9)"],
  ["KC_RPRN", "LSFT(KC_0)"],
  ["KC_UNDS", "LSFT(KC_MINUS)"],
  ["KC_PLUS", "LSFT(KC_EQUAL)"],
  ["KC_LCBR", "LSFT(KC_LBRACKET)"],
  ["KC_RCBR", "LSFT(KC_RBRACKET)"],
  ["KC_LT", "LSFT(KC_COMMA)"],
  ["KC_GT", "LSFT(KC_DOT)"],
  ["KC_COLN", "LSFT(KC_SCOLON)"],
  ["KC_PIPE", "LSFT(KC_BSLASH)"],
  ["KC_QUES", "LSFT(KC_SLASH)"],
  ["KC_DQUO", "LSFT(KC_QUOTE)"],
];
const MODS: { [name: string]: number } = {
  MOD_LCTL: 0x01,
  MOD_LSFT: 0x02,
  MOD_LALT: 0x04,
  MOD_LGUI: 0x08,
  MOD_RCTL: 0x11,
  MOD_RSFT: 0x12,
  MOD_RALT: 0x14,
  MOD_RGUI: 0x18,
  MOD_HYPR: 0x0f,
  MOD_MEH: 0x07,
};
/* Layer functions: name -> base; the layer is added */
const LAYER_FNS: { [name: string]: number } = {
  TO: 0x5200,
  MO: 0x5220,
  DF: 0x5240,
  TG: 0x5260,
  OSL: 0x5280,
  TT: 0x52c0,
  PDF: 0x52e0,
};

const QK_MACRO = 0x7700;
const QK_TAP_DANCE = 0x5700;
const QK_KB = 0x7e00;

const nameToCode = new Map<string, number>();
const codeToName = new Map<number, string>();
const addName = (name: string, code: number) => {
  if (!nameToCode.has(name)) nameToCode.set(name, code);
  if (!codeToName.has(code)) codeToName.set(code, name);
};
CANONICAL.forEach(([n, c]) => addName(n, c));
for (let x = 0; x < 256; x += 1) {
  addName(`M${x}`, QK_MACRO + x);
  addName(`TD(${x})`, QK_TAP_DANCE + x);
}
for (let x = 0; x < 32; x += 1) Object.entries(LAYER_FNS).forEach(([fn, base]) => addName(`${fn}(${x})`, base + x));
for (let x = 0; x < 64; x += 1) addName(`USER${String(x).padStart(2, "0")}`, QK_KB + x);

const wrapperByName = new Map<string, number>(WRAPPERS);
WRAPPER_ALIASES.forEach(([alias, name]) => wrapperByName.set(alias, wrapperByName.get(name)));
const wrapperByValue = new Map<number, string>();
WRAPPERS.forEach(([n, v]) => {
  if (!wrapperByValue.has(v)) wrapperByValue.set(v, n);
});

const hex = (code: number) => `0x${code.toString(16)}`;

/** The name Vial writes for a keycode: KC_A, LCTL_T(KC_A), LT1(KC_SPACE), M0, TD(2), or 0x1234. */
export const keycodeName = (code: number): string => {
  const outer = wrapperByValue.get(code & 0xff00);
  if (outer !== undefined) {
    const inner = codeToName.get(code & 0x00ff);
    if (inner !== undefined) return `${outer}(${inner})`;
    return hex(code);
  }
  return codeToName.get(code) ?? hex(code);
};

/* ---------- reading: a tiny expression parser ---------- */

class Parser {
  private pos = 0;

  constructor(private readonly src: string) {}

  private ws() {
    while (this.pos < this.src.length && /\s/.test(this.src[this.pos])) this.pos += 1;
  }

  private peek() {
    this.ws();
    return this.src[this.pos];
  }

  private expect(ch: string) {
    if (this.peek() !== ch) throw new Error(`expected '${ch}' at ${this.pos} in "${this.src}"`);
    this.pos += 1;
  }

  parse(): number {
    const v = this.expr();
    this.ws();
    if (this.pos !== this.src.length) throw new Error(`unexpected '${this.src.slice(this.pos)}' in "${this.src}"`);
    return v;
  }

  private expr(): number {
    let v = this.term();
    while (this.peek() === "|") {
      this.pos += 1;
      v |= this.term();
    }
    return v;
  }

  private term(): number {
    this.ws();
    const rest = this.src.slice(this.pos);
    const num = rest.match(/^(0x[0-9a-fA-F]+|\d+)/);
    if (num) {
      this.pos += num[0].length;
      return Number(num[0]);
    }
    const ident = rest.match(/^[A-Za-z_][A-Za-z0-9_]*/);
    if (!ident) throw new Error(`unexpected '${rest}' in "${this.src}"`);
    const name = ident[0];
    this.pos += name.length;
    if (this.peek() !== "(") return this.constant(name);
    this.pos += 1;
    const args: number[] = [];
    if (this.peek() !== ")") {
      args.push(this.expr());
      while (this.peek() === ",") {
        this.pos += 1;
        args.push(this.expr());
      }
    }
    this.expect(")");
    return this.call(name, args);
  }

  // eslint-disable-next-line class-methods-use-this
  private constant(name: string): number {
    if (nameToCode.has(name)) return nameToCode.get(name);
    if (name in MODS) return MODS[name];
    const alias = ALIASES.find(([a]) => a === name);
    // eslint-disable-next-line @typescript-eslint/no-use-before-define -- aliases are expressions too
    if (alias) return parseKeycode(alias[1]);
    throw new Error(`unknown keycode "${name}"`);
  }

  // eslint-disable-next-line class-methods-use-this
  private call(name: string, args: number[]): number {
    const one = () => {
      if (args.length !== 1) throw new Error(`${name}() takes one argument`);
      return args[0];
    };
    if (wrapperByName.has(name)) {
      // Mod-tap and layer-tap take a plain key; modifier wrappers stack (LCTL(LSFT(KC_C)))
      const plainOnly = /_T$/.test(name) || /^LT\d+$/.test(name);
      return wrapperByName.get(name) | (plainOnly ? one() & 0xff : one());
    }
    if (name in LAYER_FNS) return LAYER_FNS[name] | (one() & 0x1f);
    switch (name) {
      case "LT":
        if (args.length !== 2) throw new Error("LT() takes a layer and a key");
        return 0x4000 | ((args[0] & 0xf) << 8) | (args[1] & 0xff);
      case "MT":
        if (args.length !== 2) throw new Error("MT() takes modifiers and a key");
        return 0x2000 | ((args[0] & 0x1f) << 8) | (args[1] & 0xff);
      case "LM":
        if (args.length !== 2) throw new Error("LM() takes a layer and modifiers");
        return 0x5000 | ((args[0] & 0xf) << 5) | (args[1] & 0x1f);
      case "OSM":
        return 0x52a0 | (one() & 0x1f);
      case "TD":
        return QK_TAP_DANCE | (one() & 0xff);
      default:
        throw new Error(`unknown function "${name}"`);
    }
  }
}

/** A keycode from a .vil value: a number, a name, or an expression Vial accepts. Throws if it can't be read. */
export const parseKeycode = (value: string | number): number => {
  if (typeof value === "number") {
    if (!Number.isInteger(value) || value < 0 || value > 0xffff) throw new Error(`keycode ${value} out of range`);
    return value;
  }
  const direct = nameToCode.get(value.trim());
  if (direct !== undefined) return direct;
  const v = new Parser(value).parse();
  if (v < 0 || v > 0xffff) throw new Error(`keycode "${value}" out of range`);
  return v;
};

/* ---------- labels for people ---------- */

const LABELS: { [name: string]: string } = {
  KC_NO: "None",
  KC_TRNS: "▽",
  KC_ENTER: "Enter",
  KC_ESCAPE: "Esc",
  KC_BSPACE: "Bksp",
  KC_TAB: "Tab",
  KC_SPACE: "Space",
  KC_MINUS: "-",
  KC_EQUAL: "=",
  KC_LBRACKET: "[",
  KC_RBRACKET: "]",
  KC_BSLASH: "\\",
  KC_SCOLON: ";",
  KC_QUOTE: "'",
  KC_GRAVE: "`",
  KC_COMMA: ",",
  KC_DOT: ".",
  KC_SLASH: "/",
  KC_CAPSLOCK: "Caps",
  KC_LCTRL: "LCtrl",
  KC_LSHIFT: "LShift",
  KC_LALT: "LAlt",
  KC_LGUI: "LGui",
  KC_RCTRL: "RCtrl",
  KC_RSHIFT: "RShift",
  KC_RALT: "RAlt",
  KC_RGUI: "RGui",
  KC_PSCREEN: "PrtSc",
  KC_SCROLLLOCK: "ScrLk",
  KC_PAUSE: "Pause",
  KC_INSERT: "Ins",
  KC_HOME: "Home",
  KC_PGUP: "PgUp",
  KC_DELETE: "Del",
  KC_END: "End",
  KC_PGDOWN: "PgDn",
  KC_RIGHT: "→",
  KC_LEFT: "←",
  KC_DOWN: "↓",
  KC_UP: "↑",
  KC_APPLICATION: "Menu",
  KC_MUTE: "Mute",
  KC_VOLU: "Vol+",
  KC_VOLD: "Vol-",
  KC_MNXT: "Next",
  KC_MPRV: "Prev",
  KC_MPLY: "Play",
  KC_MSTP: "Stop",
  KC_BTN1: "Click",
  KC_BTN2: "RClick",
  KC_BTN3: "MClick",
  QK_BOOT: "Boot",
  QK_CAPS_WORD_TOGGLE: "CapsWord",
  QK_REPEAT_KEY: "Repeat",
  QK_LAYER_LOCK: "LyrLock",
  KC_GESC: "GEsc",
};

/** A short label for a keycode, for buttons and lists. */
export const keycodeLabel = (code: number): string => {
  const name = keycodeName(code);
  if (LABELS[name]) return LABELS[name];
  const wrapped = name.match(/^([A-Z0-9_]+)\((KC_[A-Z0-9_]+)\)$/);
  if (wrapped) {
    const inner = LABELS[wrapped[2]] ?? wrapped[2].replace(/^KC_/, "");
    return `${wrapped[1].replace(/_T$/, "")} ${inner}`;
  }
  return name.replace(/^KC_/, "");
};

/** Keys offered in key choosers, grouped. */
export const KEY_GROUPS: Array<{ name: string; codes: number[] }> = [
  { name: "Letters", codes: Array.from({ length: 26 }, (_, i) => 0x04 + i) },
  { name: "Numbers", codes: Array.from({ length: 10 }, (_, i) => 0x1e + i) },
  {
    name: "Symbols",
    codes: [0x2d, 0x2e, 0x2f, 0x30, 0x31, 0x33, 0x34, 0x35, 0x36, 0x37, 0x38],
  },
  { name: "Editing", codes: [0x28, 0x29, 0x2a, 0x2b, 0x2c, 0x39, 0x49, 0x4c, 0x65] },
  { name: "Navigation", codes: [0x4f, 0x50, 0x51, 0x52, 0x4a, 0x4d, 0x4b, 0x4e, 0x46, 0x47, 0x48] },
  { name: "Modifiers", codes: [0xe0, 0xe1, 0xe2, 0xe3, 0xe4, 0xe5, 0xe6, 0xe7] },
  {
    name: "Function keys",
    codes: [...Array.from({ length: 12 }, (_, i) => 0x3a + i), ...Array.from({ length: 12 }, (_, i) => 0x68 + i)],
  },
  {
    name: "Media and mouse",
    codes: [0xa8, 0xa9, 0xaa, 0xab, 0xac, 0xae, 0xad, 0xbd, 0xbe, 0xd1, 0xd2, 0xd3, 0xcd, 0xce, 0xcf, 0xd0, 0xd9, 0xda],
  },
  {
    name: "Layers",
    codes: [
      ...Array.from({ length: 8 }, (_, i) => 0x5220 + i),
      ...Array.from({ length: 8 }, (_, i) => 0x5260 + i),
      ...Array.from({ length: 8 }, (_, i) => 0x5200 + i),
    ],
  },
  { name: "QMK", codes: [0x7c00, 0x7c01, 0x7c73, 0x7c79, 0x7c7b, 0x7c16, 0x00, 0x01] },
];

/* Browser KeyboardEvent.code -> HID usage, for "press a key" capture */
const EVENT_CODES: { [code: string]: number } = {
  Enter: 0x28,
  Escape: 0x29,
  Backspace: 0x2a,
  Tab: 0x2b,
  Space: 0x2c,
  Minus: 0x2d,
  Equal: 0x2e,
  BracketLeft: 0x2f,
  BracketRight: 0x30,
  Backslash: 0x31,
  Semicolon: 0x33,
  Quote: 0x34,
  Backquote: 0x35,
  Comma: 0x36,
  Period: 0x37,
  Slash: 0x38,
  CapsLock: 0x39,
  PrintScreen: 0x46,
  ScrollLock: 0x47,
  Pause: 0x48,
  Insert: 0x49,
  Home: 0x4a,
  PageUp: 0x4b,
  Delete: 0x4c,
  End: 0x4d,
  PageDown: 0x4e,
  ArrowRight: 0x4f,
  ArrowLeft: 0x50,
  ArrowDown: 0x51,
  ArrowUp: 0x52,
  NumLock: 0x53,
  NumpadDivide: 0x54,
  NumpadMultiply: 0x55,
  NumpadSubtract: 0x56,
  NumpadAdd: 0x57,
  NumpadEnter: 0x58,
  NumpadDecimal: 0x63,
  IntlBackslash: 0x64,
  ContextMenu: 0x65,
  ControlLeft: 0xe0,
  ShiftLeft: 0xe1,
  AltLeft: 0xe2,
  MetaLeft: 0xe3,
  ControlRight: 0xe4,
  ShiftRight: 0xe5,
  AltRight: 0xe6,
  MetaRight: 0xe7,
};

/** HID usage of a browser key event, or undefined. */
export const keycodeOfEvent = (e: { code: string }): number | undefined => {
  const { code } = e;
  let m = code.match(/^Key([A-Z])$/);
  if (m) return 0x04 + (m[1].charCodeAt(0) - 65);
  m = code.match(/^Digit([0-9])$/);
  if (m) return m[1] === "0" ? 0x27 : 0x1e + Number(m[1]) - 1;
  m = code.match(/^F([0-9]+)$/);
  if (m) {
    const n = Number(m[1]);
    if (n >= 1 && n <= 12) return 0x3a + n - 1;
    if (n >= 13 && n <= 24) return 0x68 + n - 13;
  }
  m = code.match(/^Numpad([0-9])$/);
  if (m) return m[1] === "0" ? 0x62 : 0x59 + Number(m[1]) - 1;
  return EVENT_CODES[code];
};
