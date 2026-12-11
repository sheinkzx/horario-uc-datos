/*
=====================================================================
  PROPÓSITO
  - Listar los ramos del horario y sus evaluaciones.

  DESCRIPCIÓN
  - "Mis cursos": cada ramo con su NRC, nombre y profesores, con
    botones para buscarlo de nuevo o quitarlo.
  - Suma créditos y cursos.
  - "Mis evaluaciones": pruebas publicadas, agrupadas por ramo.
=====================================================================
*/
import { IconoLupa, IconoQuitar } from "./Iconos.jsx";
import Evaluaciones from "./Evaluaciones.jsx";

function MisCursos({ lista, alQuitar, alBuscar }) {
  let creditos = 0;
  let faltanCreditos = false;
  for (const s of lista) {
    if (s.creditos === null || s.creditos === undefined) {
      faltanCreditos = true;
    } else {
      creditos += Number(s.creditos) || 0;
    }
  }

  let textoCursos = lista.length + " cursos";
  if (lista.length === 1) {
    textoCursos = "1 curso";
  }
  let textoTotal = textoCursos + ", " + creditos + " créditos";
  if (faltanCreditos) {
    textoTotal = textoCursos;
  }

  let contenido = (
    <p className="vacio">
      <span className="solo-escritorio">Todavía no agregas ramos. Búscalos a la izquierda y aprieta Agregar.</span>
      <span className="solo-movil">Todavía no agregas ramos. Búscalos en Buscar y aprieta Agregar.</span>
    </p>
  );
  if (lista.length > 0) {
    contenido = (
      <ul className="lista-cursos">
        {lista.map(function (s) {
          let profesores = "Profesor por confirmar";
          if (s.profesores.length > 0) {
            profesores = s.profesores.join(" y ");
          }
          return (
            <li key={s.nrc}>
              <div className="curso-texto">
                <p className="curso-linea">
                  <strong>{s.sigla}-{s.seccion}</strong>
                  <span>{s.nombre}</span>
                </p>
                <p className="curso-detalle">NRC {s.nrc}, {profesores}</p>
              </div>
              <div className="curso-acciones">
                <button
                  type="button"
                  className="boton-icono"
                  aria-label={"Buscar otras secciones de " + s.sigla}
                  title="Ver otras secciones"
                  onClick={function () { alBuscar(s.sigla); }}
                >
                  <IconoLupa />
                </button>
                <button
                  type="button"
                  className="boton-icono quitar"
                  aria-label={"Quitar " + s.sigla}
                  title="Quitar del horario"
                  onClick={function () { alQuitar(s); }}
                >
                  <IconoQuitar />
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <div className="tarjeta">
      <div className="tarjeta-cabecera">
        <h2>Mis cursos</h2>
        {lista.length > 0 && <span className="total">{textoTotal}</span>}
      </div>
      {contenido}
    </div>
  );
}

export default function Resumen({ lista, alQuitar, alBuscar }) {
  return (
    <div className="resumen">
      <MisCursos lista={lista} alQuitar={alQuitar} alBuscar={alBuscar} />
      <Evaluaciones lista={lista} />
    </div>
  );
}