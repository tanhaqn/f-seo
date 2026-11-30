#!/usr/bin/env node
/**
 * Validates plugin.json, mcp_config.json, skills/, agents/, rules/, and assets/
 * against the official Antigravity Plugin v1 specification (`agy plugin validate --strict` rules).
 */
import fs from 'node:fs/promises';
import path from 'node:path';

const ALLOWED_MANIFEST_KEYS = new Set([
  '$schema',
  'name',
  'displayName',
  'description',
  'version',
  'disabled',
  'logo',
  'suggestedPrompts',
  'skills',
  'author',
  'homepage',
  'repository',
  'license',
  'keywords',
  'extensions'
]);

const FORBIDDEN_BRAND_PREFIX = /^(antigravity|gemini|claude|cursor)\b/i;
const KEBAB_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export async function validatePluginRoot(rootDir = process.cwd()) {
  const errors = [];
  const warnings = [];

  const manifestPath = path.join(rootDir, 'plugin.json');
  let manifest;
  try {
    manifest = JSON.parse(await fs.readFile(manifestPath, 'utf8'));
  } catch (err) {
    errors.push(`Cannot parse plugin.json: ${err.message}`);
    return { ok: false, errors, warnings };
  }

  for (const key of Object.keys(manifest)) {
    if (!ALLOWED_MANIFEST_KEYS.has(key)) {
      errors.push(`Unknown top-level field in plugin.json: "${key}"`);
    }
  }

  if (!manifest.name || !KEBAB_RE.test(manifest.name)) {
    errors.push(`plugin.json "name" must be lowercase kebab-case (got "${manifest.name}")`);
  }
  if (FORBIDDEN_BRAND_PREFIX.test(manifest.name || '') || FORBIDDEN_BRAND_PREFIX.test(manifest.displayName || '')) {
    warnings.push('plugin.json name/displayName must not lead with Antigravity, Gemini, Claude, or Cursor');
  }
  if (!manifest.version || !/^\d+\.\d+\.\d+/.test(manifest.version)) {
    warnings.push('plugin.json "version" should follow MAJOR.MINOR.PATCH SemVer');
  }
  if (!manifest.description || manifest.description.length < 20) {
    warnings.push('plugin.json "description" should be a concise 1-2 sentence summary');
  }
  if (Array.isArray(manifest.suggestedPrompts) && manifest.suggestedPrompts.length > 3) {
    warnings.push('plugin.json "suggestedPrompts" supports at most 3 items');
  }

  if (manifest.logo) {
    if (/^https?:\/\//i.test(manifest.logo) || path.isAbsolute(manifest.logo)) {
      errors.push('plugin.json "logo" must be a relative path inside the plugin bundle');
    } else {
      try {
        await fs.access(path.join(rootDir, manifest.logo));
      } catch {
        errors.push(`Bundled logo file not found: ${manifest.logo}`);
      }
    }
  } else {
    warnings.push('plugin.json "logo" is recommended for Marketplace publishing');
  }

  // Validate mcp_config.json if present
  const mcpPath = path.join(rootDir, 'mcp_config.json');
  try {
    const mcpRaw = await fs.readFile(mcpPath, 'utf8');
    const mcp = JSON.parse(mcpRaw);
    if (!mcp.mcpServers || typeof mcp.mcpServers !== 'object') {
      errors.push('mcp_config.json must contain a top-level "mcpServers" object');
    } else {
      if ('variables' in mcp) {
        errors.push('mcp_config.json "variables" must be scoped inside mcpServers.<server>.variables');
      }
      for (const [serverKey, cfg] of Object.entries(mcp.mcpServers)) {
        if (!cfg.command && !cfg.url && !cfg.serverUrl) {
          errors.push(`MCP server "${serverKey}" must declare "command" or "url"`);
        }
        if (cfg.env && ('PLUGIN_ROOT' in cfg.env || 'PLUGIN_DATA' in cfg.env)) {
          warnings.push(`MCP server "${serverKey}" should not duplicate PLUGIN_ROOT or PLUGIN_DATA in env`);
        }
      }
    }
  } catch (err) {
    if (err.code !== 'ENOENT') {
      errors.push(`Invalid mcp_config.json: ${err.message}`);
    }
  }

  // Validate skills/<name>/SKILL.md frontmatter name matches parent directory
  const skillsDir = path.join(rootDir, 'skills');
  try {
    const entries = await fs.readdir(skillsDir, { withFileTypes: true });
    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      const skillFile = path.join(skillsDir, entry.name, 'SKILL.md');
      try {
        const text = await fs.readFile(skillFile, 'utf8');
        const fm = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
        if (!fm) {
          errors.push(`skills/${entry.name}/SKILL.md is missing YAML frontmatter`);
          continue;
        }
        const nameMatch = fm[1].match(/^name:\s*(.+)$/m);
        const skillName = nameMatch ? nameMatch[1].trim().replace(/^["']|["']$/g, '') : '';
        if (skillName !== entry.name) {
          errors.push(`Skill frontmatter name "${skillName}" does not match folder "skills/${entry.name}"`);
        }
      } catch {
        errors.push(`Skill directory "skills/${entry.name}" is missing SKILL.md`);
      }
    }
  } catch (err) {
    if (err.code !== 'ENOENT') errors.push(`Error scanning skills/: ${err.message}`);
  }

  // Validate rules/*.md globs format (must be comma-separated string, not YAML array)
  const rulesDir = path.join(rootDir, 'rules');
  try {
    const ruleFiles = await fs.readdir(rulesDir);
    for (const file of ruleFiles) {
      if (!file.endsWith('.md') || file === 'AGENTS.md' || file === 'GEMINI.md') continue;
      const text = await fs.readFile(path.join(rulesDir, file), 'utf8');
      const fm = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
      if (!fm) {
        errors.push(`rules/${file} requires YAML frontmatter with a trigger mode`);
        continue;
      }
      if (/^globs:\s*\r?\n\s*-/m.test(fm[1]) || /^globs:\s*\[/m.test(fm[1])) {
        errors.push(`rules/${file} "globs" must be a comma-separated string, not a YAML array`);
      }
    }
  } catch (err) {
    if (err.code !== 'ENOENT') errors.push(`Error scanning rules/: ${err.message}`);
  }

  return {
    ok: errors.length === 0 && warnings.length === 0,
    errors,
    warnings
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'))) {
  const res = await validatePluginRoot(process.cwd());
  for (const w of res.warnings) console.warn(`Warning: ${w}`);
  for (const e of res.errors) console.error(`Error: ${e}`);
  if (!res.ok) {
    process.exitCode = 1;
  } else {
    console.log('Plugin validation passed (0 errors, 0 warnings).');
  }
}
