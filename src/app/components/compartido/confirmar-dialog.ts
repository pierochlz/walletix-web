import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { TraducirPipe } from '../../i18n/traducir.pipe';

// Optional texts (already translated). Without data it is the usual "delete this record?" dialog.
export interface DatosConfirmacion {
  title?: string;
  text?: string;
  confirm?: string;
}

// "Are you sure?" dialog. Closes with true when the user confirms.
@Component({
  selector: 'app-confirmar-dialog',
  imports: [MatDialogModule, MatButtonModule, TraducirPipe],
  template: `
    <h2 mat-dialog-title>{{ data?.title ?? ('form.confirmTitle' | t) }}</h2>
    <mat-dialog-content>
      <p>{{ data?.text ?? ('form.confirmText' | t) }}</p>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button [mat-dialog-close]="false" cdkFocusInitial>{{ 'form.no' | t }}</button>
      <button mat-flat-button class="danger" [mat-dialog-close]="true">{{ data?.confirm ?? ('form.yes' | t) }}</button>
    </mat-dialog-actions>
  `,
})
export class ConfirmarDialog {
  readonly data = inject<DatosConfirmacion | null>(MAT_DIALOG_DATA, { optional: true });
}
