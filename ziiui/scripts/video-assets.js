import { readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join } from 'node:path';

const VIDEO_EXTENSION = '.mp4';
const VIDEO_EXTENSIONS = new Set(['.mp4', '.webm', '.mov', '.m4v', '.ogv']);
const normalizeFilename = (value) => String(value || '')
  .toLowerCase()
  .replace(/\.[^.]+$/, '')
  .replace(/[^a-z0-9]+/g, '');

export function scanVideoAssets({ registryPath, videoDirectory }) {
  const registrySource = readFileSync(registryPath, 'utf8');
  const ids = [...registrySource.matchAll(/\bid:\s*(['"])([^'"]+)\1/g)].map((match) => match[2]);
  const entries = [...registrySource.matchAll(
    /\bid:\s*(['"])([^'"]+)\1,\s*name:\s*(['"])([^'"]+)\3/g
  )].map((match) => ({ id: match[2], name: match[4] }));
  const idCounts = new Map();
  ids.forEach((id) => idCounts.set(id, (idCounts.get(id) || 0) + 1));
  const duplicateIds = [...idCounts].filter(([, count]) => count > 1).map(([id]) => id);
  const expectedFilenameCounts = new Map();
  ids.forEach((id) => {
    const filename = `${id}${VIDEO_EXTENSION}`;
    expectedFilenameCounts.set(filename, (expectedFilenameCounts.get(filename) || 0) + 1);
  });
  const duplicateMappings = [...expectedFilenameCounts]
    .filter(([, count]) => count > 1)
    .map(([filename]) => filename);
  const registeredIds = new Set(ids);
  const filenames = readdirSync(videoDirectory).filter((filename) => {
    if (filename === '.gitkeep') {return false;}
    return statSync(join(videoDirectory, filename)).isFile();
  });
  const available = {};
  const unmappedFiles = [];
  const invalidFiles = [];
  const filenameMismatches = [];

  filenames.forEach((filename) => {
    const extension = extname(filename).toLowerCase();
    if (!VIDEO_EXTENSIONS.has(extension)) {return;}
    if (extension !== VIDEO_EXTENSION) {
      invalidFiles.push(filename);
      return;
    }

    const baseName = filename.slice(0, filename.length - extname(filename).length);
    const directId = registeredIds.has(baseName) ? baseName : null;
    const normalized = normalizeFilename(baseName);
    const matchingEffect = directId
      ? entries.find((entry) => entry.id === directId)
      : entries.find((entry) => normalizeFilename(entry.id) === normalized || normalizeFilename(entry.name) === normalized);
    if (!matchingEffect) {
      unmappedFiles.push(filename);
      return;
    }
    const id = matchingEffect.id;
    if (Object.prototype.hasOwnProperty.call(available, id)) {
      duplicateMappings.push(`${filename} -> ${id}`);
      return;
    }
    available[id] = `./assets/videos/${encodeURIComponent(filename)}`;
    if (baseName !== id || extname(filename) !== VIDEO_EXTENSION) {
      filenameMismatches.push({ filename, componentId: id, expectedFilename: `${id}${VIDEO_EXTENSION}` });
    }
  });

  const pendingIds = [...registeredIds].filter((id) => !available[id]);
  return {
    componentCount: ids.length,
    duplicateIds: [...new Set(duplicateIds)],
    available,
    pendingIds,
    unmappedFiles,
    invalidFiles,
    filenameMismatches,
    duplicateMappings
  };
}
