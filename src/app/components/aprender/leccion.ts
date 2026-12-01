import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, DestroyRef, ElementRef, inject, OnInit, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subscription } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatRadioModule } from '@angular/material/radio';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { mensajeErrorApi } from '../../utils/error-api';
import { AutenticacionService } from '../../services/autenticacion.service';
import { IdiomaService } from '../../services/idioma.service';
import { TraducirPipe } from '../../i18n/traducir.pipe';
import { todasRespondidas, claveEtiquetaCategoria, iconoAprender, parrafos } from '../../utils/aprendizaje';
import { MicroleccionService } from '../../services/microleccion.service';
import { DetalleMicroleccion, ResultadoQuiz } from '../../models/microleccion';
import { NotificacionStore } from '../../services/notificacion.store';
import { Esqueleto } from '../compartido/esqueleto';

// An opened micro-lesson or tip (US34) and its quiz (US35). The API grades the answers.
@Component({
  selector: 'app-leccion',
  imports: [RouterLink, MatButtonModule, MatCardModule, MatIconModule, MatProgressBarModule, MatRadioModule, TraducirPipe, Esqueleto],
  templateUrl: './leccion.html',
  styleUrl: './leccion.css',
})
export class Leccion implements OnInit {
  private service = inject(MicroleccionService);
  private router = inject(Router);
  private snackBar = inject(MatSnackBar);
  private auth = inject(AutenticacionService);
  private notifications = inject(NotificacionStore);
  readonly i18n = inject(IdiomaService);

  private route = inject(ActivatedRoute); // /learn/:id
  private destroyRef = inject(DestroyRef);
  private loadSub?: Subscription;

  readonly detail = signal<DetalleMicroleccion | null>(null);
  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);
  readonly locked = signal(false);
  readonly answers = signal<Record<number, string>>({});
  readonly sending = signal(false);
  readonly result = signal<ResultadoQuiz | null>(null);
  readonly favoriteBusy = signal(false);

  readonly parrafos = computed(() => parrafos(this.detail()?.contenido));
  readonly canSend = computed(() => todasRespondidas(this.detail()?.preguntas ?? [], this.answers()) && !this.sending());
  readonly answeredCount = computed(() => Object.keys(this.answers()).length);
  readonly categoryLabel = claveEtiquetaCategoria;
  readonly icon = iconoAprender;

  private resultBox = viewChild<ElementRef<HTMLElement>>('resultBox');

  ngOnInit(): void {
    // Angular reuses this component when only the id changes (/learn/1 -> /learn/4 with Back/Forward):
    // the id is read on every change, not once, so the page never shows the previous lesson
    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => this.load(Number(params.get('id'))));
  }

  private load(id: number): void {
    // A typed address like /learn/abc goes back to the list instead of showing a technical error
    if (!Number.isInteger(id) || id <= 0) {
      this.router.navigate(['/learn']);
      return;
    }
    // Start clean: no answers, result or error of the previous lesson
    this.loadSub?.unsubscribe();
    this.detail.set(null);
    this.answers.set({});
    this.result.set(null);
    this.locked.set(false);
    this.loadError.set(null);
    this.loading.set(true);
    this.loadSub = this.service.open(id).subscribe({
      next: (detail) => {
        this.detail.set(detail);
        this.loading.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.loading.set(false);
        // US33: locked content -> the API answers 403 with the condition to unlock it
        this.locked.set(err.status === 403);
        this.loadError.set(mensajeErrorApi(err, this.i18n.t('form.error')));
      },
    });
  }

  choose(idPregunta: number, letter: string): void {
    this.answers.update((a) => ({ ...a, [idPregunta]: letter }));
  }

  send(): void {
    const d = this.detail();
    if (!d || !this.canSend()) return;
    this.sending.set(true);
    this.service.sendQuiz(d.resumen.idMicroleccion, this.answers()).subscribe({
      next: (result) => {
        this.sending.set(false);
        this.result.set(result);
        if (result.aprobado) {
          this.detail.update((x) => (x ? { ...x, resumen: { ...x.resumen, aprobado: true, mejorPuntaje: Math.max(result.puntaje, x.resumen.mejorPuntaje ?? 0) } } : x));
        }
        // New points and medals: refresh the user (points on the dashboard) and the bell
        if (result.puntosGanados > 0 || result.logrosDesbloqueados.length > 0) {
          this.auth.loadCurrentUser().subscribe();
          this.notifications.refresh();
        }
        // Move the focus to the result so screen readers and keyboard users find it
        setTimeout(() => this.resultBox()?.nativeElement.focus());
      },
      error: (err) => {
        this.sending.set(false);
        this.snackBar.open(mensajeErrorApi(err, this.i18n.t('form.error')), 'OK', { duration: 6000 });
      },
    });
  }

  retry(): void {
    this.result.set(null);
    this.answers.set({});
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  toggleFavorite(): void {
    const d = this.detail();
    if (!d) return;
    this.favoriteBusy.set(true);
    this.service.toggleFavorite(d.resumen.idMicroleccion).subscribe({
      next: (r) => {
        this.favoriteBusy.set(false);
        this.detail.set({ ...d, resumen: { ...d.resumen, favorito: r.favorito } });
        this.snackBar.open(this.i18n.t(r.favorito ? 'learn.favoriteAdded' : 'learn.favoriteRemoved', { count: r.totalFavoritos }), 'OK', { duration: 3000 });
      },
      error: (err) => {
        this.favoriteBusy.set(false);
        this.snackBar.open(mensajeErrorApi(err, this.i18n.t('form.error')), 'OK', { duration: 5000 });
      },
    });
  }

  back(): void {
    this.router.navigate(['/learn']);
  }
}
