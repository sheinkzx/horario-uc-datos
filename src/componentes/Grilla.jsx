/*
=====================================================================
  PROPÓSITO
  - Dibujar el horario semanal por módulos, al estilo de "Mi Horario"
    del buscador de cursos UC.

  DESCRIPCIÓN
  - Muestra una fila por módulo, con la pausa de almuerzo marcada.
  - Pinta cada clase según su tipo (cátedra, ayudantía, etc.).
  - Marca los topes y muestra con borde punteado la sección que se
    está mirando en el buscador.
  - En el celular oculta la columna del sábado si no tiene clases,
    para que la semana quepa sin deslizar hacia el lado.
=====================================================================
*/
import { DIAS_LARGOS, MODULOS, TIPOS, formatoHora } from "../horario.js";

const LETRAS_DIAS = ["L", "M", "W", "J", "V", "S"];

// El almuerzo va después del módulo 4
const MODULO_ANTES_ALMUERZO = 4;

function Clase({ entrada }) {
  let clase = "clase tipo-" + entrada.categoria;
  if (entrada.esVista) {
    clase += " vista";
  }
  if (entrada.tope) {
    clase += " tope";
  }

  let detalle = entrada.seccion.nombre + ", " + entrada.bloque.tipoNombre;
  if (entrada.bloque.sala) {
    detalle += ", sala " + entrada.bloque.sala;
  }

  return (
    <div className={clase} title={detalle}>
      <span className="clase-sigla">{entrada.seccion.sigla}</span>
      <span className="clase-seccion">-{entrada.seccion.seccion}</span>
    </div>
  );
}

export default function Grilla({ celdas, topes }) {
  let textoTopes = topes.length + " topes";
  if (topes.length === 1) {
    textoTopes = "1 tope";
  }

  // Revisa si alguna clase cae el sábado (última columna)
  let haySabado = false;
  for (const fila of celdas) {
    if (fila[5] && fila[5].length > 0) {
      haySabado = true;
    }
  }
  let claseTabla = "tabla-horario";
  if (!haySabado) {
    claseTabla += " sin-sabado";
  }

  const filas = [];
  MODULOS.forEach(function (modulo, m) {
    filas.push(
      <tr key={modulo.numero}>
        <th scope="row" className="hora">{formatoHora(modulo.inicio)}</th>
        {celdas[m].map(function (celda, d) {
          return (
            <td key={d}>
              {celda.map(function (entrada, i) {
                return <Clase key={entrada.seccion.nrc + "-" + i} entrada={entrada} />;
              })}
            </td>
          );
        })}
      </tr>
    );
    if (modulo.numero === MODULO_ANTES_ALMUERZO) {
      filas.push(
        <tr key="almuerzo" className="almuerzo">
          <th scope="row" className="hora">13:30</th>
          <td colSpan={5}>Almuerzo</td>
          {/* Celda aparte para el sábado, así se puede ocultar en el celular */}
          <td className="almuerzo-sabado"></td>
        </tr>
      );
    }
  });

  return (
    <div className="tarjeta">
      <div className="tarjeta-cabecera">
        <h2>Semana</h2>
        {topes.length > 0 && (
          <span className="insignia-tope">{textoTopes}</span>
        )}
      </div>

      <div className="tabla-contenedor">
        <table className={claseTabla}>
          <thead>
            <tr>
              <th aria-hidden="true"></th>
              {LETRAS_DIAS.map(function (letra, d) {
                return <th key={letra} scope="col" title={DIAS_LARGOS[d]}>{letra}</th>;
              })}
            </tr>
          </thead>
          <tbody>{filas}</tbody>
        </table>
      </div>

      <ul className="leyenda">
        {TIPOS.map(function (tipo) {
          return (
            <li key={tipo.clave}>
              <span className={"muestra tipo-" + tipo.clave}></span>
              {tipo.nombre}
            </li>
          );
        })}
      </ul>

      {topes.length > 0 && (
        <ul className="lista-topes">
          {topes.map(function (t, i) {
            return (
              <li key={i}>
                Tope el {DIAS_LARGOS[t.dia]} a las {formatoHora(MODULOS[t.modulo - 1].inicio)}: {t.siglas.join(" con ")}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}