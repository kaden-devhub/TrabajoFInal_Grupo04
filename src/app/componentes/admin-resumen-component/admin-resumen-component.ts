import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { MatAnchor, MatButton } from '@angular/material/button';
import { MatCard, MatCardActions, MatCardContent } from '@angular/material/card';
import { MatIcon } from '@angular/material/icon';
import { MatProgressBar } from '@angular/material/progress-bar';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ClaveAdmin } from '../../model/admin';
import { AdminService } from '../../services/admin-service';
import { mensajeError } from '../../utils/utilidades';

interface Kpi {
  clave: ClaveAdmin;
  etiqueta: string;
  icono: string;
  color: string; // clase del icono: '', 'verde', 'morado', 'amarillo' o 'cian'
  ruta?: string; // pantalla donde se gestiona (las ofertas no tienen pantalla propia)
  total?: number;
}

// Resumen de la plataforma: totales de farmacias, ofertas, clientes, categorías y medicamentos (HU34, HU36, HU37, HU46, HU50)
@Component({
  imports: [RouterLink, MatAnchor, MatButton, MatCard, MatCardActions, MatCardContent, MatIcon, MatProgressBar],
  selector: 'app-admin-resumen-component',
  styleUrl: './admin-resumen-component.css',
  templateUrl: './admin-resumen-component.html',
})
export class AdminResumenComponent implements OnInit {
  adminService: AdminService = inject(AdminService);
  snack: MatSnackBar = inject(MatSnackBar);

  cargando = signal(true);
  kpis = signal<Kpi[]>([
    { clave: 'farmacias', etiqueta: 'Farmacias activas', icono: 'store', color: 'verde', ruta: '/admin/farmacias' },
    { clave: 'ofertas', etiqueta: 'Ofertas publicadas', icono: 'sell', color: '' },
    { clave: 'clientes', etiqueta: 'Clientes registrados', icono: 'group', color: 'morado', ruta: '/admin/clientes' },
    { clave: 'categorias', etiqueta: 'Categorías', icono: 'category', color: 'amarillo', ruta: '/admin/categorias' },
    { clave: 'medicamentos', etiqueta: 'Medicamentos', icono: 'medication', color: 'cian', ruta: '/admin/medicamentos' },
  ]);

  ngOnInit() {
    this.cargar();
  }

  // GET /api/administradores/{farmacias|ofertas|clientes|categorias|medicamentos}
  cargar() {
    this.cargando.set(true);
    const actuales = this.kpis();
    forkJoin(actuales.map((k) => this.adminService.total(k.clave))).subscribe({
      next: (respuestas) => {
        this.kpis.set(actuales.map((k, i) => ({ ...k, total: respuestas[i].total })));
        this.cargando.set(false);
      },
      error: (e) => {
        this.cargando.set(false);
        this.snack.open(mensajeError(e), 'OK', { duration: 3000 });
      },
    });
  }
}
