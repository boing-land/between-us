// Starts the relay in Miniflare (the local copy of Cloudflare's Workers runtime). Nothing goes online.
// Miniflare is taken from this folder's node_modules if present, else from the shared test tools folder beside the apps (..\..\_node).
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(here, '..');
async function loadMiniflare() {
  for (const base of [path.join(ROOT, 'package.json'), path.resolve(ROOT, '..', '..', '_node', 'package.json')]) {
    try { return await import(pathToFileURL(createRequire(base).resolve('miniflare')).href); } catch {}
  }
  throw Error('miniflare not found: run npm install in this folder');
}
const { Miniflare } = await loadMiniflare();

export function relay(bindings = {}) {
  return new Miniflare({
    modules: true,
    scriptPath: path.join(ROOT, 'src', 'index.js'),
    compatibilityDate: '2026-07-01',
    durableObjects: { ROOMS: { className: 'Room', useSQLite: true } },
    bindings,
    // Miniflare would otherwise fetch a sample of Cloudflare's request data (with this computer's rough location) and keep it in .wrangler\cache.
    cf: false,
  });
}
