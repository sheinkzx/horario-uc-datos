/*
=====================================================================
  PROPÓSITO
  - Ofrecer una forma cómoda de buscar cursos de la UC y armar
    horarios tentativos para semestres futuros.

  DESCRIPCIÓN
  - Lee los cursos desde el JSON que se actualiza cada día en el repositorio
    horario-uc-datos.
  - Permite buscar por sigla o por nombre mientras se escribe.
  - Permite filtrar por área de Formación General, campus y escuela.
  - Muestra los requisitos de cada ramo en un cuadro aparte; el archivo
    de requisitos se descarga recién la primera vez que se abre uno.
  - Al pasar el mouse sobre una sección, se ve dónde caería en la semana.
  - Avisa cuando dos clases chocan y suma los créditos.
  - Guarda varios horarios en el navegador para compararlos.
  - En el celular separa la búsqueda y el horario en dos vistas, con una
    barra inferior para cambiar entre ellas.
=====================================================================
*/
import { useEffect, useMemo, useRef, useState } from "react";
import Encabezado from "./componentes/Encabezado.jsx";
import Buscador from "./componentes/Buscador.jsx";
import Grilla from "./componentes/Grilla.jsx";
import Resumen from "./componentes/Resumen.jsx";
import useHorariosGuardados from "./useHorariosGuardados.js";
import Requisitos from "./componentes/Requisitos.jsx";
import { prepararCursos, buscarSecciones, opcionesFiltros, hayFiltros, SIN_FILTROS } from "./datos.js";
import { armarCeldas } from "./horario.js";

// Dirección del listado de cursos que el bot actualiza cada día a las 5 AM
// Requisitos de cada ramo (prerrequisitos, restricciones y equivalencias)
const URL_REQUISITOS = "https://raw.githubusercontent.com/sheinkzx/horario-uc-datos/main/requisitos.json";

const URL_CURSOS = "https://raw.githubusercontent.com/sheinkzx/horario-uc-datos/main/cursos202720.json";

// Máximo de secciones que se muestran por búsqueda
const LIMITE_RESULTADOS = 150;

