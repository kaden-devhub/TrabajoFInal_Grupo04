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
import { ClientePublico } from '../../model/cliente';
import { AdminService } from '../../services/admin-service';
import { mensajeError, normalizar, partirResaltado } from '../../utils/utilidades';
import { pedirConfirmacion } from '../confirm-dialog-component/confirm-dialog-component';

// Clientes registrados y eliminación de cuentas (HU56)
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
  selector: 'app-admin-clientes-component',
  styleUrl: './admin-clientes-component.css',
  templateUrl: './admin-clientes-component.html',
})
export class AdminClientesComponent implements OnInit {
  adminService: AdminService = inject(AdminService);
  dialog: MatDialog = inject(MatDialog);
  snack: MatSnackBar = inject(MatSnackBar);

  datos = signal<TotalAdmin<ClientePublico> | null>(null);
  texto = signal('');

  filtrados = computed(() => {
    const q = normalizar(this.texto().trim());
    const lista = (this.datos()?.detalle ?? []).filter(
      (c) => !q || normalizar(`${c.nombre} ${c.apellidos} ${c.correo}`).includes(q),
    );
    return lista.sort((a, b) => `${a.nombre} ${a.apellidos}`.localeCompare(`${b.nombre} ${b.apellidos}`, 'es'));
  });

  partes = (t: string) => partirResaltado(t, this.texto());

  ngOnInit() {
    this.cargar();
  }

  // GET /api/administradores/clientes
  cargar() {
    this.adminService.total<ClientePublico>('clientes').subscribe({
      next: (d) => this.datos.set(d),
      error: (e) => {
        this.datos.set({ total: 0, detalle: [] });
        this.avisar(mensajeError(e));
      },
    });
  }

  inicial(c: ClientePublico): string {
    return (c.nombre.trim()[0] ?? '?').toUpperCase();
  }

  // Pide confirmación y luego DELETE /api/administradores/clientes/{id}
  eliminar(c: ClientePublico) {
    pedirConfirmacion(this.dialog, {
      titulo: 'Eliminar cliente',
      mensaje: `¿Eliminar la cuenta de ${c.nombre} ${c.apellidos}? Se borrarán sus favoritos y calificaciones.`,
      confirmar: 'Eliminar',
      icono: 'delete',
      peligro: true,
    }).subscribe(() =>
      this.adminService.eliminarCliente(c.id!).subscribe({
        next: () => {
          this.avisar('Cliente eliminado');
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
