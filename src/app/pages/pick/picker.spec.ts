import { Movie } from '../../models/movie';
import { Choice, explain, fitsTime, rank, weightedRating } from './picker';

const film = (id: number, extra: Partial<Movie> = {}): Movie => ({
  id, title: `Фільм ${id}`, overview: '', poster_path: null, backdrop_path: null,
  vote_average: 7, vote_count: 5000, genre_ids: [35], runtime: 100, ...extra,
});
const choice = (extra: Partial<Choice> = {}): Choice => ({
  mood: 'laugh', time: '120', company: 'friends', ...extra,
});
const ids = (movies: Movie[]) => movies.map(({ id }) => id);

describe('правила підбору', () => {
  it('межа 90 хвилин: 90 проходить, 91 ні', () => {
    expect(fitsTime(90, 90)).toBeTrue();
    expect(fitsTime(91, 90)).toBeFalse();
  });

  it('невідома тривалість проходить лише без обмеження', () => {
    for (const runtime of [null, undefined, 0]) {
      expect(fitsTime(runtime, 150)).toBeFalse();
      expect(fitsTime(runtime, null)).toBeTrue();
    }
  });

  it('відкидає чужі жанри та фільми без жанрів', () => {
    const movies = [film(1), film(2, { genre_ids: [27] }), film(3, { genre_ids: undefined })];
    expect(ids(rank(movies, choice()))).toEqual([1]);
  });

  it('висока оцінка з кількома голосами не перемагає надійну', () => {
    const lucky = film(1, { vote_average: 10, vote_count: 3 });
    const solid = film(2, { vote_average: 8, vote_count: 9000 });
    expect(weightedRating(lucky)).toBeLessThan(weightedRating(solid));
    expect(ids(rank([lucky, solid], choice()))).toEqual([2, 1]);
  });

  it('компанія піднімає близький за рейтингом фільм, але не слабкий', () => {
    const adventure = film(1, { vote_average: 7.8, genre_ids: [878, 28, 12] });
    const drama = film(2, { vote_average: 8, genre_ids: [878, 18] });
    const weak = film(3, { vote_average: 5, genre_ids: [878, 28, 12] });
    const movies = [weak, drama, adventure];
    expect(ids(rank(movies, choice({ mood: 'wonder' })))).toEqual([1, 2, 3]);
    expect(ids(rank(movies, choice({ mood: 'wonder', company: 'solo' })))).toEqual([2, 1, 3]);
  });

  it('пояснює вибір лише тим, що справді збіглося', () => {
    expect(explain(film(1, { runtime: 99 }), choice()))
      .toBe('Комедія для компанії · 99 хв · вкладається у 2 години');
    expect(explain(film(1, { genre_ids: [35], runtime: 99 }), choice({ company: 'solo', time: 'any' })))
      .toBe('Комедія · 99 хв');
    expect(explain(film(1, { runtime: null }), choice({ time: 'any' })))
      .toBe('Комедія для компанії · тривалість невідома');
  });
});
