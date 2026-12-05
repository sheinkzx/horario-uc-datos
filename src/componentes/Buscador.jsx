/*
=====================================================================
  PROPÓSITO
  - Permitir buscar cursos y agregarlos o quitarlos del horario.

  DESCRIPCIÓN
  - Busca por sigla o por nombre mientras se escribe.
  - Agrupa las secciones por ramo.
  - Al pasar el mouse sobre una sección, avisa para mostrarla en la semana.
  - En pantallas táctiles no se usa la vista previa, porque no existe el mouse.
=====================================================================
*/
import { resumenBloques } from "../horario.js";
import { IconoLupa } from "./Iconos.jsx";

function TarjetaSeccion({ seccion, elegida, alAlternar, alVerPrevia }) {
  let clase = "seccion";
  let textoBoton = "Agregar";
  if (elegida) {
    clase += " elegida";
    textoBoton = "Quitar";
  }

  let profesores = "Profesor por confirmar";
  if (seccion.profesores.length > 0) {
    profesores = seccion.profesores.join(" y ");
  }

  let claseVacantes = "vacantes";
  if (Number(seccion.vacantes) === 0) {
    claseVacantes += " sin-cupo";
  }

  return (
    <div
      className={clase}
      onPointerEnter={function (e) {
        // Solo con mouse: en el celular un toque no debe dejar la vista previa pegada
        if (e.pointerType === "mouse") {
          alVerPrevia(seccion);
        }
      }}
    >
      <div className="seccion-cabecera">
        <span className="titulo">Sección {seccion.seccion}</span>
        <span className="nrc">NRC {seccion.nrc}</span>
        <button type="button" onClick={function () { alAlternar(seccion); }}>{textoBoton}</button>
      </div>
      <p className="profesor">{profesores}</p>
      <ul className="bloques">
        {resumenBloques(seccion).map(function (linea, i) {
          return <li key={i}>{linea}</li>;
        })}
      </ul>
      <p className={claseVacantes}>{seccion.vacantes} vacantes de {seccion.cupos}</p>
    </div>
  );
}

function agrupar(resultados) {
  const grupos = new Map();
  for (const s of resultados) {
    if (!grupos.has(s.sigla)) {
      grupos.set(s.sigla, []);
    }
    grupos.get(s.sigla).push(s);
  }
  return Array.from(grupos.entries());
}

export default function Buscador(props) {
  const { cargando, errorCarga, consulta, buscado, resultados, total, elegidas, alBuscar, alAlternar, alVerPrevia } = props;

  function enviar(evento) {
    evento.preventDefault();
    alBuscar(consulta);
  }

  function estaElegida(nrc) {
    return elegidas.some(function (s) { return s.nrc === nrc; });
  }

  // Contenido de la zona de resultados según el estado
  let contenido = <p className="ayuda">Escribe una sigla, como IIC2233, o parte del nombre del ramo o del profesor.</p>;
  if (errorCarga) {
    contenido = <p className="mensaje error">{errorCarga}</p>;
  } else if (cargando) {
    contenido = <p className="mensaje">Cargando cursos…</p>;
  } else if (buscado && resultados.length === 0) {
    contenido = <p className="mensaje">No hay cursos con ese texto en 2027. Revisa la sigla o prueba con parte del nombre.</p>;
  } else if (resultados.length > 0) {
    contenido = (
      <>
        <p className="ayuda solo-escritorio">Pasa el mouse sobre una sección para ver dónde caería en tu semana.</p>
        <p className="ayuda solo-movil">Agrega secciones y revísalas en Mi horario, abajo.</p>
        {total > resultados.length && (
          <p className="mensaje">Se muestran {resultados.length} de {total} secciones. Escribe algo más específico para acotar.</p>
        )}
        {agrupar(resultados).map(function ([sigla, secciones]) {
          const primera = secciones[0];
          let cantidad = secciones.length + " secciones";
          if (secciones.length === 1) {
            cantidad = "1 sección";
          }
          let creditos = "";
          if (primera.creditos !== null && primera.creditos !== undefined) {
            creditos = primera.creditos + " créditos, ";
          }
          return (
            <article className="curso" key={sigla}>
              <h2><span className="sigla">{sigla}</span> {primera.nombre}</h2>
              <p className="detalle">{creditos}{cantidad}, {primera.campus || "campus por confirmar"}</p>
              {secciones.map(function (s) {
                return (
                  <TarjetaSeccion
                    key={s.nrc}
                    seccion={s}
                    elegida={estaElegida(s.nrc)}
                    alAlternar={alAlternar}
                    alVerPrevia={alVerPrevia}
                  />
                );
              })}
            </article>
          );
        })}
      </>
    );
  }

  return (
    <aside className="buscador" aria-label="Buscar cursos">
      <form onSubmit={enviar} className="campo-busqueda" role="search">
        <IconoLupa />
        <input
          value={consulta}
          onChange={function (e) { alBuscar(e.target.value); }}
          placeholder="Sigla o nombre para búsqueda rápida"
          aria-label="Buscar cursos por sigla o nombre"
          autoComplete="off"
          disabled={cargando}
        />
      </form>
      <div className="resultados" onMouseLeave={function () { alVerPrevia(null); }}>
        {contenido}
      </div>
    </aside>
  );
}