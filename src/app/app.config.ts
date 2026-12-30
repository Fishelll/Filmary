import { registerLocaleData } from '@angular/common';
import { provideHttpClient } from '@angular/common/http';
import localeUk from '@angular/common/locales/uk';
import { ApplicationConfig, LOCALE_ID, provideZoneChangeDetection } from '@angular/core';
import { provideRouter, withHashLocation, withInMemoryScrolling } from '@angular/router';
import { environment } from '../environments/environment';
import { routes } from './app.routes';
import { DemoService } from './services/demo.service';
import { MoviesService } from './services/movies.service';

registerLocaleData(localeUk);

export const appConfig: ApplicationConfig = {
  providers: [
    environment.apiUrl ? [] : { provide: MoviesService, useClass: DemoService },
    provideZoneChangeDetection({ eventCoalescing: true }),
    // Прокруткою керує NavigationService, тут потрібні лише події Scroll.
    provideRouter(routes, withHashLocation(), withInMemoryScrolling()),
    provideHttpClient(),
    { provide: LOCALE_ID, useValue: 'uk' },
  ],
};
