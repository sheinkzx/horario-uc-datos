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
import { DIAS_LARGOS, esEvaluacion, formatoHora } from "../horario.js";
import { IconoLupa, IconoQuitar } from "./Iconos.jsx";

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

function MisEvaluaciones({ lista }) {
  const grupos = [];
  for (const s of lista) {
    const pruebas = s.bloques.filter(esEvaluacion);
    if (pruebas.length > 0) {
      grupos.push({ s: s, pruebas: pruebas });
    }
  }

  let contenido = <p className="vacio">Tus ramos aún no tienen pruebas publicadas.</p>;
  if (grupos.length > 0) {
    contenido = (
      <>
        {grupos.map(function (g) {
          return (
            <div className="grupo-pruebas" key={g.s.nrc}>
              <h3>{g.s.sigla}-{g.s.seccion}</h3>
              <ul>
                {g.pruebas.map(function (b, i) {
                  let dia = b.dias.map(function (d) { return DIAS_LARGOS[d]; }).join(", ");
                  if (!dia) {
                    dia = "día por publicar";
                  }
                  let hora = "";
                  if (b.inicio && b.fin) {
                    hora = ", " + formatoHora(b.inicio) + "–" + formatoHora(b.fin);
                  }
                  return (
                    <li key={i}>
                      <span className="prueba-nombre">{b.tipoNombre}</span>
                      <span className="prueba-cuando">{dia}{hora}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
        <p className="ayuda">Solo se sabe el día de la semana; la fecha exacta no viene en el archivo.</p>
      </>
    );
  }

  return (
    <div className="tarjeta">
      <div className="tarjeta-cabecera">
        <h2>Mis evaluaciones</h2>
      </div>
      {contenido}
    </div>
  );
}

export default function Resumen({ lista, alQuitar, alBuscar }) {
  return (
    <div className="resumen">
      <MisCursos lista={lista} alQuitar={alQuitar} alBuscar={alBuscar} />
      <MisEvaluaciones lista={lista} />
    </div>
  );
}