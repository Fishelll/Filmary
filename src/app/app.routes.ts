import { Routes } from '@angular/router';
import { MovieListComponent } from './pages/movie-list/movie-list.component';

export const routes: Routes = [
  { path: '', component: MovieListComponent, title: 'Filmary: каталог фільмів' },
  {
    path: 'movie/:id',
    title: 'Фільм · Filmary',
    loadComponent: () =>
      import('./pages/movie-details/movie-details.component').then((m) => m.MovieDetailsComponent),
  },
  {
    path: 'calendar',
    title: "Прем'єри · Filmary",
    loadComponent: () =>
      import('./pages/calendar/calendar.component').then((m) => m.CalendarComponent),
  },
  {
    path: 'watchlist',
    title: 'Мій список · Filmary',
    loadComponent: () =>
      import('./pages/watchlist/watchlist.component').then((m) => m.WatchlistComponent),
  },
  {
    path: '**',
    title: 'Сторінку не знайдено · Filmary',
    loadComponent: () =>
      import('./pages/not-found/not-found.component').then((m) => m.NotFoundComponent),
  },
];
