import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { defineConfig, defineDocs } from 'fumadocs-mdx/config';
import lastModified from 'fumadocs-mdx/plugins/last-modified';
import { metaSchema, pageSchema } from 'fumadocs-core/source/schema';

let cachedManifest: Record<string, string> | null | undefined;

function loadManifest(): Record<string, string> | null {
  if (cachedManifest !== undefined) return cachedManifest;
  const manifestPath = path.join(process.cwd(), '.last-modified.json');
  if (!fs.existsSync(manifestPath)) {
    cachedManifest = null;
    return null;
  }
  try {
    cachedManifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as Record<string, string>;
  } catch {
    cachedManifest = null;
  }
  return cachedManifest;
}

function resolveLastModified(filePath: string): Date | null {
  const relPath = path.relative(process.cwd(), filePath).split(path.sep).join('/');
  const manifest = loadManifest();
  if (manifest?.[relPath]) {
    const parsed = new Date(manifest[relPath]);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }

  try {
    const dirty = execFileSync('git', ['status', '--porcelain', '--', relPath], {
      cwd: process.cwd(),
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    if (!dirty) {
      const iso = execFileSync('git', ['log', '-1', '--format=%cI', '--', relPath], {
        cwd: process.cwd(),
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
      }).trim();
      if (iso) {
        const parsed = new Date(iso);
        if (!Number.isNaN(parsed.getTime())) return parsed;
      }
    }
  } catch {
    // git not installed (e.g. inside slim Docker container) — fall back to file mtime
  }

  try {
    return fs.statSync(filePath).mtime;
  } catch {
    return null;
  }
}

// You can customize Zod schemas for frontmatter and `meta.json` here
// see https://fumadocs.dev/docs/mdx/collections
export const docs = defineDocs({
  dir: 'content/docs',
  docs: {
    files: ['models/**/*.mdx', 'image/**/*.mdx', 'video/**/*.mdx', 'audio/**/*.mdx', 'chat/**/*.mdx', 'admin/**/*.mdx'],
    schema: pageSchema,
    postprocess: {
      includeProcessedMarkdown: true,
    },
  },
  meta: {
    files: [
      'meta*.json',
      'models/**/meta*.json',
      'image/**/meta*.json',
      'video/**/meta*.json',
      'audio/**/meta*.json',
      'chat/**/meta*.json',
      'admin/**/meta*.json',
    ],
    schema: metaSchema,
  },
});

export default defineConfig({
  plugins: [
    lastModified({
      versionControl: async (filePath) => resolveLastModified(filePath),
    }),
  ],
  mdxOptions: {
    // MDX options
  },
});
