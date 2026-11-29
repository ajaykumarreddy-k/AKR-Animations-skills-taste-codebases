import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const LANDING_ROOT = path.resolve(__dirname, '..');
const WORKSPACE_ROOT = path.resolve(LANDING_ROOT, '..');
const RECRATION_DIR = path.join(WORKSPACE_ROOT, 'recration');
const PROMPT_LIB_DIR = path.join(WORKSPACE_ROOT, 'Prompt-Lib');
const PUBLIC_RECRATIONS_DIR = path.join(LANDING_ROOT, 'public', 'recrations');
const PUBLIC_DATA_DIR = path.join(LANDING_ROOT, 'public', 'data');
const PUBLIC_VENDOR_DIR = path.join(LANDING_ROOT, 'public', 'vendor');
const GENERATED_DIR = path.join(LANDING_ROOT, 'src', 'generated');

const SKIP_COPY_NAMES = new Set([
  'node_modules',
  'work',
  'uploads',
  '.git',
  'server.mjs',
  'make-video.mjs',
  'package.json',
  'package-lock.json',
]);

const PREVIEW_MEDIA_EXTS = new Set(['.mp4', '.webm', '.mov', '.png', '.jpg', '.jpeg', '.webp', '.gif']);

function toSlug(name) {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function toDisplayTitle(folderName, readme) {
  if (readme) {
    const h1 = readme.match(/^#\s+(.+)$/m);
    if (h1) return h1[1].trim();
  }
  return folderName
    .split(/[-_\s]+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

function extractDescription(readme, fallback) {
  if (!readme) return fallback;
  const lines = readme.split(/\r?\n/);
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith('#') || line.startsWith('```') || line.startsWith('>') || line.startsWith('|') || line.startsWith('- ') || line.startsWith('* ')) {
      continue;
    }
    return line
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/\*\*([^*]+)\*\*/g, '$1')
      .replace(/\*([^*]+)\*/g, '$1');
  }
  return fallback;
}

function extractTags(readme, slug) {
  const tags = new Set();
  const text = (readme || '').toLowerCase();
  if (text.includes('webgl2') || text.includes('three.js')) tags.add('WebGL2');
  if (text.includes('gsap')) tags.add('GSAP');
  if (text.includes('60 fps') || text.includes('60fps')) tags.add('60 FPS');
  if (text.includes('16:9')) tags.add('16:9');
  if (text.includes('1440×1152') || text.includes('1440x1152')) tags.add('1440×1152');
  if (text.includes('web audio')) tags.add('Web Audio');
  if (slug === '3d-view-any-site') {
    tags.add('3D Fly-Through');
  } else {
    tags.add('Client Render');
  }
  return Array.from(tags).slice(0, 4);
}

const REWRITE_EXTS = new Set(['.html', '.js', '.mjs', '.css']);

function rewriteStudioPaths(content, slug) {
  return content.replace(
    /(["'`(])\/(src|vendor|assets|render)\//g,
    `$1/recrations/${slug}/$2/`
  );
}

async function copyDirFiltered(src, dest, slug) {
  await fs.mkdir(dest, { recursive: true });
  const entries = await fs.readdir(src, { withFileTypes: true });
  for (const entry of entries) {
    if (SKIP_COPY_NAMES.has(entry.name)) continue;
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      await copyDirFiltered(srcPath, destPath, slug);
    } else if (entry.isFile()) {
      const ext = path.extname(entry.name).toLowerCase();
      if (REWRITE_EXTS.has(ext)) {
        const raw = await fs.readFile(srcPath, 'utf8');
        await fs.writeFile(destPath, rewriteStudioPaths(raw, slug), 'utf8');
      } else {
        await fs.copyFile(srcPath, destPath);
      }
    }
  }
}

async function injectShimIntoHtml(htmlPath, slug) {
  if (!existsSync(htmlPath)) return;
  let html = await fs.readFile(htmlPath, 'utf8');
  if (slug === 'lanch-test-1') {
    html = html.replace('src="/preview"', `src="/recrations/${slug}/render/template.html"`);
  }
  const shimTag = `<script src="/client-render-shim.js" data-slug="${slug}"></script>`;
  if (!html.includes('/client-render-shim.js')) {
    if (/<head[^>]*>/i.test(html)) {
      html = html.replace(/<head[^>]*>/i, (m) => `${m}\n  ${shimTag}`);
    } else if (html.includes('</head>')) {
      html = html.replace('</head>', `  ${shimTag}\n</head>`);
    } else {
      html = `${shimTag}\n${html}`;
    }
  }
  await fs.writeFile(htmlPath, html, 'utf8');
}

async function syncVendor() {
  await fs.mkdir(PUBLIC_VENDOR_DIR, { recursive: true });
  const muxerSrc = path.join(LANDING_ROOT, 'node_modules', 'mp4-muxer', 'build', 'mp4-muxer.mjs');
  if (existsSync(muxerSrc)) {
    await fs.copyFile(muxerSrc, path.join(PUBLIC_VENDOR_DIR, 'mp4-muxer.mjs'));
  }
}

async function syncRecrations() {
  await fs.rm(PUBLIC_RECRATIONS_DIR, { recursive: true, force: true });
  await fs.mkdir(PUBLIC_RECRATIONS_DIR, { recursive: true });

  if (!existsSync(RECRATION_DIR)) return [];
  const entries = await fs.readdir(RECRATION_DIR, { withFileTypes: true });
  const items = [];

  for (const entry of entries) {
    if (!entry.isDirectory() || entry.name.startsWith('.')) continue;
    const folderName = entry.name;
    const slug = toSlug(folderName);
    const srcDir = path.join(RECRATION_DIR, folderName);
    const destDir = path.join(PUBLIC_RECRATIONS_DIR, slug);

    await copyDirFiltered(srcDir, destDir, slug);

    // Special config export for lanch-test-1 so /api/config works statically
    if (slug === 'lanch-test-1') {
      const cfgModulePath = path.join(srcDir, 'src', 'default-config.mjs');
      if (existsSync(cfgModulePath)) {
        try {
          const mod = await import(pathToFileURL(cfgModulePath).href);
          if (mod.DEFAULT_CONFIG) {
            await fs.writeFile(
              path.join(destDir, 'default-config.json'),
              JSON.stringify(mod.DEFAULT_CONFIG, null, 2),
              'utf8'
            );
          }
        } catch (err) {
          console.warn(`Could not extract default-config for ${folderName}:`, err.message);
        }
      }
    }

    let entryUrl = '';
    if (existsSync(path.join(destDir, 'index.html'))) {
      await injectShimIntoHtml(path.join(destDir, 'index.html'), slug);
      entryUrl = `/recrations/${slug}/index.html`;
    } else if (existsSync(path.join(destDir, 'ui', 'index.html'))) {
      await injectShimIntoHtml(path.join(destDir, 'ui', 'index.html'), slug);
      entryUrl = `/recrations/${slug}/ui/index.html`;
    } else if (existsSync(path.join(destDir, 'render', 'index.html'))) {
      await injectShimIntoHtml(path.join(destDir, 'render', 'index.html'), slug);
      entryUrl = `/recrations/${slug}/render/index.html`;
    }

    // Collect /output media previews
    const outputs = [];
    const outDir = path.join(destDir, 'output');
    if (existsSync(outDir)) {
      const outFiles = await fs.readdir(outDir, { withFileTypes: true });
      for (const f of outFiles) {
        if (!f.isFile()) continue;
        const ext = path.extname(f.name).toLowerCase();
        if (PREVIEW_MEDIA_EXTS.has(ext)) {
          const stat = await fs.stat(path.join(outDir, f.name));
          outputs.push({
            name: f.name,
            url: `/recrations/${slug}/output/${encodeURIComponent(f.name)}`,
            type: ext === '.mp4' || ext === '.webm' || ext === '.mov' ? 'video' : 'image',
            sizeBytes: stat.size,
          });
        }
      }
    }

    let readme = '';
    let readmeUrl = '';
    const readmePath = path.join(srcDir, 'README.md');
    if (existsSync(readmePath)) {
      readme = await fs.readFile(readmePath, 'utf8');
      const readmeOutDir = path.join(PUBLIC_DATA_DIR, 'readmes');
      await fs.mkdir(readmeOutDir, { recursive: true });
      await fs.writeFile(path.join(readmeOutDir, `${slug}.md`), readme, 'utf8');
      readmeUrl = `/data/readmes/${slug}.md`;
    }

    items.push({
      id: slug,
      slug,
      folderName,
      title: toDisplayTitle(folderName, readme),
      description: extractDescription(readme, `Interactive ${folderName} motion studio`),
      tags: extractTags(readme, slug),
      entryUrl,
      outputs,
      clientRenderSupported: slug !== '3d-view-any-site',
      readmeUrl,
    });
  }

  return items.sort((a, b) => a.slug.localeCompare(b.slug));
}

function parsePromptSummary(content, fallback) {
  const dirMatch = content.match(/<direction>\s*([\s\S]*?)<\/direction>/i);
  if (dirMatch) {
    const firstSentence = dirMatch[1].trim().split(/\r?\n/)[0];
    if (firstSentence) return firstSentence;
  }
  const lines = content.split(/\r?\n/);
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith('<') || line.startsWith('#')) continue;
    return line;
  }
  return fallback;
}

