import { GRID_SIZE } from '../data/seedData';

export const FACING_DELTAS = {
  N: { dRow: 0, dCol: -1 },
  W: { dRow: -1, dCol: 0 },
  E: { dRow: 1, dCol: 0 },
  S: { dRow: 0, dCol: 1 },
};

/**
 * Returns the adjacent tile coordinates in the given facing direction,
 * using the isometric mapping N: top-left, W: top-right, E: bottom-left,
 * S: bottom-right; returns null if out of 0..11 bounds.
 */
export function getAdjacentTile(row, col, facing) {
  const delta = FACING_DELTAS[facing];
  if (!delta) return null;
  const targetRow = row + delta.dRow;
  const targetCol = col + delta.dCol;
  if (
    targetRow < 0 ||
    targetRow >= GRID_SIZE ||
    targetCol < 0 ||
    targetCol >= GRID_SIZE
  ) {
    return null;
  }
  return { row: targetRow, col: targetCol };
}

/**
 * Strict Chair-to-Table Seating Validation:
 * A chair is Valid / Active Seating only if:
 * 1. The orthogonally adjacent tile in its facing direction (N: col-1, W: row-1, E: row+1, S: col+1) is inside 0..11, AND
 * 2. That target tile contains a 'table'.
 */
export function isChairValid(grid, row, col) {
  const cell = grid?.[row]?.[col];
  if (!cell || cell.objectType !== 'chair') return false;
  const target = getAdjacentTile(row, col, cell.facing);
  if (!target) return false;
  return grid[target.row]?.[target.col]?.objectType === 'table';
}

/**
 * Scans the 12x12 grid and produces seating status for every chair + total active seats.
 */
export function evaluateCafeSeating(grid) {
  const chairStatus = {};
  let activeSeats = 0;
  let invalidSeats = 0;

  for (let row = 0; row < GRID_SIZE; row++) {
    for (let col = 0; col < GRID_SIZE; col++) {
      const cell = grid?.[row]?.[col];
      if (cell?.objectType === 'chair') {
        const valid = isChairValid(grid, row, col);
        chairStatus[`${row},${col}`] = valid;
        if (valid) {
          activeSeats += 1;
        } else {
          invalidSeats += 1;
        }
      }
    }
  }

  return {
    chairStatus,
    activeSeats,
    invalidSeats,
  };
}
