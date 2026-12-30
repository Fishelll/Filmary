import { Movie } from '../../models/movie';

export type MoodKey = 'laugh' | 'love' | 'wonder' | 'thrill';
export type TimeKey = '90' | '120' | '150' | 'any';
export type CompanyKey = 'solo' | 'pair' | 'friends';

export interface Choice {
  mood: MoodKey;
  time: TimeKey;
  company: CompanyKey;
}

export interface Mood {
  key: MoodKey;
  name: string;
  /** Жанри TMDB, від найхарактернішого. */
  genres: readonly number[];
  /** Кадр із фільму, що є в TMDB. Сталий шлях не потребує окремого запиту. */
  backdrop: string;
}

export const MOODS: readonly Mood[] = [
  { key: 'laugh', name: 'Посміятися', genres: [35], backdrop: '/xHDynIimfsgj0ZOs0j5ma8v1vmM.jpg' },
  { key: 'love', name: 'Закохатися', genres: [10749], backdrop: '/nlPCdZlHtRNcF6C9hzUH4ebmV1w.jpg' },
  { key: 'wonder', name: 'Здивуватися', genres: [878, 14, 9648], backdrop: '/8sNiAPPYU14PUepFNeSNGUTiHW.jpg' },
  { key: 'thrill', name: 'Відчути напругу', genres: [53, 27, 80], backdrop: '/hiKmpZMGZsrkA3cdce8a7Dpos1j.jpg' },
];

export interface TimeOption {
  key: TimeKey;
  name: string;
  hint: string;
  limit: number | null;
  /** Частина пояснення: «вкладається у 2 години». */
  fits: string;
}

export const TIMES: readonly TimeOption[] = [
  { key: '90', name: 'До 90 хвилин', hint: 'Короткий вечір', limit: 90, fits: 'вкладається у 1,5 години' },
  { key: '120', name: 'До 120 хвилин', hint: 'Дві години', limit: 120, fits: 'вкладається у 2 години' },
  { key: '150', name: 'До 150 хвилин', hint: 'Дві з половиною години', limit: 150, fits: 'вкладається у 2,5 години' },
  { key: 'any', name: 'Без обмеження', hint: 'Увесь вечір вільний', limit: null, fits: '' },
];

export interface CompanyOption {
  key: CompanyKey;
  name: string;
  hint: string;
  /** Жанри, які трохи піднімаємо в порядку. Решта фільмів лишається у виборі. */
  genres: readonly number[];
  suits: string;
}

export const COMPANIES: readonly CompanyOption[] = [
  { key: 'solo', name: 'Наодинці', hint: 'Вище драми, детективи й фантастика', genres: [18, 9648, 878], suits: 'для перегляду наодинці' },
  { key: 'pair', name: 'Удвох', hint: 'Вище мелодрами, комедії й фентезі', genres: [10749, 35, 14], suits: 'для двох' },
  { key: 'friends', name: 'З друзями', hint: 'Вище комедії, бойовики й пригоди', genres: [35, 28, 12], suits: 'для компанії' },
];

const GENRE_NAMES: Record<number, string> = {
  35: 'Комедія',
  10749: 'Мелодрама',
  878: 'Фантастика',
  14: 'Фентезі',
  9648: 'Детектив',
  53: 'Трилер',
  27: 'Фільм жахів',
  80: 'Кримінальний фільм',
};

/** Середня оцінка і «вага» початкових голосів для зваженого рейтингу. */
const PRIOR_RATING = 6.5;
const PRIOR_VOTES = 500;
/** Надбавка за жанр для компанії: менша за різницю між добрим і слабким фільмом. */
const COMPANY_BONUS = 0.3;
const MAX_BONUSES = 2;

export const moodOf = (choice: Choice) => MOODS.find((mood) => mood.key === choice.mood)!;
export const timeOf = (choice: Choice) => TIMES.find((time) => time.key === choice.time)!;
export const companyOf = (choice: Choice) =>
  COMPANIES.find((company) => company.key === choice.company)!;

/** Невідома тривалість не проходить, щойно задано обмеження. */
export function fitsTime(runtime: number | null | undefined, limit: number | null): boolean {
  return limit === null || (!!runtime && runtime <= limit);
}

/** Рейтинг, який наближається до середнього, коли голосів мало. */
export function weightedRating({ vote_average, vote_count }: Movie): number {
  return (
    (vote_average * vote_count + PRIOR_RATING * PRIOR_VOTES) / (vote_count + PRIOR_VOTES)
  );
}

function companyMatches(movie: Movie, choice: Choice): number {
  const { genres } = companyOf(choice);
  return (movie.genre_ids ?? []).filter((id) => genres.includes(id)).length;
}

/** Відбирає за настроєм і впорядковує за рейтингом з м'якою поправкою на компанію. */
export function rank(movies: readonly Movie[], choice: Choice): Movie[] {
  const { genres } = moodOf(choice);
  const score = (movie: Movie) =>
    weightedRating(movie) + COMPANY_BONUS * Math.min(companyMatches(movie, choice), MAX_BONUSES);
  return movies
    .filter((movie) => movie.genre_ids?.some((id) => genres.includes(id)))
    .map((movie) => ({ movie, score: score(movie) }))
    .sort((a, b) => b.score - a.score || a.movie.id - b.movie.id)
    .map(({ movie }) => movie);
}

/** Пояснення складається лише з того, що справді вплинуло на вибір. */
export function explain(movie: Movie, choice: Choice): string {
  const genre = moodOf(choice).genres.find((id) => movie.genre_ids?.includes(id));
  const name = (genre && GENRE_NAMES[genre]) || 'Фільм';
  const company = companyMatches(movie, choice) ? ` ${companyOf(choice).suits}` : '';
  const time = movie.runtime ? `${movie.runtime} хв` : 'тривалість невідома';
  return [name + company, time, timeOf(choice).fits].filter(Boolean).join(' · ');
}