async function collectMarkdownFiles(dir, baseDir) {
  const results = [];
  if (!existsSync(dir)) return results;
  const entries = await fs.readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...(await collectMarkdownFiles(fullPath, baseDir)));
    } else if (entry.isFile() && entry.name.toLowerCase().endsWith('.md')) {
      const rel = path.relative(baseDir, fullPath).replace(/\\/g, '/');
      const parts = rel.split('/');
      const category = parts.length > 1 ? parts[0] : 'general';
      const content = await fs.readFile(fullPath, 'utf8');
      const baseName = path.basename(entry.name, '.md');
      const id = toSlug(rel.replace(/\.md$/i, ''));
      const promptOutDir = path.join(PUBLIC_DATA_DIR, 'prompts');
      await fs.mkdir(promptOutDir, { recursive: true });
      await fs.writeFile(path.join(promptOutDir, `${id}.md`), content, 'utf8');

      results.push({
        id,
        category,
        filename: entry.name,
        relativePath: rel,
        title: baseName,
        description: parsePromptSummary(content, `Motion prompt specification (${rel})`),
        contentUrl: `/data/prompts/${id}.md`,
      });
    }
  }
  return results;
}

async function main() {
  await fs.mkdir(GENERATED_DIR, { recursive: true });
  await fs.rm(PUBLIC_DATA_DIR, { recursive: true, force: true });
  await fs.mkdir(PUBLIC_DATA_DIR, { recursive: true });
  await syncVendor();
  const recrations = await syncRecrations();
  const prompts = await collectMarkdownFiles(PROMPT_LIB_DIR, PROMPT_LIB_DIR);

  const rootReadmePath = path.join(WORKSPACE_ROOT, 'README.md');
  let rootReadmeUrl = '';
  if (existsSync(rootReadmePath)) {
    const rootReadme = await fs.readFile(rootReadmePath, 'utf8');
    await fs.writeFile(path.join(PUBLIC_DATA_DIR, 'root-readme.md'), rootReadme, 'utf8');
    rootReadmeUrl = '/data/root-readme.md';
  }

  const catalog = {
    generatedAt: new Date().toISOString(),
    projectName: 'akr.motion',
    rootReadmeUrl,
    recrations,
    prompts,
  };

  await fs.writeFile(
    path.join(GENERATED_DIR, 'catalog.json'),
    JSON.stringify(catalog, null, 2),
    'utf8'
  );

  console.log(
    `[sync-catalog] Synced ${recrations.length} recrations and ${prompts.length} prompts into Landing-page.`
  );
}

main().catch((err) => {
  console.error('[sync-catalog] Failed:', err);
  process.exit(1);
});
