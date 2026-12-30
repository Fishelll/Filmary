/**
 * Знімає три екрани демо у встановленому Chrome або Edge.
 * Потрібні Node.js 22+, інтернет для постерів і готовий Filmary.html.
 * Запуск: node screenshots.cjs. Інший браузер задає змінна CHROME_PATH.
 */
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const shots = [
  { file: 'catalog-desktop.png', hash: '#/', width: 1440, height: 1024, scale: 1 },
  { file: 'pick-mobile.png', hash: '#/pick?mood=wonder', width: 390, height: 844, scale: 2 },
  {
    file: 'result-mobile.png',
    hash: '#/pick?step=result&mood=laugh&time=120&company=friends',
    width: 390, height: 844, scale: 2,
  },
];

const demo = ['Filmary.html', '../Filmary.html'].map((file) => path.resolve(__dirname, file)).find(fs.existsSync);
if (!demo) throw Error('Немає Filmary.html. Спершу виконайте npm run demo');

const env = process.env;
const chrome = [
  env.CHROME_PATH,
  ...[env.PROGRAMFILES, env['PROGRAMFILES(X86)'], env.LOCALAPPDATA].filter(Boolean).flatMap((root) => [
    path.join(root, 'Google/Chrome/Application/chrome.exe'),
    path.join(root, 'Microsoft/Edge/Application/msedge.exe'),
  ]),
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].find((file) => file && fs.existsSync(file));
if (!chrome) throw Error('Chrome не знайдено. Задайте шлях у змінній CHROME_PATH');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function main() {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'filmary-'));
  const args = ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--hide-scrollbars', '--no-first-run'];
  if (process.getuid?.() === 0) args.push('--no-sandbox');
  const browser = spawn(chrome, [...args, 'about:blank'], { stdio: 'ignore' });
  try {
    const portFile = path.join(profile, 'DevToolsActivePort');
    for (let i = 0; i < 100 && !fs.existsSync(portFile); i++) await sleep(100);
    await sleep(200);
    const port = fs.readFileSync(portFile, 'utf8').split('\n')[0];
    const pages = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
    const socket = new WebSocket(pages.find((page) => page.type === 'page').webSocketDebuggerUrl);
    await new Promise((resolve, reject) => Object.assign(socket, { onopen: resolve, onerror: reject }));
    let id = 0;
    const waiting = new Map();
    socket.onmessage = ({ data }) => {
      const message = JSON.parse(data);
      waiting.get(message.id)?.(message.result);
    };
    const send = (method, params = {}) =>
      new Promise((resolve) => {
        waiting.set(++id, resolve);
        socket.send(JSON.stringify({ id, method, params }));
      });
    const read = async (expression) =>
      (await send('Runtime.evaluate', { expression, returnByValue: true })).result.value;

    fs.mkdirSync(path.join(__dirname, 'docs'), { recursive: true });
    for (const { file, hash, width, height, scale } of shots) {
      await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: scale, mobile: width < 600 });
      await send('Page.navigate', { url: 'about:blank' });
      await send('Page.navigate', { url: pathToFileURL(demo) + hash });
      // Чекаємо на всі видимі зображення, але не довше 15 секунд.
      const pending = `[...document.images].filter((i) => i.getBoundingClientRect().top < innerHeight && !i.naturalWidth).length`;
      const ready = `!!document.querySelector('main h1') && document.images.length > 0 && !${pending}`;
      let ok = false;
      for (let i = 0; i < 75 && !ok; i++) {
        await sleep(200);
        ok = await read(ready);
      }
      if (!ok) throw Error(`${file}: постери не завантажилися. Перевірте доступ до image.tmdb.org`);
      await sleep(500);
      const { data } = await send('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(path.join(__dirname, 'docs', file), Buffer.from(data, 'base64'));
      console.log(`docs/${file}`);
    }
    socket.close();
  } finally {
    browser.kill();
    await sleep(500);
    fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
