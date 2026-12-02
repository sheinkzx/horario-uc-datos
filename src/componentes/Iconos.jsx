/*
=====================================================================
  PROPÓSITO
  - Reunir los íconos pequeños que usa la aplicación.

  DESCRIPCIÓN
  - Lupa para buscar y equis para quitar, dibujados como imágenes
    vectoriales que toman el color del texto.
=====================================================================
*/
export function IconoLupa() {
  return (
    <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <circle cx="8.5" cy="8.5" r="5.5" />
      <path d="M13 13l4.5 4.5" />
    </svg>
  );
}

export function IconoQuitar() {
  return (
    <svg viewBox="0 0 20 20" width="14" height="14" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
      <path d="M5 5l10 10M15 5L5 15" />
    </svg>
  );
}
