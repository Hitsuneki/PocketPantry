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

const ORTHO_OFFSETS = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
];

/**
 * Flood-fills orthogonally adjacent 'table' tiles starting from (startRow, startCol).
 * Tables sharing any orthogonal side belong to the same connected table group
 * (internal status, not visually rendered).
 */
export function getConnectedTableGroup(grid, startRow, startCol) {
  if (grid?.[startRow]?.[startCol]?.objectType !== 'table') {
    return { tables: [], keys: new Set(), isConnected: false };
  }

  const tables = [];
  const keys = new Set([`${startRow},${startCol}`]);
  const queue = [{ row: startRow, col: startCol }];

  while (queue.length > 0) {
    const curr = queue.shift();
    tables.push(curr);

    for (const [dr, dc] of ORTHO_OFFSETS) {
      const nr = curr.row + dr;
      const nc = curr.col + dc;
      if (nr < 0 || nr >= GRID_SIZE || nc < 0 || nc >= GRID_SIZE) continue;
      const nKey = `${nr},${nc}`;
      if (keys.has(nKey)) continue;
      if (grid?.[nr]?.[nc]?.objectType !== 'table') continue;
      keys.add(nKey);
      queue.push({ row: nr, col: nc });
    }
  }

  return {
    tables,
    keys,
    isConnected: tables.length > 1,
  };
}

/**
 * Returns every open walkable floor tile orthogonally adjacent to any table
 * in the connected group containing (tableRow, tableCol).
 */
export function getConnectedTableDeliverySpots(grid, tableRow, tableCol) {
  const group = getConnectedTableGroup(grid, tableRow, tableCol);
  const anchorTables =
    group.tables.length > 0 ? group.tables : [{ row: tableRow, col: tableCol }];
  const spotMap = new Map();

  for (const table of anchorTables) {
    for (const [dr, dc] of ORTHO_OFFSETS) {
      const nr = table.row + dr;
      const nc = table.col + dc;
      if (nr < 0 || nr >= GRID_SIZE || nc < 0 || nc >= GRID_SIZE) continue;
      if (grid?.[nr]?.[nc]?.objectType) continue;
      const key = `${nr},${nc}`;
      if (!spotMap.has(key)) {
        spotMap.set(key, {
          row: nr,
          col: nc,
          tableRow: table.row,
          tableCol: table.col,
        });
      }
    }
  }

  return {
    tables: anchorTables,
    isConnected: group.isConnected,
    spots: [...spotMap.values()],
  };
}

/**
 * Scans the 12x12 grid and produces seating status for every chair + total active seats
 * as well as internal connected table status.
 */
export function evaluateCafeSeating(grid) {
  const chairStatus = {};
  const connectedTables = {};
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
      } else if (cell?.objectType === 'table') {
        const key = `${row},${col}`;
        if (!connectedTables[key]) {
          const group = getConnectedTableGroup(grid, row, col);
          for (const t of group.tables) {
            connectedTables[`${t.row},${t.col}`] = {
              connected: group.isConnected,
              groupSize: group.tables.length,
            };
          }
        }
      }
    }
  }

  return {
    chairStatus,
    connectedTables,
    activeSeats,
    invalidSeats,
  };
}
