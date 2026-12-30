import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = process.cwd();
const configPath = new URL('./check-placeholders.config.json', import.meta.url);
const config = JSON.parse(await readFile(configPath, 'utf8'));
const ignoredDirectories = new Set(['node_modules', '.git', 'dist', '.astro']);
const ignoredFiles = new Set(['docs/init-prompt.md', 'PROJECT.md']);
const configFile = path.relative(root, fileURLToPath(configPath)).split(path.sep).join('/');
const placeholderPattern = /\{\{[^{}]+\}\}/g;

const isPlaceholderExample = (file) =>
  config.placeholderExampleDirectories.some((directory) => file.startsWith(`${directory}/`));

const inspect = async (file) => {
  const buffer = await readFile(path.join(root, file));
  if (buffer.includes(0)) return [];
  let content;
  try {
    content = new TextDecoder('utf-8', { fatal: true }).decode(buffer);
  } catch {
    return [];
  }
  const findings = [];
  if (!isPlaceholderExample(file)) {
    for (const match of content.matchAll(placeholderPattern)) {
      const line = content.slice(0, match.index).split('\n').length;
      findings.push(`${file}:${line}: placeholder ${match[0]}`);
    }
  }
  // The marker registry must not flag its own literal inventory.
  if (file !== configFile) {
    content.split('\n').forEach((line, index) => {
      config.legacyMarkers.forEach((marker) => {
        if (line.toLowerCase().includes(marker.toLowerCase())) {
          findings.push(`${file}:${index + 1}: legacy marker ${marker}`);
        }
      });
    });
  }
  return findings;
};

const scan = async (directory = '') => {
  const entries = await readdir(path.join(root, directory), { withFileTypes: true });
  const results = await Promise.all(
    entries.map(async (entry) => {
      const file = directory ? `${directory}/${entry.name}` : entry.name;
      if (entry.isDirectory()) {
        return ignoredDirectories.has(entry.name) ? [] : scan(file);
      }
      if (!entry.isFile() || ignoredFiles.has(file)) return [];
      return inspect(file);
    })
  );
  return results.flat();
};

const findings = (await scan()).sort();
if (findings.length) {
  console.error(findings.join('\n'));
  console.error(`Found ${findings.length} issue(s).`);
  process.exitCode = 1;
} else {
  console.log('No unresolved placeholders or legacy markers.');
}
