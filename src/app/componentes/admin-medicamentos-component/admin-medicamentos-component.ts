import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { MatButton, MatIconButton } from '@angular/material/button';
import { MatCard } from '@angular/material/card';
import { MatDialog } from '@angular/material/dialog';
import { MatFormField, MatLabel, MatPrefix, MatSuffix } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInput } from '@angular/material/input';
import { MatProgressBar } from '@angular/material/progress-bar';
import { MatSnackBar } from '@angular/material/snack-bar';
import { TotalAdmin } from '../../model/admin';
import { Medicamento } from '../../model/medicamento';
import { AdminService } from '../../services/admin-service';
import { MedicamentoService } from '../../services/medicamento-service';
import { mensajeError, normalizar, partirResaltado } from '../../utils/utilidades';
import { pedirConfirmacion } from '../confirm-dialog-component/confirm-dialog-component';

// Valor del filtro rápido para los medicamentos que no tienen categoría
const SIN_CATEGORIA = '__sin_categoria__';

// Catálogo de medicamentos y eliminación (HU32)
@Component({
  imports: [
    MatButton,
    MatIconButton,
    MatCard,
    MatFormField,
    MatLabel,
    MatPrefix,
    MatSuffix,
    MatInput,
    MatIcon,
    MatProgressBar,
  ],
  selector: 'app-admin-medicamentos-component',
  styleUrl: './admin-medicamentos-component.css',
  templateUrl: './admin-medicamentos-component.html',
})
export class AdminMedicamentosComponent implements OnInit {
  adminService: AdminService = inject(AdminService);
  medicamentoService: MedicamentoService = inject(MedicamentoService);
  dialog: MatDialog = inject(MatDialog);
  snack: MatSnackBar = inject(MatSnackBar);

  sinCategoria = SIN_CATEGORIA;

  datos = signal<TotalAdmin<Medicamento> | null>(null);
  texto = signal('');
  categoria = signal('');

  // Cuántos medicamentos tiene cada categoría (para los filtros rápidos)
  categorias = computed(() => {
    const cuenta = new Map<string, number>();
    for (const m of this.datos()?.detalle ?? []) {
      if (m.nombreCategoria) cuenta.set(m.nombreCategoria, (cuenta.get(m.nombreCategoria) ?? 0) + 1);
    }
    return [...cuenta.entries()].sort(([a], [b]) => a.localeCompare(b, 'es')).map(([nombre, n]) => ({ nombre, n }));
  });

  nSinCategoria = computed(() => (this.datos()?.detalle ?? []).filter((m) => !m.nombreCategoria).length);

  hayFiltros = computed(() => !!this.texto().trim() || !!this.categoria());

  filtrados = computed(() => {
    const q = normalizar(this.texto().trim());
    const cat = this.categoria();
    const lista = (this.datos()?.detalle ?? []).filter(
      (m) =>
        (!cat || (cat === SIN_CATEGORIA ? !m.nombreCategoria : m.nombreCategoria === cat)) &&
        (!q ||
          normalizar(`${m.nombreComercial ?? ''} ${m.nombre} ${m.concentracion ?? ''} ${m.nombreCategoria ?? ''}`).includes(q)),
    );
    const titulo = (m: Medicamento) => m.nombreComercial || m.nombre;
    return lista.sort((a, b) => titulo(a).localeCompare(titulo(b), 'es'));
  });

  partes = (t: string) => partirResaltado(t, this.texto());

  ngOnInit() {
    this.cargar();
  }

  // GET /api/administradores/medicamentos
  cargar() {
    this.adminService.total<Medicamento>('medicamentos').subscribe({
      next: (d) => this.datos.set(d),
      error: (e) => {
        this.datos.set({ total: 0, detalle: [] });
        this.avisar(mensajeError(e));
      },
    });
  }

  elegirCategoria(valor: string) {
    this.categoria.set(this.categoria() === valor ? '' : valor);
  }

  limpiarFiltros() {
    this.texto.set('');
    this.categoria.set('');
  }

  // Pide confirmación y luego DELETE /api/medicamentos/{id}
  eliminar(m: Medicamento) {
    pedirConfirmacion(this.dialog, {
      titulo: 'Eliminar medicamento',
      mensaje: `¿Eliminar "${m.nombre}" del catálogo? Se borrarán también sus ofertas y favoritos.`,
      confirmar: 'Eliminar',
      icono: 'delete',
      peligro: true,
    }).subscribe(() =>
      this.medicamentoService.eliminar(m.id).subscribe({
        next: () => {
          this.avisar('Medicamento eliminado');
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