export default function App() {
  const [indice, setIndice] = useState(null);
  const [errorCarga, setErrorCarga] = useState("");
  const [consulta, setConsulta] = useState("");
  const [resultados, setResultados] = useState([]);
  const [totalResultados, setTotalResultados] = useState(0);
  const [buscado, setBuscado] = useState(false);
  const [vistaPrevia, setVistaPrevia] = useState(null);
  const [filtros, setFiltros] = useState(SIN_FILTROS);
  // Ramo cuyo cuadro de requisitos está abierto (null si no hay ninguno)
  const [ramoRequisitos, setRamoRequisitos] = useState(null);
  const [requisitos, setRequisitos] = useState(null);
  const [errorRequisitos, setErrorRequisitos] = useState("");
  const pidiendoRequisitos = useRef(false);
  const [guardado, setGuardado] = useHorariosGuardados();
  // Vista visible en el celular: "buscar" u "horario" (en pantallas grandes se ven ambas)
  const [vistaMovil, setVistaMovil] = useState("buscar");

  // Carga del listado de cursos desde GitHub
  useEffect(function () {
    fetch(URL_CURSOS)
      .then(function (respuesta) {
        if (!respuesta.ok) {
          throw new Error("HTTP " + respuesta.status);
        }
        return respuesta.json();
      })
      .then(function (filas) {
        setIndice(prepararCursos(filas));
      })
      .catch(function (error) {
        console.error(error);
        setErrorCarga("No se pudo cargar el listado de cursos. Revisa tu conexión e intenta recargar la página.");
      });
  }, []);

  const lista = useMemo(function () {
    const actual = guardado.horarios[guardado.activo];
    if (!indice) {
      return actual;
    }
    // Actualiza secciones guardadas antes con los datos frescos del JSON (por ejemplo, fechas de evaluaciones)
    const porNrc = new Map();
    for (const item of indice) {
      porNrc.set(item.seccion.nrc, item.seccion);
    }
    return actual.map(function (s) {
      return porNrc.get(s.nrc) || s;
    });
  }, [guardado, indice]);

  // Opciones de los menús de filtro, calculadas una vez al cargar los cursos
  const opciones = useMemo(function () {
    if (!indice) {
      return { campus: [], escuelas: [], areas: [] };
    }
    return opcionesFiltros(indice);
  }, [indice]);

  const { celdas, topes } = useMemo(function () {
    return armarCeldas(lista, vistaPrevia);
  }, [lista, vistaPrevia]);

  function buscar(texto, filtrosUsados) {
    if (filtrosUsados === undefined) {
      filtrosUsados = filtros;
    }
    setConsulta(texto);
    const limpia = texto.trim();
    // Con menos de 2 letras y sin filtros no se busca, para no llenar la lista de resultados
    let muyCorta = limpia.length < 2;
    if (limpia.length === 0 && hayFiltros(filtrosUsados)) {
      muyCorta = false;
    }
    if (!indice || muyCorta) {
      setResultados([]);
      setTotalResultados(0);
      setBuscado(false);
      return;
    }
    const encontradas = buscarSecciones(indice, limpia, filtrosUsados);
    setTotalResultados(encontradas.length);
    setResultados(encontradas.slice(0, LIMITE_RESULTADOS));
    setBuscado(true);
  }

  // Abre el cuadro de requisitos; la primera vez descarga el archivo
  function verRequisitos(seccion) {
    setRamoRequisitos({ sigla: seccion.sigla, nombre: seccion.nombre });
    if (requisitos || pidiendoRequisitos.current) {
      return;
    }
    pidiendoRequisitos.current = true;
    setErrorRequisitos("");
    fetch(URL_REQUISITOS)
      .then(function (respuesta) {
        if (!respuesta.ok) {
          throw new Error("HTTP " + respuesta.status);
        }
        return respuesta.json();
      })
      .then(function (datos) {
        setRequisitos(datos);
      })
      .catch(function (error) {
        console.error(error);
        setErrorRequisitos("No se pudieron cargar los requisitos. Revisa tu conexión e intenta de nuevo.");
      })
      .finally(function () {
        pidiendoRequisitos.current = false;
      });
  }

  // Al tocar una sigla dentro de los requisitos, se cierra el cuadro y se busca ese ramo
  function buscarDesdeRequisitos(sigla) {
    setRamoRequisitos(null);
    buscarDesdeResumen(sigla);
  }

  // Cambia un filtro y repite la búsqueda con el texto que ya estaba escrito
  function filtrar(nuevos) {
    setFiltros(nuevos);
    buscar(consulta, nuevos);
  }

  function alternar(seccion) {
    setGuardado(function (previo) {
      const actual = previo.horarios[previo.activo];
      let nueva = actual.filter(function (s) { return s.nrc !== seccion.nrc; });
      if (nueva.length === actual.length) {
        // Si ya hay otra sección del mismo ramo, se reemplaza
        nueva = actual.slice();
        const mismoRamo = nueva.findIndex(function (s) { return s.sigla === seccion.sigla; });
        if (mismoRamo !== -1) {
          nueva.splice(mismoRamo, 1, seccion);
        } else {
          nueva.push(seccion);
        }
      }
      const horarios = { ...previo.horarios };
      horarios[previo.activo] = nueva;
      return { ...previo, horarios: horarios };
    });
    setVistaPrevia(null);
  }

  function cambiarVistaMovil(vista) {
    setVistaMovil(vista);
    setVistaPrevia(null);
    window.scrollTo(0, 0);
  }

  // Desde "Mis cursos" se busca un ramo y, en el celular, se pasa a la vista de búsqueda
  function buscarDesdeResumen(texto) {
    buscar(texto);
    cambiarVistaMovil("buscar");
  }

  function elegirHorario(nombre) {
    setGuardado(function (previo) {
      return { ...previo, activo: nombre };
    });
  }

  function copiarHorario() {
    setGuardado(function (previo) {
      const letras = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
      let nombre = "";
      for (const letra of letras) {
        if (!previo.horarios["Horario " + letra]) {
          nombre = "Horario " + letra;
          break;
        }
      }
      if (!nombre) {
        return previo;
      }
      const horarios = { ...previo.horarios };
      horarios[nombre] = previo.horarios[previo.activo].slice();
      return { horarios: horarios, activo: nombre };
    });
  }

  function borrarHorario() {
    if (!confirm("¿Borrar " + guardado.activo + "?")) {
      return;
    }
    setGuardado(function (previo) {
      const horarios = { ...previo.horarios };
      delete horarios[previo.activo];
      return { horarios: horarios, activo: Object.keys(horarios)[0] };
    });
  }

  return (
    <div className="pagina">
      <Encabezado
        nombres={Object.keys(guardado.horarios)}
        activo={guardado.activo}
        alElegir={elegirHorario}
        alCopiar={copiarHorario}
        alBorrar={borrarHorario}
      />
      <main className={"vista-" + vistaMovil}>
        <Buscador
          cargando={indice === null && !errorCarga}
          errorCarga={errorCarga}
          consulta={consulta}
          buscado={buscado}
          resultados={resultados}
          total={totalResultados}
          elegidas={lista}
          alBuscar={buscar}
          filtros={filtros}
          opciones={opciones}
          alFiltrar={filtrar}
          alVerRequisitos={verRequisitos}
          alAlternar={alternar}
          alVerPrevia={setVistaPrevia}
        />
        <section className="semana" aria-label="Mi horario">
          <Grilla celdas={celdas} topes={topes} />
          <Resumen lista={lista} alQuitar={alternar} alBuscar={buscarDesdeResumen} />
        </section>
      </main>
      {ramoRequisitos && (
        <Requisitos
          sigla={ramoRequisitos.sigla}
          nombre={ramoRequisitos.nombre}
          requisitos={requisitos}
          error={errorRequisitos}
          alCerrar={function () { setRamoRequisitos(null); }}
          alBuscar={buscarDesdeRequisitos}
        />
      )}
      <nav className="barra-movil" aria-label="Cambiar de vista">
        <button
          type="button"
          aria-pressed={vistaMovil === "buscar"}
          onClick={function () { cambiarVistaMovil("buscar"); }}
        >
          Buscar
        </button>
        <button
          type="button"
          aria-pressed={vistaMovil === "horario"}
          onClick={function () { cambiarVistaMovil("horario"); }}
        >
          Mi horario
          {lista.length > 0 && <span className="contador">{lista.length}</span>}
        </button>
      </nav>
    </div>
  );
}