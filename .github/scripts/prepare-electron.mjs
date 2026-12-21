import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();
const rootPkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));
const version = rootPkg.version || '1.0.0';

const electronPkgPath = path.join(rootDir, 'electron', 'package.json');
const electronPkg = JSON.parse(fs.readFileSync(electronPkgPath, 'utf8'));
electronPkg.version = version;
fs.writeFileSync(electronPkgPath, JSON.stringify(electronPkg, null, 2) + '\n', 'utf8');

const rawUrl = String(
  process.env.INPUT_URL || process.env.VAR_URL || 'https://kingsofthedeep.vercel.app'
)
  .trim()
  .replace(/\/+$/, '');

if (!rawUrl.startsWith('https://')) {
  throw new Error(`APP_URL must start with https:// (received: ${rawUrl})`);
}

const configPath = path.join(rootDir, 'electron', 'app-config.json');
fs.writeFileSync(configPath, JSON.stringify({ appUrl: rawUrl }, null, 2) + '\n', 'utf8');

const buildDir = path.join(rootDir, 'electron', 'build');
fs.mkdirSync(buildDir, { recursive: true });

const srcPng = path.join(rootDir, 'public', 'icon-512.png');
const dstPng = path.join(buildDir, 'icon.png');
if (fs.existsSync(srcPng)) {
  fs.copyFileSync(srcPng, dstPng);
}

const icoPath = path.join(buildDir, 'icon.ico');
if (!fs.existsSync(icoPath)) {
  throw new Error(`Missing Windows icon file: ${icoPath}`);
}

const ico = fs.readFileSync(icoPath);
if (ico.length < 22) {
  throw new Error(`Invalid Windows ICO file (too small: ${ico.length} bytes)`);
}
const reserved = ico.readUInt16LE(0);
const type = ico.readUInt16LE(2);
const count = ico.readUInt16LE(4);
if (reserved !== 0 || type !== 1 || count < 1) {
  throw new Error(
    `Invalid Windows ICO header in ${icoPath} (reserved=${reserved}, type=${type}, count=${count})`
  );
}

console.log(
  `[prepare-electron] Configured v${version} -> ${rawUrl} | icon.ico valid (${count} frames, ${ico.length} bytes)`
);
