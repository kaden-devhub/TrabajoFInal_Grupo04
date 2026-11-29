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
import { Categoria } from '../../model/categoria';
import { AdminService } from '../../services/admin-service';
import { CategoriaService } from '../../services/categoria-service';
import { mensajeError, normalizar, partirResaltado } from '../../utils/utilidades';
import { pedirConfirmacion } from '../confirm-dialog-component/confirm-dialog-component';
import { CategoriaFormDialogComponent } from '../categoria-form-dialog-component/categoria-form-dialog-component';

// Categorías: listar, crear, editar y eliminar (HU38–HU41)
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
  selector: 'app-admin-categorias-component',
  styleUrl: './admin-categorias-component.css',
  templateUrl: './admin-categorias-component.html',
})
export class AdminCategoriasComponent implements OnInit {
  adminService: AdminService = inject(AdminService);
  categoriaService: CategoriaService = inject(CategoriaService);
  dialog: MatDialog = inject(MatDialog);
  snack: MatSnackBar = inject(MatSnackBar);

  datos = signal<TotalAdmin<Categoria> | null>(null);
  texto = signal('');

  conDescripcion = computed(() => (this.datos()?.detalle ?? []).filter((c) => !!c.descripcion?.trim()).length);

  filtradas = computed(() => {
    const q = normalizar(this.texto().trim());
    const lista = (this.datos()?.detalle ?? []).filter(
      (c) => !q || normalizar(`${c.nombre} ${c.descripcion ?? ''}`).includes(q),
    );
    return lista.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  });

  partes = (t: string) => partirResaltado(t, this.texto());

  ngOnInit() {
    this.cargar();
  }

  // GET /api/administradores/categorias
  cargar() {
    this.adminService.total<Categoria>('categorias').subscribe({
      next: (d) => this.datos.set(d),
      error: (e) => {
        this.datos.set({ total: 0, detalle: [] });
        this.avisar(mensajeError(e));
      },
    });
  }

  nueva() {
    this.abrirFormulario({});
  }

  editar(c: Categoria) {
    this.abrirFormulario(c);
  }

  private abrirFormulario(categoria: Partial<Categoria>) {
    this.dialog
      .open(CategoriaFormDialogComponent, { width: '440px', data: categoria })
      .afterClosed()
      .subscribe((ok) => ok && this.cargar());
  }

  // Pide confirmación y luego DELETE /api/categorias/{id}
  eliminar(c: Categoria) {
    pedirConfirmacion(this.dialog, {
      titulo: 'Eliminar categoría',
      mensaje: `¿Eliminar la categoría "${c.nombre}"?`,
      confirmar: 'Eliminar',
      icono: 'delete',
      peligro: true,
    }).subscribe(() =>
      this.categoriaService.eliminar(c.id).subscribe({
        next: () => {
          this.avisar('Categoría eliminada');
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
