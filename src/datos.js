/*
=====================================================================
  PROPÓSITO
  - Traducir el archivo de cursos descargado desde Banner a una forma
    cómoda de usar en la aplicación, y permitir buscar en él.

  DESCRIPCIÓN
  - Convierte cada fila abreviada del JSON en una sección con nombres
    claros (sigla, profesores, vacantes, bloques de clase, etc.).
  - Busca por sigla o por nombre del curso, sin importar tildes ni
    mayúsculas.
  - Filtra por área de Formación General, campus y escuela del curso.
=====================================================================
*/

// Nombres de las áreas de Formación General, como en el buscador oficial
export const AREAS_FG = {
  ARTS: "Artes",
  CSOC: "Ciencias Sociales",
  CTEC: "Ciencia y Tecnología",
  EISU: "Ecología Integral y Sustentabilidad",
  FFIL: "Formación Filosófica",
  FTEO: "Formación Teológica",
  HUMS: "Humanidades",
  PMAT: "Pensamiento Matemático",
  SBIE: "Salud y Bienestar"
};

// Filtros vacíos: ningún filtro aplicado
export const SIN_FILTROS = { area: "", campus: "", escuela: "" };

// Orden de las letras de día que usa el script de descarga
const LETRAS_DIAS = "LMWJVS";

// Patrón de algo que parece sigla, por ejemplo IIC2223 o MAT
const PATRON_SIGLA = /^[A-Za-z]{2,4}\d{0,4}[A-Za-z]?$/;

// Banner entrega las tildes como códigos HTML (por ejemplo "&aacute;")
const ENTIDADES = {
  amp: "&", quot: '"', nbsp: " ", acute: "´", iquest: "¿", iexcl: "¡",
  aacute: "á", eacute: "é", iacute: "í", oacute: "ó", uacute: "ú",
  Aacute: "Á", Eacute: "É", Iacute: "Í", Oacute: "Ó", Uacute: "Ú",
  ntilde: "ñ", Ntilde: "Ñ", uuml: "ü", Uuml: "Ü"
};

function decodificar(texto) {
  if (!texto) {
    return "";
  }
  return String(texto).replace(/&(#\d+|\w+);/g, function (completo, codigo) {
    if (codigo.startsWith("#")) {
      return String.fromCharCode(Number(codigo.slice(1)));
    }
    if (ENTIDADES[codigo] !== undefined) {
      return ENTIDADES[codigo];
    }
    return completo;
  });
}

// Pasa "Apellido Apellido, Nombre" a "Nombre Apellido Apellido"
function nombreProfesor(texto) {
  const limpio = decodificar(texto).trim();
  const coma = limpio.indexOf(",");
  if (coma === -1) {
    return limpio;
  }
  return (limpio.slice(coma + 1).trim() + " " + limpio.slice(0, coma).trim()).trim();
}

// Las salas sin asignar vienen como "NNS" o "NNS SIN SALA"
function limpiarSala(texto) {
  const sala = decodificar(texto).trim();
  if (/^NNS\b/.test(sala)) {
    return "";
  }
  return sala;
}

export function sinTildes(texto) {
  return String(texto).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

function aBloque(fila) {
  const letras = fila[0] ?? "";
  const dias = [];
  for (const letra of letras) {
    const indice = LETRAS_DIAS.indexOf(letra);
    if (indice !== -1) {
      dias.push(indice);
    }
  }
  return {
    dias: dias,
    inicio: fila[1] ?? "",
    fin: fila[2] ?? "",
    tipoNombre: decodificar(fila[3] ?? "Clase"),
    sala: limpiarSala(fila[4]),
    fechaInicio: fila[5] ?? "",
    fechaFin: fila[6] ?? ""
  };
}

export function normalizarSeccion(c) {
  let profesores = [];
  if (c.p) {
    profesores = c.p.split(" / ").filter(Boolean).map(nombreProfesor);
  }
  // Los créditos solo vienen si el script de descarga los incluyó (campo k)
  let creditos = null;
  if (c.k !== undefined && c.k !== null) {
    creditos = Number(c.k);
  }
  return {
    nrc: String(c.r),
    sigla: c.s,
    nombre: decodificar(c.n),
    seccion: c.q,
    profesores: profesores,
    campus: decodificar(c.c),
    // Escuela (campo e) y áreas FG (campo a) solo vienen en el JSON nuevo
    escuela: decodificar(c.e ?? ""),
    areas: c.a ?? [],
    vacantes: c.u,
    cupos: c.m,
    creditos: creditos,
    bloques: (c.h ?? []).map(aBloque)
  };
}

export function prepararCursos(filas) {
  const indice = [];
  for (const fila of filas) {
    const seccion = normalizarSeccion(fila);
    const texto = sinTildes(seccion.sigla + " " + seccion.nombre + " " + seccion.profesores.join(" "));
    indice.push({ seccion: seccion, texto: texto });
  }
  return indice;
}

// Arma las opciones de cada filtro a partir de los cursos que existen
export function opcionesFiltros(indice) {
  const campus = new Set();
  const escuelas = new Set();
  const areas = new Set();
  for (const item of indice) {
    const s = item.seccion;
    if (s.campus) {
      campus.add(s.campus);
    }
    if (s.escuela) {
      escuelas.add(s.escuela);
    }
    for (const codigo of s.areas) {
      areas.add(codigo);
    }
  }
  function alfabetico(a, b) {
    return a.localeCompare(b, "es");
  }
  return {
    campus: Array.from(campus).sort(alfabetico),
    escuelas: Array.from(escuelas).sort(alfabetico),
    areas: Array.from(areas).sort(alfabetico)
  };
}

export function hayFiltros(filtros) {
  return Boolean(filtros.area || filtros.campus || filtros.escuela);
}

function cumpleFiltros(seccion, filtros) {
  if (filtros.area && !seccion.areas.includes(filtros.area)) {
    return false;
  }
  if (filtros.campus && seccion.campus !== filtros.campus) {
    return false;
  }
  if (filtros.escuela && seccion.escuela !== filtros.escuela) {
    return false;
  }
  return true;
}

function ordenar(a, b) {
  if (a.sigla !== b.sigla) {
    return a.sigla.localeCompare(b.sigla);
  }
  return Number(a.seccion) - Number(b.seccion);
}

export function buscarSecciones(indice, consulta, filtros) {
  const limpia = consulta.trim();
  let encontradas = [];

  // Sin texto pero con filtros: se muestran todas las secciones que cumplen los filtros
  if (limpia === "") {
    for (const item of indice) {
      if (cumpleFiltros(item.seccion, filtros)) {
        encontradas.push(item.seccion);
      }
    }
    encontradas.sort(ordenar);
    return encontradas;
  }

  // Primero se intenta como sigla
  if (PATRON_SIGLA.test(limpia)) {
    const prefijo = limpia.toUpperCase();
    for (const item of indice) {
      if (item.seccion.sigla.toUpperCase().startsWith(prefijo)) {
        encontradas.push(item.seccion);
      }
    }
  }

  // Si no hubo nada, se busca por palabras en el nombre o profesor
  if (encontradas.length === 0) {
    const palabras = sinTildes(limpia).split(/\s+/).filter(Boolean);
    for (const item of indice) {
      if (palabras.every(function (p) { return item.texto.includes(p); })) {
        encontradas.push(item.seccion);
      }
    }
  }

  encontradas = encontradas.filter(function (s) { return cumpleFiltros(s, filtros); });
  encontradas.sort(ordenar);
  return encontradas;
}