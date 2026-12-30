/**
 * Функція Vercel. Адресу /api/discover/movie правило з vercel.json
 * передає сюди як /api/tmdb?path=discover/movie.
 */
import { requestTmdb } from '../server/tmdb.mjs';

export default async function handler(request, response) {
  const { pathname, searchParams } = new URL(request.url ?? '/', 'http://localhost');
  const path =
    searchParams.get('path') ??
    [request.query?.path ?? pathname.replace(/^\/api\//, '')].flat().join('/');
  const { status, body } = await requestTmdb(
    request.method,
    `/${path}`,
    searchParams,
    process.env.TMDB_TOKEN?.trim(),
  );
  const headers = { 'content-type': 'application/json; charset=utf-8' };
  // Однакові запити годину віддає кеш Vercel, тож TMDB не отримує зайвого навантаження.
  headers['cache-control'] =
    status === 200 ? 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400' : 'no-store';
  response.writeHead(status, headers);
  response.end(body);
}
