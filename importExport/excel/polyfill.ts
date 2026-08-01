/**
 * Node shims ExcelJS needs on Hermes / React Native.
 * Import once before any exceljs load/write.
 */

import { Buffer } from 'buffer';

// ExcelJS (JSZip path) expects a global Buffer on RN.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const g = globalThis as any;
if (typeof g.Buffer === 'undefined') {
  g.Buffer = Buffer;
}

export { Buffer };
