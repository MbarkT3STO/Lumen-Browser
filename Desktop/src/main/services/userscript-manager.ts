import { app } from 'electron';
import * as fs from 'fs';
import * as path from 'path';
import type { UserScript, UserScriptMeta } from '../../domain/userscript';
import { BUILTIN_SCRIPTS } from './builtin-scripts';

const SCRIPTS_DIR_NAME = 'userscripts';
const BUILTIN_INSTALLED_FLAG = '_builtin_installed';

function getScriptsDir(): string {
  const dir = path.join(app.getPath('userData'), SCRIPTS_DIR_NAME);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
}

function getMetaPath(): string {
  return path.join(getScriptsDir(), '_meta.json');
}

function loadMeta(): UserScriptMeta[] {
  const metaPath = getMetaPath();
  if (!fs.existsSync(metaPath)) return [];
  try {
    const raw = fs.readFileSync(metaPath, 'utf-8');
    return JSON.parse(raw) as UserScriptMeta[];
  } catch {
    return [];
  }
}

function saveMeta(metas: UserScriptMeta[]): void {
  const metaPath = getMetaPath();
  fs.writeFileSync(metaPath, JSON.stringify(metas, null, 2), 'utf-8');
}

function getScriptPath(id: string): string {
  return path.join(getScriptsDir(), `${id}.user.js`);
}

/**
 * Parse userscript metadata block from source code.
 * Supports standard Greasemonkey/Tampermonkey metadata format.
 */
export function parseUserScriptMeta(code: string): Partial<UserScriptMeta> & { name: string } {
  const meta: Record<string, string[]> = {};
  const metaBlockMatch = code.match(/\/\/\s*==UserScript==([\s\S]*?)\/\/\s*==\/UserScript==/);

  if (metaBlockMatch && metaBlockMatch[1]) {
    const lines = metaBlockMatch[1].split('\n');
    for (const line of lines) {
      const match = line.match(/\/\/\s*@(\S+)\s+(.*)/);
      if (match && match[1] && match[2]) {
        const key = match[1];
        const value = match[2].trim();
        if (!meta[key]) meta[key] = [];
        meta[key].push(value);
      }
    }
  }

  return {
    name: meta['name']?.[0] ?? 'Unnamed Script',
    description: meta['description']?.[0] ?? '',
    version: meta['version']?.[0] ?? '1.0.0',
    author: meta['author']?.[0] ?? '',
    match: meta['match'] ?? ['*://*/*'],
    exclude: meta['exclude-match'] ?? meta['exclude'] ?? [],
    runAt: parseRunAt(meta['run-at']?.[0]),
  };
}

function parseRunAt(value: string | undefined): 'document-start' | 'document-end' | 'document-idle' {
  if (value === 'document-start') return 'document-start';
  if (value === 'document-end') return 'document-end';
  return 'document-idle';
}

/**
 * Check if a URL matches a pattern (supports Greasemonkey match patterns).
 * Patterns: *://*.example.com/* or https://example.com/path/*
 */
