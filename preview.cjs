/**
 * Збирає демо в один файл Filmary.html, який відкривається без сервера.
 * Запуск: npm run build && node preview.cjs (або npm run demo).
 */
const fs = require('node:fs');
const path = require('node:path');
const esbuild = require('esbuild');

const dir = 'dist/movie-catalog/browser/';
const find = (prefix) => {
  const file = fs.readdirSync(dir).find((name) => name.startsWith(`${prefix}-`));
  if (!file) throw Error(`Немає ${prefix} у ${dir}. Спершу виконайте npm run build`);
  return file;
};
const dataUrl = (file, type) => `data:${type};base64,${fs.readFileSync(file).toString('base64')}`;

// Повну версію одним файлом не збираємо: їй потрібен власний сервер.
if (!/apiUrl:\s*''/.test(fs.readFileSync('src/environments/environment.ts', 'utf8'))) {
  throw Error('У environment.ts задано apiUrl, а демо працює лише без нього');
}

// Разом із main сюди потрапляють і ліниві сторінки, зокрема /pick.
const js = esbuild.buildSync({
  stdin: {
    contents: ['polyfills', 'main'].map((name) => `import './${find(name)}';`).join('\n'),
    resolveDir: path.resolve(dir),
  },
  write: false,
  bundle: true,
  format: 'iife',
  minify: true,
}).outputFiles[0].text;
if (js.includes('api_key') || js.includes("'/api'") || js.includes('"/api"')) {
  throw Error('У збірку потрапила повна версія. Виконайте npm run build без --configuration full');
}

const css = fs
  .readFileSync(dir + find('styles'), 'utf8')
  .replace(/url\(["']?([^"')]+\.woff2)["']?\)/g, (_, file) => `url(${dataUrl(dir + file, 'font/woff2')})`);
const licenses = fs.readFileSync('dist/movie-catalog/3rdpartylicenses.txt', 'utf8');

const html = `<!DOCTYPE html>
<html lang="uk" data-theme="dark">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Filmary</title>
<link rel="icon" href="${dataUrl('public/favicon.ico', 'image/x-icon')}">
<style>${css}</style>
</head>
<body>
<app-root></app-root>
<script>${js.replace(/<\/script/gi, '<\\/script')}</script>
</body>
<!--${licenses.replaceAll('--', '—')}-->
</html>
`;
fs.writeFileSync('Filmary.html', html);
console.log(`Filmary.html: ${Math.round(html.length / 1024)} КБ`);
