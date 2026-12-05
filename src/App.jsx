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
  - Al pasar el mouse sobre una sección, se ve dónde caería en la semana.
  - Avisa cuando dos clases chocan y suma los créditos.
  - Guarda varios horarios en el navegador para compararlos.
  - En el celular separa la búsqueda y el horario en dos vistas, con una
    barra inferior para cambiar entre ellas.
=====================================================================
*/
import { useEffect, useMemo, useState } from "react";
import Encabezado from "./componentes/Encabezado.jsx";
import Buscador from "./componentes/Buscador.jsx";
import Grilla from "./componentes/Grilla.jsx";
import Resumen from "./componentes/Resumen.jsx";
import useHorariosGuardados from "./useHorariosGuardados.js";
import { prepararCursos, buscarSecciones, opcionesFiltros, hayFiltros, SIN_FILTROS } from "./datos.js";
import { armarCeldas } from "./horario.js";

// Dirección del listado de cursos que el bot actualiza cada día a las 5 AM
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

  const lista = guardado.horarios[guardado.activo];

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
          alAlternar={alternar}
          alVerPrevia={setVistaPrevia}
        />
        <section className="semana" aria-label="Mi horario">
          <Grilla celdas={celdas} topes={topes} />
          <Resumen lista={lista} alQuitar={alternar} alBuscar={buscarDesdeResumen} />
        </section>
      </main>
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