export interface Genre {
  id: number;
  name: string;
}

export interface Movie {
  id: number;
  title: string;
  overview: string;
  poster_path: string | null;
  backdrop_path: string | null;
  release_date?: string;
  vote_average: number;
  vote_count: number;
  genre_ids?: number[];
  /** Є в деталях і в демодобірці; списки TMDB тривалості не містять. */
  runtime?: number | null;
}

export interface Page<T> {
  page: number;
  results: T[];
  total_pages: number;
  total_results: number;
}

export interface Video {
  key: string;
  site: string;
  type: string;
  iso_639_1: string;
}

export interface CastMember {
  id: number;
  name: string;
  character: string;
  profile_path: string | null;
}

export interface Review {
  id: string;
  author: string;
  content: string;
  created_at: string;
}

export interface MovieDetails extends Movie {
  tagline: string;
  runtime: number | null;
  budget: number;
  genres: Genre[];
  production_countries: { iso_3166_1: string; name: string }[];
  videos: { results: Video[] };
  credits: { cast: CastMember[] };
  recommendations: Page<Movie>;
}

export interface MovieFilters {
  query: string;
  genre: string;
  year: string;
  sort: string;
  page: number;
}

/** Те, що зберігаємо у списку «Хочу подивитись». */
export type SavedMovie = Pick<
  Movie,
  'id' | 'title' | 'poster_path' | 'release_date' | 'vote_average' | 'vote_count'
>;
