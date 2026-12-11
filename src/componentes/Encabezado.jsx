/*
=====================================================================
  PROPÓSITO
  - Mostrar el título y permitir cambiar entre horarios guardados.

  DESCRIPCIÓN
  - Muestra una pestaña por cada horario armado.
  - Permite copiar el horario actual o borrarlo.
=====================================================================
*/
export default function Encabezado({ nombres, activo, alElegir, alCopiar, alBorrar }) {
  return (
    <header className="encabezado">
      <div className="marca">
        <h1>BuscaCursos Zero</h1>
        <span className="periodo">2027-1</span>
      </div>
      <nav className="pestanas" aria-label="Horarios guardados">
        {nombres.map(function (nombre) {
          return (
            <button
              key={nombre}
              type="button"
              aria-pressed={nombre === activo}
              onClick={function () { alElegir(nombre); }}
            >
              {nombre}
            </button>
          );
        })}
        <button type="button" className="accion" onClick={alCopiar}>Copiar horario</button>
        {nombres.length > 1 && (
          <button type="button" className="accion" onClick={alBorrar}>Borrar horario</button>
        )}
      </nav>
    </header>
  );
}
