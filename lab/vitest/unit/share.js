// The gallery's appearance storage and share code, run without a browser on the real modules.
// Only the wiring between them (gallery-app.tsx on load, ImportDialog on submit) is repeated here.
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

import { readShare } from '../../../apps/kiso-gallery/src/appearance-share.ts';
import { announceShare, demoSchema } from '../../../apps/kiso-gallery/src/appearance-share-ui.tsx';
import { exportProjectHtml, importProjectHtml, parseProjectConfig, projectConfigStorageKey, projectFromSettings, projectPreviewDefaults, settingsFromProject, sharedProjectSettings } from '../../../apps/kiso-gallery/src/project-config.ts';
import { difference, encode } from '../../../apps/kiso-gallery/tests/share-cases.mjs';

const source = readFileSync(new URL('../../../apps/kiso-gallery/public/appearance-init.js', import.meta.url), 'utf8');

export function boot(saved = {}) {
  const entries = new Map(Object.entries(saved).map(([key, value]) => [key, typeof value === 'string' ? value : JSON.stringify(value)]));
  const localStorage = { getItem: key => entries.get(key) ?? null, setItem: (key, value) => { entries.set(key, String(value)); }, removeItem: key => { entries.delete(key); } };
  const dataset = {}, window = { matchMedia: () => ({ matches: false, addEventListener() {} }) };
  runInNewContext(source, { window, document: { documentElement: { dataset } }, localStorage });
  return { api: window.kisoAppearance, dataset, localStorage, entries };
}

const saveProject = (localStorage, config) => config ? localStorage.setItem(projectConfigStorageKey, JSON.stringify(config)) : localStorage.removeItem(projectConfigStorageKey);

/** What a visit with these inputs leaves behind, in the shape of tests/fixtures/share-cases.json. */
export function observe({ look, code, input, saved }) {
  const { api, dataset, localStorage, entries } = boot(saved);
  const toasts = [];
  const notify = (_, title, description) => toasts.push(description ? [title, description] : [title]);
  let rejected, project = parseProjectConfig(localStorage.getItem(projectConfigStorageKey), api, demoSchema);
  let settings = project ? settingsFromProject(project, projectPreviewDefaults(api.options, api.read())) : api.read();
  if (project) { saveProject(localStorage, project); api.save(settings); } else api.apply(settings);
  const shared = look === undefined ? code : encode(look);
  if (shared !== undefined) {
    const result = readShare(shared, api, demoSchema);
    if (result.project) { project = result.project; saveProject(localStorage, project); settings = api.save(sharedProjectSettings(project, api)); }
    else if (result.settings) { project = null; saveProject(localStorage, null); settings = api.save(result.settings); }
    announceShare(result, notify);
  }
  if (input !== undefined) {
    const text = input.trim();
    const html = /<html/i.test(text);
    const result = !text ? { error: 'Nothing to import.' } : html ? importProjectHtml(text, api) : readShare(text, api, demoSchema);
    if (!result.config && !result.settings) rejected = `${result.error} Paste an <html> tag${html ? ' from index.html' : ', JSON config, or share link'}, then retry.`;
    else {
      project = html ? result.config : result.project ?? projectFromSettings(result.settings, result.demos);
      settings = html || result.project ? sharedProjectSettings(project, api) : result.settings;
      saveProject(localStorage, project);
      api.save(settings);
      toasts.push(result.skipped.length ? [`Project imported, ${result.skipped.length} skipped`, `Skipped: ${result.skipped.join(', ')}.`] : ['Project imported']);
    }
  }
  const parse = text => { try { return JSON.parse(text); } catch { return text; } };
  const read = { ...api.read() };
  const storage = Object.fromEntries([...entries.keys()].sort().map(key => [key, parse(entries.get(key))]));
  const stored = storage['kiso-gallery-appearance'];
  if (stored !== null && typeof stored === 'object' && !Array.isArray(stored)) storage['kiso-gallery-appearance'] = { overSettings: difference(read, stored) };
  return { settings: read, attributes: { ...dataset }, storage, toasts, ...(rejected ? { rejected } : {}),
    html: exportProjectHtml(project ?? projectFromSettings(settings, {})) };
}
export { difference };
