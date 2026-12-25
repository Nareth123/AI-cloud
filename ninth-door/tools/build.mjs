import { build } from 'esbuild';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
const font = readFileSync('node_modules/@fontsource/young-serif/files/young-serif-latin-400-normal.woff2').toString('base64');
const css = `@font-face{font-family:"Young Serif";src:url(data:font/woff2;base64,${font})}`;
const common = { bundle: true, format: 'esm', minify: true, target: 'esnext', legalComments: 'none' };
await build({ ...common, entryPoints: ['src/export.js'], outfile: 'public/export.js' });
writeFileSync('public/export.html', `<!DOCTYPE html><meta charset="utf-8"><style>${css}body{margin:0}</style><script type="module" src="export.js"></script>`);
if (existsSync('src/player.js')) {
  await build({ ...common, entryPoints: ['src/player.js'], outfile: 'public/player.js' });
  writeFileSync('public/index.html', readFileSync('src/player.html', 'utf8').replace('/*FONT*/', css));
}
