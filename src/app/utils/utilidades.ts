// El backend responde { fecha, estado, mensaje, errores? }
export function mensajeError(e: any): string {
  if (e?.status === 0) {
    return 'No se pudo conectar con el servidor';
  }
  const cuerpo = e?.error;
  if (cuerpo?.errores?.length) {
    return cuerpo.errores.join('. ');
  }
  return cuerpo?.mensaje || e?.message || 'Ocurrió un error';
}

// Etiqueta de stock: agotado / pocas unidades / disponible
export function claseStock(n: number): string {
  return n <= 0 ? 'agotado' : n <= 10 ? 'poco' : 'ok';
}

export function textoStock(n: number): string {
  return n <= 0 ? 'Agotado' : n <= 10 ? `Quedan ${n}` : `${n} disp.`;
}

// Arma el arreglo [1..5] para pintar estrellas
export const ESTRELLAS = [1, 2, 3, 4, 5];

// Quita tildes y pasa a minúsculas para que "Jesus Maria" encuentre "Jesús María"
export function normalizar(s: string): string {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

// Parte un texto en trozos para resaltar lo que escribió la persona en el buscador
export function partirResaltado(texto: string, busqueda: string): { t: string; m: boolean }[] {
  const q = busqueda.trim();
  if (!q) return [{ t: texto, m: false }];
  const nt = normalizar(texto);
  const i = nt.indexOf(normalizar(q));
  if (i < 0 || nt.length !== texto.length) return [{ t: texto, m: false }];
  return [
    { t: texto.slice(0, i), m: false },
    { t: texto.slice(i, i + q.length), m: true },
    { t: texto.slice(i + q.length), m: false },
  ].filter((p) => p.t);
}

// "Actualizada hoy", "hace 3 días"… a partir de la fecha de actualización de una oferta
export function haceCuanto(fecha: string): string {
  const ms = Date.now() - new Date(fecha).getTime();
  if (Number.isNaN(ms)) return '';
  const d = Math.floor(ms / 86_400_000);
  if (d <= 0) return 'Actualizada hoy';
  if (d === 1) return 'Actualizada ayer';
  if (d < 7) return `Actualizada hace ${d} días`;
  const f = new Date(fecha).toLocaleDateString('es-PE', { day: '2-digit', month: 'short', year: 'numeric' });
  return `Actualizada el ${f}`;
}
