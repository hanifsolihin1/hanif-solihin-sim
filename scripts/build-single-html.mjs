import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const rootDir = process.cwd();
const distDir = path.join(rootDir, 'dist');
const imgDir = path.join(rootDir, 'src', 'assets', 'images');
const aistudioDir = path.join(rootDir, 'public', 'assets', 'aistudio');
const publicDir = path.join(rootDir, 'public');
const outFilePublic = path.join(publicDir, 'hanif-solihin-simulator.html');
const outFileDist = path.join(distDir, 'hanif-solihin-simulator.html');

// 1. Build standard production bundle into dist/
console.log('Building production bundle with Vite...');
execSync('npm run build', { cwd: rootDir, stdio: 'inherit' });

// 2. Load compiled HTML, CSS, and JS
let html = fs.readFileSync(path.join(distDir, 'index.html'), 'utf8');

const cssMatch = html.match(/<link[^>]+href="\/?(assets\/[^"]+\.css)"[^>]*>/);
if (!cssMatch) {
  throw new Error('Could not find compiled CSS asset in dist/index.html');
}
const cssContent = fs.readFileSync(path.join(distDir, cssMatch[1]), 'utf8');

const jsMatch = html.match(/<script[^>]+src="\/?(assets\/[^"]+\.js)"[^>]*><\/script>/);
if (!jsMatch) {
  throw new Error('Could not find compiled JS asset in dist/index.html');
}
let jsContent = fs.readFileSync(path.join(distDir, jsMatch[1]), 'utf8');

// 3. Inline all generated & user-uploaded images as base64 data URIs inside the JS bundle
function embedImageDir(dir, prefix) {
  if (!fs.existsSync(dir)) return;
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    if (!fs.statSync(fullPath).isFile()) continue;
    const ext = path.extname(file).toLowerCase();
    const mime =
      ext === '.png'
        ? 'image/png'
        : ext === '.webp'
        ? 'image/webp'
        : ext === '.svg'
        ? 'image/svg+xml'
        : 'image/jpeg';
    const b64 = fs.readFileSync(fullPath).toString('base64');
    const dataUri = `data:${mime};base64,${b64}`;
    const refPath = `${prefix}${file}`;
    if (jsContent.includes(refPath)) {
      jsContent = jsContent.replaceAll(refPath, dataUri);
      console.log(`Embedded image: ${refPath} (${Math.round(b64.length / 1024)} KB base64)`);
    }
  }
}

embedImageDir(imgDir, '/src/assets/images/');
embedImageDir(aistudioDir, '/assets/aistudio/');

// 4. Safely inline CSS into <head> and JS into <body>
const safeCss = cssContent.replace(/<\/style/gi, '<\\/style');
const safeJs = jsContent.replace(/<\/script/gi, '<\\/script');

html = html.replace(cssMatch[0], `<style>\n${safeCss}\n</style>`);
// Remove the old script tag from <head> and inject inline module script before </body>
html = html.replace(jsMatch[0], '');
// Also remove any modulepreload / PWA external registration tags for offline file:// safety
html = html.replace(/<link[^>]+rel="modulepreload"[^>]*>/g, '');
html = html.replace(/<link[^>]+rel="manifest"[^>]*>/g, '');
html = html.replace(/<script[^>]+src="\/?registerSW\.js"[^>]*><\/script>/g, '');
html = html.replace(/<link[^>]+href="\/?(?:icon\.svg|apple-touch-icon\.png)"[^>]*>/g, '');

// Inject script cleanly at the end of body using a function replacer to avoid $-pattern bugs
html = html.replace('</body>', () => `<script type="module">\n${safeJs}\n</script>\n</body>`);

// 5. Mark single-file flag so download button stays hidden when running standalone
html = html.replace('<head>', '<head>\n    <script>window.__HANIF_STANDALONE__=true;</script>');

// 6. Write output to public/ and dist/
fs.mkdirSync(publicDir, { recursive: true });
fs.writeFileSync(outFilePublic, html, 'utf8');
fs.writeFileSync(outFileDist, html, 'utf8');

const sizeMb = (Buffer.byteLength(html, 'utf8') / (1024 * 1024)).toFixed(2);
console.log(`Single-file HTML created successfully:`);
console.log(` - ${outFilePublic} (${sizeMb} MB)`);
console.log(` - ${outFileDist} (${sizeMb} MB)`);

// 7. Sanity check for leftover local asset references
const leftovers = [];
if (html.includes('/src/assets/images/')) leftovers.push('/src/assets/images/');
if (html.includes('/assets/aistudio/')) leftovers.push('/assets/aistudio/');
if (/src="\/assets\//.test(html)) leftovers.push('src="/assets/..."');
if (/href="\/assets\//.test(html)) leftovers.push('href="/assets/..."');
if (leftovers.length > 0) {
  console.warn('Warning: found leftover local references:', leftovers.join(', '));
} else {
  console.log('Sanity check passed: zero external local asset references!');
}
