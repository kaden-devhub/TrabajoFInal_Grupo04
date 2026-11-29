import { Component, computed, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { Router } from '@angular/router';
import { MatButton, MatIconButton } from '@angular/material/button';
import { MatCard, MatCardActions, MatCardContent } from '@angular/material/card';
import { MatDialog } from '@angular/material/dialog';
import { MatFormField, MatLabel, MatPrefix, MatSuffix } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInput } from '@angular/material/input';
import { MatProgressBar } from '@angular/material/progress-bar';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTooltip } from '@angular/material/tooltip';
import { MedicamentoBusqueda } from '../../model/medicamento';
import { MedicamentoService } from '../../services/medicamento-service';
import { mensajeError } from '../../utils/utilidades';
import { MedicamentoFormDialogComponent } from '../medicamento-form-dialog-component/medicamento-form-dialog-component';
import { OfertaDialogComponent } from '../oferta-dialog-component/oferta-dialog-component';

// Catálogo de medicamentos: buscar, registrar, editar y crear oferta (HU22, HU30, HU42)
@Component({
  imports: [
    CurrencyPipe,
    MatButton,
    MatIconButton,
    MatCard,
    MatCardActions,
    MatCardContent,
    MatFormField,
    MatLabel,
    MatPrefix,
    MatSuffix,
    MatInput,
    MatIcon,
    MatProgressBar,
    MatTooltip,
  ],
  selector: 'app-farmacia-medicamentos-component',
  styleUrl: './farmacia-medicamentos-component.css',
  templateUrl: './farmacia-medicamentos-component.html',
})
export class FarmaciaMedicamentosComponent {
  medicamentoService: MedicamentoService = inject(MedicamentoService);
  dialog: MatDialog = inject(MatDialog);
  router: Router = inject(Router);
  snack: MatSnackBar = inject(MatSnackBar);

  nombre = signal('');
  buscando = signal(false);
  resultados = signal<MedicamentoBusqueda[] | null>(null); // null = todavía no buscó
  ultimaBusqueda = signal('');

  // Cifras de la cabecera, calculadas con lo que devolvió la búsqueda
  encontrados = computed(() => this.resultados()?.length ?? 0);
  conOfertas = computed(() => (this.resultados() ?? []).filter((m) => m.farmacias.length > 0).length);
  nFarmacias = computed(() => {
    const ids = new Set<number>();
    for (const m of this.resultados() ?? []) for (const o of m.farmacias) ids.add(o.idFarmacia);
    return ids.size;
  });

  // GET /api/medicamentos/buscar?nombre=
  buscar() {
    const nombre = this.nombre().trim();
    if (!nombre) {
      this.avisar('Escribe el nombre de un medicamento');
      return;
    }
    this.buscando.set(true);
    this.medicamentoService.buscar(nombre).subscribe({
      next: (lista) => {
        this.resultados.set(lista);
        this.ultimaBusqueda.set(nombre);
        this.buscando.set(false);
      },
      error: (e) => {
        this.resultados.set([]);
        this.ultimaBusqueda.set(nombre);
        this.buscando.set(false);
        this.avisar(mensajeError(e));
      },
    });
  }

  limpiar() {
    this.nombre.set('');
    this.resultados.set(null);
    this.ultimaBusqueda.set('');
  }

  // Precio más bajo publicado para el medicamento (null si nadie lo tiene con stock)
  minimo(m: MedicamentoBusqueda): number | null {
    return m.farmacias.length ? Math.min(...m.farmacias.map((o) => o.precio)) : null;
  }

  registrar() {
    this.abrirFormulario();
  }

  editar(m: MedicamentoBusqueda) {
    this.abrirFormulario(m.id);
  }

  private abrirFormulario(id?: number) {
    this.dialog
      .open(MedicamentoFormDialogComponent, { width: '600px', data: { id } })
      .afterClosed()
      .subscribe((m) => {
        if (!m) return;
        // Muestra el medicamento recién guardado
        this.nombre.set(m.nombre);
        this.buscar();
      });
  }

  // Abre el diálogo de nueva oferta y, al publicar, lleva a "Mis ofertas"
  crearOferta(m: MedicamentoBusqueda) {
    this.dialog
      .open(OfertaDialogComponent, {
        width: '440px',
        data: { modo: 'crear', idMedicamento: m.id, nombre: m.nombre },
      })
      .afterClosed()
      .subscribe((ok) => ok && this.router.navigate(['/farmacia/ofertas']));
  }

  private avisar(mensaje: string) {
    this.snack.open(mensaje, 'OK', { duration: 3000 });
  }
}
