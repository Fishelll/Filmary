import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, input, linkedSignal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SavedMovie } from '../../models/movie';
import { IN_APP } from '../../services/navigation.service';
import { WatchlistService } from '../../services/watchlist.service';
import { IconComponent } from '../icon/icon.component';

@Component({
  selector: 'app-movie-card',
  imports: [RouterLink, DatePipe, DecimalPipe, IconComponent],
  templateUrl: './movie-card.component.html',
  styleUrl: './movie-card.component.css',
})
export class MovieCardComponent {
  readonly movie = input.required<SavedMovie>();
  /** Показати повну дату прем’єри замість року. */
  readonly fullDate = input(false);

  readonly inApp = IN_APP;
  private readonly watchlist = inject(WatchlistService);
  readonly saved = computed(() => this.watchlist.has(this.movie().id));
  /** Стає null, якщо постера немає або він не завантажився. */
  readonly poster = linkedSignal(() => this.movie().poster_path);

  toggle(): void {
    this.watchlist.toggle(this.movie());
  }
}
