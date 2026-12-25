/* Silakka54 geometry, from the board's Vial definition (keymaps/vial/vial.json).
 *
 * Bazecor addresses keys on a grid of ROWS x COLUMNS, numbered row * COLUMNS + col,
 * left to right as the user sees them. The QMK matrix is 10 x 6: rows 0-4 are
 * the left half, rows 5-9 the right half, whose columns run mirrored (matrix
 * column 0 is the outer edge on both halves).
 */

export const ROWS = 5;
export const COLUMNS = 12;
export const MATRIX_ROWS = 10;
export const MATRIX_COLS = 6;

/* Key position in keyboard units (top-left corner), from the KLE layout, by "row,col" matrix position. */
const KLE: { [matrix: string]: [number, number] } = {
  "0,0": [0, 0.25],
  "0,1": [1, 0.25],
  "0,2": [2, 0],
  "0,3": [3, 0],
  "0,4": [4, 0.25],
  "0,5": [5, 0.5],
  "1,0": [0, 1.25],
  "1,1": [1, 1.25],
  "1,2": [2, 1],
  "1,3": [3, 1],
  "1,4": [4, 1.25],
  "1,5": [5, 1.5],
  "2,0": [0, 2.25],
  "2,1": [1, 2.25],
  "2,2": [2, 2],
  "2,3": [3, 2],
  "2,4": [4, 2.25],
  "2,5": [5, 2.5],
  "3,0": [0, 3.25],
  "3,1": [1, 3.25],
  "3,2": [2, 3],
  "3,3": [3, 3],
  "3,4": [4, 3.25],
  "3,5": [5, 3.5],
  "4,3": [2.75, 4.75],
  "4,4": [3.75, 4.75],
  "4,5": [5, 4.75],
  "5,5": [7.25, 0.5],
  "5,4": [8.25, 0.25],
  "5,3": [9.25, 0],
  "5,2": [10.25, 0],
  "5,1": [11.25, 0.25],
  "5,0": [12.25, 0.25],
  "6,5": [7.25, 1.5],
  "6,4": [8.25, 1.25],
  "6,3": [9.25, 1],
  "6,2": [10.25, 1],
  "6,1": [11.25, 1.25],
  "6,0": [12.25, 1.25],
  "7,5": [7.25, 2.5],
  "7,4": [8.25, 2.25],
  "7,3": [9.25, 2],
  "7,2": [10.25, 2],
  "7,1": [11.25, 2.25],
  "7,0": [12.25, 2.25],
  "8,5": [7.25, 3.5],
  "8,4": [8.25, 3.25],
  "8,3": [9.25, 3],
  "8,2": [10.25, 3],
  "8,1": [11.25, 3.25],
  "8,0": [12.25, 3.25],
  "9,5": [7.25, 4.75],
  "9,4": [8.5, 4.75],
  "9,3": [9.5, 4.75],
};

/* Grid spot -> QMK matrix position, or null where the board has no key. */
export const matrixOf = (row: number, col: number): [number, number] | null => {
  let pos: [number, number];
  if (col < 6) pos = [row, col];
  else pos = [row + 5, 11 - col];
  return KLE[`${pos[0]},${pos[1]}`] ? pos : null;
};

export const GRID_TO_MATRIX: Array<[number, number] | null> = Array.from({ length: ROWS * COLUMNS }, (_, i) =>
  matrixOf(Math.floor(i / COLUMNS), i % COLUMNS),
);

export type SilakkaKey = { index: number; row: number; col: number; led: number; x: number; y: number; left: boolean };

/* Every physical key, with its grid index, LED slot (one per key, left half first) and position in units. */
export const KEYS: SilakkaKey[] = (() => {
  const keys: SilakkaKey[] = [];
  GRID_TO_MATRIX.forEach((pos, index) => {
    if (!pos) return;
    const [x, y] = KLE[`${pos[0]},${pos[1]}`];
    keys.push({ index, row: Math.floor(index / COLUMNS), col: index % COLUMNS, led: 0, x, y, left: pos[0] < 5 });
  });
  const ordered = [...keys.filter(k => k.left), ...keys.filter(k => !k.left)];
  ordered.forEach((k, i) => {
    // eslint-disable-next-line no-param-reassign
    k.led = i;
  });
  return keys;
})();

export const LEFT_LEDS = KEYS.filter(k => k.left).map(k => k.led);
export const RIGHT_LEDS = KEYS.filter(k => !k.left).map(k => k.led);

/* QMK matrix position -> grid index, or -1 if no key sits there. */
export const gridOfMatrix = (row: number, col: number): number =>
  GRID_TO_MATRIX.findIndex(pos => pos !== null && pos[0] === row && pos[1] === col);
