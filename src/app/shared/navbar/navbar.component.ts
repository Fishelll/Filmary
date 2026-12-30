import { DOCUMENT } from '@angular/common';
import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { environment } from '../../../environments/environment';
import { SearchBarService } from '../../services/search-bar.service';
import { ThemeService } from '../../services/theme.service';
import { WatchlistService } from '../../services/watchlist.service';
import { IconComponent, IconName } from '../icon/icon.component';

interface Section {
  path: string;
  label: string;
  icon: IconName;
}

@Component({
  selector: 'app-navbar',
  imports: [RouterLink, RouterLinkActive, IconComponent],
  templateUrl: './navbar.component.html',
  styleUrl: './navbar.component.css',
})
export class NavbarComponent {
  private readonly router = inject(Router);
  private readonly document = inject(DOCUMENT);
  private readonly searchBar = inject(SearchBarService);
  readonly theme = inject(ThemeService);
  readonly watchlist = inject(WatchlistService);

  /** У демо немає даних про майбутні прем’єри. */
  readonly hasCalendar = !!environment.apiUrl;
  readonly sections: Section[] = [
    { path: '/', label: 'Каталог', icon: 'grid' },
    { path: '/pick', label: 'Підбір', icon: 'sparkle' },
    { path: '/watchlist', label: 'Мій список', icon: 'bookmark' },
  ];
  /** Каталог живе на «/», тому збіг шляху має бути точним. Фільтри не заважають. */
  readonly match = {
    paths: 'exact',
    queryParams: 'ignored',
    fragment: 'ignored',
    matrixParams: 'ignored',
  } as const;

  async search(): Promise<void> {
    this.searchBar.open.set(true);
    const onCatalog = this.router.url.split('?')[0] === '/';
    if (!onCatalog) await this.router.navigate(['/']);
    // Поле з'являється після перемальовування, тож чекаємо наступний кадр.
    requestAnimationFrame(() => this.document.getElementById('catalog-search')?.focus());
  }
}