export function matchesPattern(url: string, pattern: string): boolean {
  if (pattern === '<all_urls>' || pattern === '*://*/*') return true;

  try {
    // Convert match pattern to regex
    const escaped = pattern
      .replace(/[.+?^${}()|[\]\\]/g, '\\$&')  // escape regex chars
      .replace(/\\\*/g, '.*')                    // * becomes .*
      .replace(/\\\?/g, '.');                    // ? becomes .

    // Handle scheme
    let regex = escaped.replace(/^\.\*:\/\//, '(https?|file|ftp):\\/\\/');
    if (!regex.startsWith('(')) {
      regex = regex.replace(/^(https?|file|ftp):\/\//, '$1:\\/\\/');
    }

    const re = new RegExp(`^${regex}$`, 'i');
    return re.test(url);
  } catch {
    return false;
  }
}

export class UserScriptManager {
  constructor() {
    this.installBuiltinsIfNeeded();
  }

  private installBuiltinsIfNeeded(): void {
    const flagPath = path.join(getScriptsDir(), BUILTIN_INSTALLED_FLAG);
    if (fs.existsSync(flagPath)) return;

    // Install all built-in scripts (disabled by default so user opts in)
    for (const builtin of BUILTIN_SCRIPTS) {
      const parsed = parseUserScriptMeta(builtin.code);
      const id = `builtin_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

      const script: UserScript = {
        id,
        name: parsed.name,
        description: parsed.description ?? '',
        version: parsed.version ?? '1.0.0',
        author: parsed.author ?? '',
        match: parsed.match ?? ['*://*/*'],
        exclude: parsed.exclude ?? [],
        runAt: parsed.runAt ?? 'document-idle',
        code: builtin.code,
        enabled: false, // Disabled by default — user enables what they want
        installedAt: Date.now(),
      };

      fs.writeFileSync(getScriptPath(id), builtin.code, 'utf-8');

      const metas = loadMeta();
      metas.push({
        id: script.id,
        name: script.name,
        description: script.description,
        version: script.version,
        author: script.author,
        match: script.match,
        exclude: script.exclude,
        runAt: script.runAt,
        enabled: script.enabled,
        installedAt: script.installedAt,
      });
      saveMeta(metas);
    }

    // Mark as installed
    fs.writeFileSync(flagPath, 'done', 'utf-8');
  }

  getAll(): UserScript[] {
    const metas = loadMeta();
    return metas.map(meta => {
      const scriptPath = getScriptPath(meta.id);
      let code = '';
      try {
        code = fs.readFileSync(scriptPath, 'utf-8');
      } catch { /* script file missing */ }
      return { ...meta, code };
    });
  }

  getAllMeta(): UserScriptMeta[] {
    return loadMeta();
  }

  install(code: string): UserScript {
    const parsed = parseUserScriptMeta(code);
    const id = `us_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

    const script: UserScript = {
      id,
      name: parsed.name,
      description: parsed.description ?? '',
      version: parsed.version ?? '1.0.0',
      author: parsed.author ?? '',
      match: parsed.match ?? ['*://*/*'],
      exclude: parsed.exclude ?? [],
      runAt: parsed.runAt ?? 'document-idle',
      code,
      enabled: true,
      installedAt: Date.now(),
    };

    // Save code to file
    fs.writeFileSync(getScriptPath(id), code, 'utf-8');

    // Update meta
    const metas = loadMeta();
    metas.push({
      id: script.id,
      name: script.name,
      description: script.description,
      version: script.version,
      author: script.author,
      match: script.match,
      exclude: script.exclude,
      runAt: script.runAt,
      enabled: script.enabled,
      installedAt: script.installedAt,
    });
    saveMeta(metas);

    return script;
  }

  remove(id: string): boolean {
    const metas = loadMeta();
    const filtered = metas.filter(m => m.id !== id);
    if (filtered.length === metas.length) return false;
    saveMeta(filtered);

    const scriptPath = getScriptPath(id);
    try { fs.unlinkSync(scriptPath); } catch { /* ok */ }
    return true;
  }

  toggleEnabled(id: string): UserScriptMeta | undefined {
    const metas = loadMeta();
    const meta = metas.find(m => m.id === id);
    if (!meta) return undefined;

    const updated = { ...meta, enabled: !meta.enabled };
    const newMetas = metas.map(m => m.id === id ? updated : m);
    saveMeta(newMetas);
    return updated;
  }

  /**
   * Get all scripts that should run on a given URL.
   */
  getMatchingScripts(url: string): UserScript[] {
    const all = this.getAll();
    return all.filter(script => {
      if (!script.enabled) return false;
      // Check excludes first
      for (const pattern of script.exclude) {
        if (matchesPattern(url, pattern)) return false;
      }
      // Check matches
      for (const pattern of script.match) {
        if (matchesPattern(url, pattern)) return true;
      }
      return false;
    });
  }
}
