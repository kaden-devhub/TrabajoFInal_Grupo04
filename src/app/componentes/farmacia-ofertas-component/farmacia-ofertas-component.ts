import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatAnchor, MatButton, MatIconButton } from '@angular/material/button';
import { MatCard, MatCardActions, MatCardContent } from '@angular/material/card';
import { MatDialog } from '@angular/material/dialog';
import { MatFormField, MatLabel, MatPrefix, MatSuffix } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInput } from '@angular/material/input';
import { MatProgressBar } from '@angular/material/progress-bar';
import { MatOption, MatSelect } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTooltip } from '@angular/material/tooltip';
import { CalificacionesFarmacia } from '../../model/calificacion';
import { Oferta } from '../../model/oferta';
import { AuthService } from '../../services/auth.service';
import { FarmaciaService } from '../../services/farmacia-service';
import { OfertaService } from '../../services/oferta-service';
import { claseStock, haceCuanto, mensajeError, normalizar, partirResaltado } from '../../utils/utilidades';
import { pedirConfirmacion } from '../confirm-dialog-component/confirm-dialog-component';
import { OfertaDialogComponent } from '../oferta-dialog-component/oferta-dialog-component';

type FiltroStock = 'todos' | 'ok' | 'poco' | 'agotado';
type Orden = 'recientes' | 'precio-asc' | 'precio-desc' | 'nombre';

// Mis ofertas: resumen, filtros, lista, editar precio/stock y eliminar (HU43, HU29, HU45, HU31)
@Component({
  imports: [
    CurrencyPipe,
    RouterLink,
    MatAnchor,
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
    MatSelect,
    MatOption,
    MatIcon,
    MatProgressBar,
    MatTooltip,
  ],
  selector: 'app-farmacia-ofertas-component',
  styleUrl: './farmacia-ofertas-component.css',
  templateUrl: './farmacia-ofertas-component.html',
})
export class FarmaciaOfertasComponent implements OnInit {
  auth: AuthService = inject(AuthService);
  ofertaService: OfertaService = inject(OfertaService);
  farmaciaService: FarmaciaService = inject(FarmaciaService);
  dialog: MatDialog = inject(MatDialog);
  snack: MatSnackBar = inject(MatSnackBar);

  ofertas = signal<Oferta[] | null>(null); // null = todavía cargando
  calificaciones = signal<CalificacionesFarmacia | null>(null);

  // Filtros (se aplican en el momento)
  texto = signal('');
  stock = signal<FiltroStock>('todos');
  orden = signal<Orden>('recientes');

  todas = computed(() => this.ofertas() ?? []);
  agotadas = computed(() => this.todas().filter((o) => o.stock <= 0).length);
  activas = computed(() => this.todas().length - this.agotadas());
  nBuenStock = computed(() => this.todas().filter((o) => o.stock > 10).length);
  nPocoStock = computed(() => this.todas().filter((o) => o.stock > 0 && o.stock <= 10).length);

  hayFiltros = computed(() => !!this.texto().trim() || this.stock() !== 'todos');

  visibles = computed(() => {
    const q = normalizar(this.texto().trim());
    const filtro = this.stock();
    const lista = this.todas().filter(
      (o) =>
        (!q || normalizar(o.nombreMedicamento).includes(q)) &&
        (filtro === 'todos' ||
          (filtro === 'agotado' && o.stock <= 0) ||
          (filtro === 'poco' && o.stock > 0 && o.stock <= 10) ||
          (filtro === 'ok' && o.stock > 10)),
    );
    switch (this.orden()) {
      case 'precio-asc':
        return lista.sort((a, b) => a.precio - b.precio);
      case 'precio-desc':
        return lista.sort((a, b) => b.precio - a.precio);
      case 'nombre':
        return lista.sort((a, b) => a.nombreMedicamento.localeCompare(b.nombreMedicamento, 'es'));
      default:
        return lista.sort((a, b) => b.fechaActualizacion.localeCompare(a.fechaActualizacion));
    }
  });

  claseStock = claseStock;
  hace = (o: Oferta) => haceCuanto(o.fechaActualizacion);
  partes = (nombre: string) => partirResaltado(nombre, this.texto());

  saludo = (this.auth.sesion()?.nombre ?? '').split(' ')[0];

  private get idFarmacia(): number {
    return this.auth.sesion()?.idFarmacia ?? 0;
  }

  ngOnInit() {
    this.cargar();
  }

  // GET /api/farmacias/{id}/ofertas y GET /api/farmacias/{id}/calificaciones
  cargar() {
    this.ofertaService.deFarmacia(this.idFarmacia).subscribe({
      next: (lista) => this.ofertas.set(lista),
      error: (e) => {
        this.ofertas.set([]);
        this.avisar(mensajeError(e));
      },
    });
    this.farmaciaService.calificaciones(this.idFarmacia).subscribe({
      next: (c) => this.calificaciones.set(c),
      error: () => this.calificaciones.set({ total: 0, promedio: null, calificaciones: [] }),
    });
  }

  setStock(valor: FiltroStock) {
    this.stock.set(this.stock() === valor ? 'todos' : valor);
  }

  limpiarFiltros() {
    this.texto.set('');
    this.stock.set('todos');
  }

  editar(o: Oferta) {
    this.dialog
      .open(OfertaDialogComponent, {
        width: '440px',
        data: { modo: 'editar', id: o.id, nombre: o.nombreMedicamento, precio: o.precio, stock: o.stock },
      })
      .afterClosed()
      .subscribe((ok) => ok && this.cargar());
  }

  // Pide confirmación y luego DELETE /api/ofertas/{id}
  eliminar(o: Oferta) {
    pedirConfirmacion(this.dialog, {
      titulo: 'Eliminar oferta',
      mensaje: `¿Eliminar esta oferta de ${o.nombreMedicamento}?`,
      confirmar: 'Eliminar',
      icono: 'delete',
      peligro: true,
    }).subscribe(() =>
      this.ofertaService.eliminar(o.id).subscribe({
        next: () => {
          this.avisar('Oferta eliminada');
          this.cargar();
        },
        error: (e) => this.avisar(mensajeError(e)),
      }),
    );
  }

  private avisar(mensaje: string) {
    this.snack.open(mensaje, 'OK', { duration: 3000 });
  }
}
