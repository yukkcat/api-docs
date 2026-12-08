#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const rootDir = process.cwd();
const docsDir = path.join(rootDir, 'content', 'docs');
const manifest = {};

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(fullPath);
    } else if (entry.isFile() && /\.(mdx|md)$/i.test(entry.name)) {
      const relPath = path.relative(rootDir, fullPath).split(path.sep).join('/');
      try {
        const out = execFileSync('git', ['log', '-1', '--format=%cI', '--', relPath], {
          cwd: rootDir,
          encoding: 'utf8',
          stdio: ['ignore', 'pipe', 'ignore'],
        }).trim();
        if (out) {
          manifest[relPath] = out;
        }
      } catch {
        // fallback handled at build time if git history is unavailable
      }
    }
  }
}

if (fs.existsSync(docsDir)) {
  walk(docsDir);
}

const outPath = path.join(rootDir, '.last-modified.json');
fs.writeFileSync(outPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
console.log(`Generated .last-modified.json for ${Object.keys(manifest).length} doc files.`);
