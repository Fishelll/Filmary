/**
 * Спільна логіка для локального посередника і функції Vercel.
 * Ключ приходить зі змінної середовища і ніколи не повертається у відповіді.
 */
const upstream = process.env.TMDB_URL ?? 'https://api.themoviedb.org/3';

/** Відкриваємо лише ті адреси та параметри, які справді потрібні застосунку. */
const allowedPath =
  /^\/(genre\/movie\/list|discover\/movie|search\/movie|movie\/\d+(\/reviews)?)$/;
const allowedParams = [
  'language', 'page', 'query', 'sort_by', 'primary_release_year',
  'primary_release_date.gte', 'primary_release_date.lte', 'with_genres',
  'with_runtime.gte', 'with_runtime.lte', 'vote_count.gte',
  'append_to_response', 'include_video_language',
];

const failure = (status, error) => ({ status, body: JSON.stringify({ error }) });

export async function requestTmdb(method, path, search, token) {
  if (method !== 'GET' || !allowedPath.test(path)) return failure(404, 'not found');
  if (!token) return failure(500, 'TMDB_TOKEN is not set');

  const params = new URLSearchParams();
  for (const name of allowedParams) {
    const value = search.get(name);
    if (value !== null) params.set(name, value);
  }
  const headers = { accept: 'application/json' };
  // TMDB видає два ключі: короткий API Key і довгий Read Access Token. Підходить будь-який.
  if (/^[0-9a-f]{32}$/i.test(token)) params.set('api_key', token);
  else headers.authorization = `Bearer ${token}`;

  try {
    const answer = await fetch(`${upstream}${path}?${params}`, {
      headers,
      signal: AbortSignal.timeout(8_000),
    });
    // Тіло помилки TMDB не передаємо, щоб не розкривати зайвого.
    if (!answer.ok) return failure(answer.status === 404 ? 404 : 502, `TMDB ${answer.status}`);
    return { status: 200, body: await answer.text() };
  } catch {
    return failure(502, 'TMDB is unavailable');
  }
}
