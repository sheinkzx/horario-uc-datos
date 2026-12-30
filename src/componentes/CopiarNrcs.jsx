/*
=====================================================================
  PROPÓSITO
  - Mostrar un cuadro modal con una tabla de los cursos del horario
    para seleccionar cuáles copiar y enviar sus NRCs al portapapeles
    uno por uno (ideal para el historial Win + V) o de forma individual.

  DESCRIPCIÓN
  - Permite seleccionar o deseleccionar cursos con casillas.
  - Cada fila tiene su propio botón para copiar ese NRC individualmente.
  - El botón "Copiar 1 × 1" copia cada NRC seleccionado en secuencia con
    una breve pausa para que el historial del portapapeles guarde cada
    código por separado, mostrando progreso en vivo y opción de detener.
  - Incluye también "Copiar lista" para copiar todos los seleccionados
    en un solo texto (uno por línea).
=====================================================================
*/
import { useEffect, useMemo, useRef, useState } from "react";
import { IconoCheck, IconoCopiar, IconoQuitar } from "./Iconos.jsx";

// Pausa entre cada copia en modo 1 x 1 para que el historial del sistema (ej. Win + V)
// alcance a registrar cada NRC como una entrada independiente.
const PAUSA_COPIA_MS = 450;

export async function copiarAlPortapapeles(texto) {
  const valor = String(texto);
  if (typeof navigator !== "undefined" && navigator.clipboard && navigator.clipboard.writeText) {
    try {
      await navigator.clipboard.writeText(valor);
      return true;
    } catch {
      // Intenta respaldo con textarea si el navegador bloquea la API moderna
    }
  }
  try {
    const area = document.createElement("textarea");
    area.value = valor;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.top = "-9999px";
    area.style.left = "-9999px";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}

function esperar(ms) {
  return new Promise(function (resolve) {
    setTimeout(resolve, ms);
  });
}

export default function CopiarNrcs({ items, modoGrupo, alCerrar }) {
  const dialogo = useRef(null);
  const cancelarRef = useRef(false);
  const timerIndividualRef = useRef(null);

  // Lista normalizada: { seccion, duenos? }
  const filas = useMemo(function () {
    return (items || []).map(function (item) {
      if (item && item.seccion && typeof item.seccion === "object") {
        return { seccion: item.seccion, duenos: item.duenos || [] };
      }
      return { seccion: item, duenos: [] };
    });
  }, [items]);

  const [seleccionados, setSeleccionados] = useState(function () {
    const inicial = new Set();
    for (const fila of filas) {
      inicial.add(fila.seccion.nrc);
    }
    return inicial;
  });

  // NRCs ya copiados durante esta apertura del cuadro (para llevar el control visual)
  const [copiados, setCopiados] = useState(function () { return new Set(); });
  // NRC que muestra feedback recién copiado
  const [recienCopiado, setRecienCopiado] = useState(null);
  // Estado de la copia secuencial 1 x 1
  const [copiandoUnoPorUno, setCopiandoUnoPorUno] = useState(false);
  const [nrcEnCurso, setNrcEnCurso] = useState(null);
  const [progreso, setProgreso] = useState({ actual: 0, total: 0 });
  const [estadoMensaje, setEstadoMensaje] = useState("");
  const [error, setError] = useState("");

  useEffect(function () {
    const elemento = dialogo.current;
    if (elemento && !elemento.open) {
      elemento.showModal();
    }
    return function () {
      cancelarRef.current = true;
      if (timerIndividualRef.current) {
        clearTimeout(timerIndividualRef.current);
      }
    };
  }, []);

  // Mantiene la selección sincronizada si cambian los cursos
  useEffect(function () {
    setSeleccionados(function (prev) {
      const validos = new Set(filas.map(function (f) { return f.seccion.nrc; }));
      const siguiente = new Set();
      for (const nrc of prev) {
        if (validos.has(nrc)) {
          siguiente.add(nrc);
        }
      }
      return siguiente;
    });
  }, [filas]);

  const filasSeleccionadas = useMemo(function () {
    return filas.filter(function (f) { return seleccionados.has(f.seccion.nrc); });
  }, [filas, seleccionados]);

  const todosSeleccionados = filas.length > 0 && filasSeleccionadas.length === filas.length;
  const algunosSeleccionados = filasSeleccionadas.length > 0 && !todosSeleccionados;

  function alternarTodos() {
    if (copiandoUnoPorUno) {
      return;
    }
    if (todosSeleccionados) {
      setSeleccionados(new Set());
    } else {
      setSeleccionados(new Set(filas.map(function (f) { return f.seccion.nrc; })));
    }
  }

  function alternarUno(nrc) {
    if (copiandoUnoPorUno) {
      return;
    }
    setSeleccionados(function (prev) {
      const siguiente = new Set(prev);
      if (siguiente.has(nrc)) {
        siguiente.delete(nrc);
      } else {
        siguiente.add(nrc);
      }
      return siguiente;
    });
  }

  async function copiarIndividual(seccion) {
    if (copiandoUnoPorUno) {
      return;
    }
    setError("");
    const ok = await copiarAlPortapapeles(seccion.nrc);
    if (!ok) {
      setError("No se pudo acceder al portapapeles. Intenta copiar el código manualmente.");
      return;
    }
    setCopiados(function (prev) {
      const siguiente = new Set(prev);
      siguiente.add(seccion.nrc);
      return siguiente;
    });
    setRecienCopiado(seccion.nrc);
    setEstadoMensaje("NRC " + seccion.nrc + " (" + seccion.sigla + "-" + seccion.seccion + ") copiado al portapapeles.");
    if (timerIndividualRef.current) {
      clearTimeout(timerIndividualRef.current);
    }
    timerIndividualRef.current = setTimeout(function () {
      setRecienCopiado(null);
    }, 1600);
  }

  async function copiarUnoPorUno() {
    if (copiandoUnoPorUno || filasSeleccionadas.length === 0) {
      return;
    }
    cancelarRef.current = false;
    setError("");
    setCopiandoUnoPorUno(true);
    const listaCopiar = filasSeleccionadas.slice();
    const total = listaCopiar.length;
    setProgreso({ actual: 0, total: total });

    let copiadosExito = 0;
    for (let i = 0; i < total; i++) {
      if (cancelarRef.current) {
        break;
      }
      const seccion = listaCopiar[i].seccion;
      setNrcEnCurso(seccion.nrc);
      setProgreso({ actual: i + 1, total: total });
      setEstadoMensaje(
        "Copiando " + (i + 1) + " de " + total + ": NRC " + seccion.nrc + " (" + seccion.sigla + "-" + seccion.seccion + ")…"
      );

      const ok = await copiarAlPortapapeles(seccion.nrc);
      if (!ok) {
        setError("El navegador bloqueó el acceso al portapapeles en el NRC " + seccion.nrc + ". Puedes copiarlos individualmente desde la tabla.");
        break;
      }
      copiadosExito += 1;
      setCopiados(function (prev) {
        const siguiente = new Set(prev);
        siguiente.add(seccion.nrc);
        return siguiente;
      });

      if (i < total - 1 && !cancelarRef.current) {
        await esperar(PAUSA_COPIA_MS);
      }
    }

    setNrcEnCurso(null);
    setCopiandoUnoPorUno(false);

    if (cancelarRef.current) {
      setEstadoMensaje("Copia detenida (" + copiadosExito + " de " + total + " copiados).");
    } else if (copiadosExito === total) {
      setEstadoMensaje(
        total === 1
          ? "Listo: se copió 1 NRC al portapapeles."
          : "Listo: se copiaron " + total + " NRCs uno por uno al portapapeles."
      );
    }
  }

  function detenerCopia() {
    cancelarRef.current = true;
  }

  async function copiarListaJunta() {
    if (copiandoUnoPorUno || filasSeleccionadas.length === 0) {
      return;
    }
    setError("");
    const texto = filasSeleccionadas.map(function (f) { return f.seccion.nrc; }).join("\n");
    const ok = await copiarAlPortapapeles(texto);
    if (!ok) {
      setError("No se pudo acceder al portapapeles. Intenta copiarlos individualmente.");
      return;
    }
    setCopiados(function (prev) {
      const siguiente = new Set(prev);
      for (const f of filasSeleccionadas) {
        siguiente.add(f.seccion.nrc);
      }
      return siguiente;
    });
    const n = filasSeleccionadas.length;
    setEstadoMensaje(
      n === 1
        ? "Se copió 1 NRC al portapapeles."
        : "Se copiaron los " + n + " NRCs juntos (uno por línea)."
    );
  }

  function cerrar() {
    cancelarRef.current = true;
    alCerrar();
  }

  function alTocarFondo(evento) {
    if (evento.target === dialogo.current) {
      cerrar();
    }
  }

  return (
    <dialog
      ref={dialogo}
      className="dialogo-nrcs"
      onClose={cerrar}
      onClick={alTocarFondo}
      aria-labelledby="titulo-copiar-nrcs"
    >
      <div className="dialogo-cuerpo">
        <div className="dialogo-cabecera">
          <div className="dialogo-titulo-grupo">
            <h2 id="titulo-copiar-nrcs">Copiar NRCs</h2>
            <span className="total">
              {filasSeleccionadas.length} de {filas.length} {filas.length === 1 ? "curso" : "cursos"}
            </span>
          </div>
          <button type="button" className="boton-icono" onClick={cerrar} aria-label="Cerrar">
            <IconoQuitar />
          </button>
        </div>

        <p className="ayuda nrcs-descripcion">
          Selecciona los cursos que quieras copiar. <strong>Copiar 1 × 1</strong> envía cada NRC por separado al portapapeles (ideal para usar con el historial <code>Win + V</code> al tomar ramos), o copia cualquiera individualmente.
        </p>

        <div className="nrcs-tabla-contenedor">
          <table className="tabla-nrcs">
            <thead>
              <tr>
                <th scope="col" className="col-check">
                  <input
                    type="checkbox"
                    checked={todosSeleccionados}
                    ref={function (el) {
                      if (el) {
                        el.indeterminate = algunosSeleccionados;
                      }
                    }}
                    disabled={copiandoUnoPorUno}
                    onChange={alternarTodos}
                    aria-label={todosSeleccionados ? "Deseleccionar todos los cursos" : "Seleccionar todos los cursos"}
                  />
                </th>
                <th scope="col">Curso</th>
                <th scope="col" className="col-nrc">NRC</th>
                <th scope="col" className="col-accion">Copiar</th>
              </tr>
            </thead>
            <tbody>
              {filas.map(function (fila) {
                const s = fila.seccion;
                const marcada = seleccionados.has(s.nrc);
                const enCurso = nrcEnCurso === s.nrc;
                const yaCopiado = copiados.has(s.nrc);
                const recien = recienCopiado === s.nrc;

                let claseFila = "";
                if (enCurso) {
                  claseFila = "fila-en-curso";
                } else if (!marcada) {
                  claseFila = "fila-sin-seleccion";
                }

                return (
                  <tr key={s.nrc} className={claseFila}>
                    <td className="col-check">
                      <input
                        type="checkbox"
                        checked={marcada}
                        disabled={copiandoUnoPorUno}
                        onChange={function () { alternarUno(s.nrc); }}
                        aria-label={"Seleccionar " + s.sigla + "-" + s.seccion}
                      />
                    </td>
                    <td
                      className="col-curso"
                      onClick={function () { alternarUno(s.nrc); }}
                    >
                      <div className="nrc-curso-principal">
                        <strong>{s.sigla}-{s.seccion}</strong>
                        <span className="nrc-curso-nombre">{s.nombre}</span>
                      </div>
                      {modoGrupo && fila.duenos.length > 0 && (
                        <div className="nrc-curso-duenos">
                          {fila.duenos.map(function (p) {
                            return p.nombre + (p.esYo ? " (tú)" : "");
                          }).join(", ")}
                        </div>
                      )}
                    </td>
                    <td className="col-nrc">
                      <span className={"codigo-nrc" + (yaCopiado ? " copiado" : "")}>
                        {s.nrc}
                      </span>
                    </td>
                    <td className="col-accion">
                      <button
                        type="button"
                        className={"boton-copiar-uno" + (recien || enCurso ? " copiado" : yaCopiado ? " listo" : "")}
                        disabled={copiandoUnoPorUno}
                        onClick={function () { copiarIndividual(s); }}
                        title={"Copiar NRC " + s.nrc}
                      >
                        {recien || enCurso || yaCopiado ? <IconoCheck /> : <IconoCopiar />}
                        <span>{enCurso ? "Copiando…" : recien ? "Copiado" : yaCopiado ? "Copiado" : "Copiar"}</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {error && <p className="mensaje error nrcs-estado">{error}</p>}
        {!error && estadoMensaje && (
          <p className={"mensaje nrcs-estado" + (copiandoUnoPorUno ? " en-curso" : "")} role="status" aria-live="polite">
            {estadoMensaje}
            {copiandoUnoPorUno && progreso.total > 0 && (
              <span className="nrcs-progreso"> ({progreso.actual}/{progreso.total})</span>
            )}
          </p>
        )}

        <div className="nrcs-pie">
          <button
            type="button"
            className="boton-grupo"
            disabled={copiandoUnoPorUno || filasSeleccionadas.length === 0}
            onClick={copiarListaJunta}
            title="Copia todos los NRCs seleccionados en un solo texto (uno por línea)"
          >
            <IconoCopiar />
            <span>Copiar todos juntos</span>
          </button>

          <div className="nrcs-pie-derecha">
            {copiandoUnoPorUno ? (
              <button type="button" className="boton-grupo peligro" onClick={detenerCopia}>
                Detener
              </button>
            ) : (
              <button type="button" className="boton-grupo" onClick={cerrar}>
                Cerrar
              </button>
            )}
            <button
              type="button"
              className="boton-grupo primario boton-copiar-secuencia"
              disabled={copiandoUnoPorUno || filasSeleccionadas.length === 0}
              onClick={copiarUnoPorUno}
            >
              <IconoCopiar />
              <span>
                {copiandoUnoPorUno
                  ? "Copiando " + progreso.actual + "/" + progreso.total + "…"
                  : "Copiar 1 × 1 (" + filasSeleccionadas.length + ")"}
              </span>
            </button>
          </div>
        </div>
      </div>
    </dialog>
  );
}
