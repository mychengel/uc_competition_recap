import { promises as fs } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const DATA_DIR = path.join(__dirname, '..', '..', 'data');
export const DATA_JSON_PATH = path.join(DATA_DIR, 'data.json');

let writeQueue = Promise.resolve();

export async function readReports() {
  try {
    const raw = await fs.readFile(DATA_JSON_PATH, 'utf-8');
    const trimmed = raw.trim();
    if (!trimmed) return [];
    const parsed = JSON.parse(trimmed);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    if (err.code === 'ENOENT') return [];
    throw err;
  }
}

// Serialize writes so concurrent submissions never clobber each other.
export function writeReports(reports) {
  writeQueue = writeQueue.then(() =>
    fs.writeFile(DATA_JSON_PATH, JSON.stringify(reports, null, 2), 'utf-8')
  );
  return writeQueue;
}

export async function appendReport(report) {
  const reports = await readReports();
  reports.push(report);
  await writeReports(reports);
  return reports;
}

/** Applies `patch` (plain object, shallow-merged) to the report with this id.
 *  Returns the updated report, or null if no report with that id exists. */
export async function patchReport(id, patch) {
  const reports = await readReports();
  const index = reports.findIndex((r) => r.id === id);
  if (index === -1) return null;
  reports[index] = { ...reports[index], ...patch };
  await writeReports(reports);
  return reports[index];
}

/** Removes the report with this id. Returns the removed report, or null if
 *  no report with that id existed. */
export async function removeReport(id) {
  const reports = await readReports();
  const index = reports.findIndex((r) => r.id === id);
  if (index === -1) return null;
  const [removed] = reports.splice(index, 1);
  await writeReports(reports);
  return removed;
}
