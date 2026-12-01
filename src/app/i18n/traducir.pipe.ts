import { inject, Pipe, PipeTransform } from '@angular/core';
import { IdiomaService } from '../services/idioma.service';

// Use in templates: {{ 'nav.dashboard' | t }}
// pure: false so the text is recalculated when the language signal changes
@Pipe({ name: 't', pure: false })
export class TraducirPipe implements PipeTransform {
  private i18n = inject(IdiomaService);

  transform(key: string, params?: Record<string, string | number>): string {
    return this.i18n.t(key, params);
  }
}
