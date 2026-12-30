/** Локальний посередник для розробки: TMDB_TOKEN=... npm run api */
import http from 'node:http';
import { requestTmdb } from './tmdb.mjs';

const token = process.env.TMDB_TOKEN?.trim();
const port = Number(process.env.PORT ?? 8787);

if (!token) {
  console.error('Задайте змінну середовища TMDB_TOKEN.');
  process.exit(1);
}

http
  .createServer(async (request, response) => {
    const { pathname, searchParams } = new URL(request.url ?? '/', 'http://localhost');
    const { status, body } = await requestTmdb(request.method, pathname, searchParams, token);
    response.writeHead(status, { 'content-type': 'application/json; charset=utf-8' });
    response.end(body);
  })
  .listen(port, '127.0.0.1', () => console.log(`TMDB proxy: http://localhost:${port}`));
