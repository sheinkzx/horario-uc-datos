/*
=====================================================================
  PROPÓSITO
  - Mostrar los prerrequisitos, restricciones y equivalencias de un
    ramo en un cuadro que se abre sobre la página.

  DESCRIPCIÓN
  - Muestra los cuatro datos tal como los publica la UC.
  - Las siglas dentro del texto se pueden tocar para buscar ese ramo.
  - Se cierra con la X, con la tecla Esc o tocando fuera del cuadro.
=====================================================================
*/
import { useEffect, useRef } from "react";
import { IconoQuitar } from "./Iconos.jsx";

// Filas del cuadro, en el mismo orden que el buscador oficial
const FILAS = [
  { clave: "Prerrequisitos", titulo: "Prerrequisitos" },
  { clave: "Relación entre prerrequisitos y restricciones", titulo: "Relación entre prerrequisitos y restricciones" },
  { clave: "Restricciones", titulo: "Restricciones" },
  { clave: "Equivalencias", titulo: "Equivalencias" }
];

// Algo que parece sigla de ramo, por ejemplo MAT1620 o ACT101A
const PATRON_SIGLA = /\b([A-Z]{3,4}\d{3,4}[A-Z]?)\b/g;

// Convierte el texto en partes, con las siglas como botones
function TextoConSiglas({ texto, alBuscar }) {
  const partes = [];
  let ultimo = 0;
  for (const coincidencia of texto.matchAll(PATRON_SIGLA)) {
    if (coincidencia.index > ultimo) {
      partes.push(texto.slice(ultimo, coincidencia.index));
    }
    const sigla = coincidencia[1];
    partes.push(
      <button
        type="button"
        className="sigla-requisito"
        key={coincidencia.index}
        onClick={function () { alBuscar(sigla); }}
        title={"Buscar " + sigla}
      >
        {sigla}
      </button>
    );
    ultimo = coincidencia.index + sigla.length;
  }
  if (ultimo < texto.length) {
    partes.push(texto.slice(ultimo));
  }
  return <>{partes}</>;
}

export default function Requisitos({ sigla, nombre, requisitos, error, alCerrar, alBuscar }) {
  const dialogo = useRef(null);

  // Se abre como ventana modal apenas aparece en pantalla
  useEffect(function () {
    const elemento = dialogo.current;
    if (elemento && !elemento.open) {
      elemento.showModal();
    }
  }, []);

  // Tocar el fondo oscuro (fuera del cuadro) también lo cierra
  function alTocar(evento) {
    if (evento.target === dialogo.current) {
      alCerrar();
    }
  }

  let contenido = <p className="mensaje">Cargando requisitos…</p>;
  if (error) {
    contenido = <p className="mensaje error">{error}</p>;
  } else if (requisitos) {
    const datos = requisitos[sigla];
    if (!datos) {
      contenido = <p className="mensaje">No hay información de requisitos para este ramo.</p>;
    } else {
      contenido = (
        <dl className="tabla-requisitos">
          {FILAS.map(function (fila) {
            let valor = datos[fila.clave];
            if (!valor) {
              valor = "No tiene";
            }
            let clase = "";
            if (valor === "No tiene") {
              clase = "sin-dato";
            }
            return (
              <div className="fila-requisito" key={fila.clave}>
                <dt>{fila.titulo}</dt>
                <dd className={clase}>
                  <TextoConSiglas texto={valor} alBuscar={alBuscar} />
                </dd>
              </div>
            );
          })}
        </dl>
      );
    }
  }

  return (
    <dialog
      ref={dialogo}
      className="dialogo-requisitos"
      onClose={alCerrar}
      onClick={alTocar}
      aria-labelledby="titulo-requisitos"
    >
      <div className="dialogo-cuerpo">
        <div className="dialogo-cabecera">
          <h2 id="titulo-requisitos">
            <span className="sigla">{sigla}</span> {nombre}
          </h2>
          <button type="button" className="boton-icono" onClick={alCerrar} aria-label="Cerrar">
            <IconoQuitar />
          </button>
        </div>
        {contenido}
      </div>
    </dialog>
  );
}
