import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, ValidatorFn, Validators } from '@angular/forms';
import { maxDosDecimales } from '../../utils/validadores';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { Observable } from 'rxjs';
import { mensajeErrorApi } from '../../utils/error-api';
import { COLORES_CATEGORIA, ICONOS_CATEGORIA, iconoCategoria } from '../../utils/iconos-categoria';
import { IdiomaService } from '../../services/idioma.service';
import { TraducirPipe } from '../../i18n/traducir.pipe';
import { DefinicionCampo, OpcionSelect, ConfiguracionRecurso } from '../../models/configuracion-recurso';

export interface DatosFormularioRecurso {
  config: ConfiguracionRecurso;
  item: Record<string, any> | null; // null = new record
  initial?: Record<string, unknown>; // values already filled in a new record (e.g. the month of the budget view)
}

// Dialog with a reactive form built from the field definitions of the page
@Component({
  selector: 'app-formulario-recurso-dialog',
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatCheckboxModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    TraducirPipe,
  ],
  templateUrl: './formulario-recurso-dialog.html',
  styleUrl: './formulario-recurso-dialog.css',
})
export class FormularioRecursoDialog {
  private dialogRef = inject(MatDialogRef<FormularioRecursoDialog>);
  private i18n = inject(IdiomaService);
  readonly data = inject<DatosFormularioRecurso>(MAT_DIALOG_DATA);

  readonly fields = this.data.config.fields.filter((f) => f.inForm !== false);
  readonly isEdit = this.data.item !== null;
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly form = this.buildForm();
  readonly icons = ICONOS_CATEGORIA;

  // Palette of the color fields. A record saved before with another color shows it too, first.
  paletteFor(value: unknown): { hex: string; name: string }[] {
    const current = typeof value === 'string' ? value.toUpperCase() : '';
    const known = COLORES_CATEGORIA.some((c) => c.hex === current);
    return /^#[0-9A-F]{6}$/.test(current) && !known
      ? [{ hex: current, name: 'color.current' }, ...COLORES_CATEGORIA]
      : COLORES_CATEGORIA;
  }

  isChosen(value: unknown, hex: string): boolean {
    return typeof value === 'string' && value.toUpperCase() === hex;
  }
  // Color chosen in the same form (categories): the selected icon is shown with it
  readonly currentColor = () => {
    const color = this.form.get('colorHexCategoria')?.value;
    return typeof color === 'string' && /^#[0-9A-Fa-f]{6}$/.test(color) ? color : null;
  };

  constructor() {
    // When the user corrects the data, the API error of the previous attempt no longer applies
    this.form.valueChanges.subscribe(() => this.error.set(null));
    // A dependent select (merchant) is emptied when its choice does not belong to the new parent (category)
    for (const field of this.fields.filter((f) => f.filterBy)) {
      this.form.get(field.filterBy!)?.valueChanges.subscribe(() => {
        const control = this.form.get(field.key)!;
        if (control.value !== null && !this.optionsFor(field).some((o) => o.value === control.value)) {
          control.setValue(null);
        }
      });
    }
  }

  // Options of a select. With filterBy, only the ones of the value chosen in that other field.
  optionsFor(field: DefinicionCampo): OpcionSelect[] {
    const all = field.options?.() ?? [];
    if (!field.filterBy) return all;
    const parent = this.form.get(field.filterBy)?.value;
    return parent === null || parent === undefined || parent === '' ? all : all.filter((o) => o.group === parent);
  }

  // One FormControl per field, with its validators
  private buildForm(): FormGroup {
    const controls: Record<string, FormControl> = {};
    for (const field of this.fields) {
      const validators: ValidatorFn[] = [];
      if (field.required) validators.push(field.type === 'checkbox' ? Validators.requiredTrue : Validators.required);
      if (field.min !== undefined) validators.push(Validators.min(field.min));
      if (field.max !== undefined) validators.push(Validators.max(field.max));
      if (field.maxLength) validators.push(Validators.maxLength(field.maxLength));
      if (field.pattern) validators.push(Validators.pattern(field.pattern));
      // Amounts in soles: at most 2 decimals (cents)
      if (field.format === 'currency') validators.push(maxDosDecimales);
      let initial = this.data.item?.[field.key] ?? this.data.initial?.[field.key] ?? (field.type === 'checkbox' ? false : null);
      // Old categories have an image URL: the gallery starts on the same generic icon the table shows
      if (field.type === 'icon') initial = iconoCategoria(initial);
      controls[field.key] = new FormControl(initial, validators);
    }
    return new FormGroup(controls);
  }

  errorFor(field: DefinicionCampo): string {
    const control = this.form.get(field.key);
    if (!control?.errors) return '';
    if (control.errors['required']) return this.i18n.t('form.required');
    if (control.errors['min']) return this.i18n.t('form.min', { min: this.limit(field, field.min) });
    if (control.errors['max']) return this.i18n.t('form.max', { max: this.limit(field, field.max) });
    if (control.errors['cents']) return this.i18n.t('form.cents');
    return this.i18n.t('form.pattern');
  }

  // Amounts with thousands separators ("1,000,000"); other numbers, like the year, as they are ("2031")
  private limit(field: DefinicionCampo, value = 0): string {
    if (field.format !== 'currency') return String(value);
    return new Intl.NumberFormat(this.i18n.locale(), { maximumFractionDigits: 2 }).format(value);
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { config, item } = this.data;
    // Final body = previous record (when editing) + defaults (idUsuario) + form values
    const body = { ...(item ?? {}), ...(config.defaults?.() ?? {}), ...this.form.getRawValue() };
    const request: Observable<unknown> = this.isEdit ? config.service.update(body) : config.service.create(body);

    this.saving.set(true);
    this.error.set(null);
    request.subscribe({
      // The page receives the API response (for example, a budget alert)
      next: (response) => this.dialogRef.close({ response, body }),
      error: (err) => {
        this.saving.set(false);
        this.error.set(mensajeErrorApi(err, this.i18n.t('form.error')));
      },
    });
  }
}
