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
import { FarmaciaPublica } from '../../model/farmacia';
import { AdminService } from '../../services/admin-service';
import { mensajeError, normalizar, partirResaltado } from '../../utils/utilidades';
import { pedirConfirmacion } from '../confirm-dialog-component/confirm-dialog-component';

// Farmacias activas y baja de farmacias (HU57)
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
  selector: 'app-admin-farmacias-component',
  styleUrl: './admin-farmacias-component.css',
  templateUrl: './admin-farmacias-component.html',
})
export class AdminFarmaciasComponent implements OnInit {
  adminService: AdminService = inject(AdminService);
  dialog: MatDialog = inject(MatDialog);
  snack: MatSnackBar = inject(MatSnackBar);

  datos = signal<TotalAdmin<FarmaciaPublica> | null>(null);
  texto = signal('');
  distrito = signal('');

  // Cuántas farmacias hay en cada distrito (para los filtros rápidos)
  distritos = computed(() => {
    const cuenta = new Map<string, number>();
    for (const f of this.datos()?.detalle ?? []) cuenta.set(f.distrito, (cuenta.get(f.distrito) ?? 0) + 1);
    return [...cuenta.entries()].sort(([a], [b]) => a.localeCompare(b, 'es')).map(([nombre, n]) => ({ nombre, n }));
  });

  hayFiltros = computed(() => !!this.texto().trim() || !!this.distrito());

  filtradas = computed(() => {
    const q = normalizar(this.texto().trim());
    const distrito = this.distrito();
    const lista = (this.datos()?.detalle ?? []).filter(
      (f) =>
        (!distrito || f.distrito === distrito) &&
        (!q || normalizar(`${f.nombre} ${f.licencia} ${f.distrito} ${f.telefono ?? ''}`).includes(q)),
    );
    return lista.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  });

  partes = (t: string) => partirResaltado(t, this.texto());

  ngOnInit() {
    this.cargar();
  }

  // GET /api/administradores/farmacias
  cargar() {
    this.adminService.total<FarmaciaPublica>('farmacias').subscribe({
      next: (d) => this.datos.set(d),
      error: (e) => {
        this.datos.set({ total: 0, detalle: [] });
        this.avisar(mensajeError(e));
      },
    });
  }

  elegirDistrito(nombre: string) {
    this.distrito.set(this.distrito() === nombre ? '' : nombre);
  }

  limpiarFiltros() {
    this.texto.set('');
    this.distrito.set('');
  }

  inicial(f: FarmaciaPublica): string {
    return (f.nombre.trim()[0] ?? '?').toUpperCase();
  }

  // Pide confirmación y luego DELETE /api/administradores/farmacias/{id}
  darDeBaja(f: FarmaciaPublica) {
    pedirConfirmacion(this.dialog, {
      titulo: 'Dar de baja',
      mensaje: `¿Dar de baja a "${f.nombre}"? Dejará de aparecer y no podrá iniciar sesión.`,
      confirmar: 'Dar de baja',
      icono: 'block',
      peligro: true,
    }).subscribe(() =>
      this.adminService.bajaFarmacia(f.id!).subscribe({
        next: () => {
          this.avisar('Farmacia dada de baja');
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
