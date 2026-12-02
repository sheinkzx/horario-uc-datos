/*
=====================================================================
  PROPÓSITO
  - Calcular cómo se ve la semana a partir de los ramos elegidos,
    usando los módulos de la UC.

  DESCRIPCIÓN
  - Separa las clases semanales de las pruebas.
  - Ubica cada clase en los módulos y días que ocupa.
  - Clasifica cada clase por tipo (cátedra, ayudantía, etc.) para
    pintarla con su color.
  - Detecta los topes de horario por módulo.
=====================================================================
*/
import { sinTildes } from "./datos.js";

export const DIAS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
export const DIAS_COMPLETOS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
export const DIAS_LARGOS = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"];

// Módulos horarios de la UC
export const MODULOS = [
  { numero: 1, inicio: "0820", fin: "0930" },
  { numero: 2, inicio: "0940", fin: "1050" },
  { numero: 3, inicio: "1100", fin: "1210" },
  { numero: 4, inicio: "1220", fin: "1330" },
  { numero: 5, inicio: "1450", fin: "1600" },
  { numero: 6, inicio: "1610", fin: "1720" },
  { numero: 7, inicio: "1730", fin: "1840" },
  { numero: 8, inicio: "1850", fin: "2000" },
  { numero: 9, inicio: "2010", fin: "2120" }
];

// Tipos de clase en el mismo orden que la leyenda de la UC
export const TIPOS = [
  { clave: "catedra", nombre: "Cátedra" },
  { clave: "ayudantia", nombre: "Ayudantía" },
  { clave: "laboratorio", nombre: "Laboratorio" },
  { clave: "terreno", nombre: "Terreno" },
  { clave: "taller", nombre: "Taller" },
  { clave: "practica", nombre: "Práctica" },
  { clave: "tesis", nombre: "Tesis" },
  { clave: "otro", nombre: "Otro" }
];

export function aMinutos(hora) {
  if (!hora) {
    return null;
  }
  return Number(hora.slice(0, 2)) * 60 + Number(hora.slice(2, 4));
}

export function formatoHora(hora) {
  if (!hora) {
    return "";
  }
  return hora.slice(0, 2) + ":" + hora.slice(2, 4);
}

export function esEvaluacion(bloque) {
  // Los horarios guardados antes traían un código de tipo; los nuevos, solo el nombre
  if (/^(EXAM|INT)/.test(bloque.tipo ?? "")) {
    return true;
  }
  return /exam|interrog|prueba/i.test(bloque.tipoNombre ?? "");
}

export function categoriaTipo(tipoNombre) {
  const texto = sinTildes(tipoNombre ?? "");
  const claves = ["catedra", "ayudantia", "laboratorio", "terreno", "taller", "practica", "tesis"];
  for (const clave of claves) {
    if (texto.startsWith(clave)) {
      return clave;
    }
  }
  return "otro";
}

export function bloquesSemanales(seccion) {
  return seccion.bloques.filter(function (b) {
    return !esEvaluacion(b) && b.inicio && b.fin && b.dias.length > 0;
  });
}

export function resumenBloques(seccion) {
  const lineas = [];
  for (const b of bloquesSemanales(seccion)) {
    const dias = b.dias.map(function (d) { return DIAS[d] || "Dom"; }).join(", ");
    lineas.push(b.tipoNombre + ": " + dias + " " + formatoHora(b.inicio) + "–" + formatoHora(b.fin));
  }
  if (lineas.length === 0) {
    lineas.push("Sin horario publicado todavía");
  }
  return lineas;
}

export function armarCeldas(lista, vistaPrevia) {
  // celdas[módulo][día] guarda las clases que caen en ese cuadro
  const celdas = MODULOS.map(function () {
    return DIAS.map(function () { return []; });
  });

  const secciones = lista.slice();
  let vista = null;
  const yaElegida = vistaPrevia && lista.some(function (s) { return s.nrc === vistaPrevia.nrc; });
  if (vistaPrevia && !yaElegida) {
    vista = vistaPrevia;
    secciones.push(vista);
  }

  for (const s of secciones) {
    for (const b of bloquesSemanales(s)) {
      const inicio = aMinutos(b.inicio);
      const fin = aMinutos(b.fin);
      for (const d of b.dias) {
        if (d > 5) {
          continue;
        }
        MODULOS.forEach(function (modulo, m) {
          const pisaModulo = inicio < aMinutos(modulo.fin) && fin > aMinutos(modulo.inicio);
          const repetida = celdas[m][d].some(function (e) { return e.seccion.nrc === s.nrc && e.bloque === b; });
          if (pisaModulo && !repetida) {
            celdas[m][d].push({
              seccion: s,
              bloque: b,
              categoria: categoriaTipo(b.tipoNombre),
              esVista: s === vista,
              tope: false
            });
          }
        });
      }
    }
  }

  // Un tope es un cuadro con clases de dos secciones distintas
  const topes = [];
  celdas.forEach(function (fila, m) {
    fila.forEach(function (celda, d) {
      const reales = new Set();
      for (const e of celda) {
        if (!e.esVista) {
          reales.add(e.seccion.nrc);
        }
      }
      const distintas = new Set(celda.map(function (e) { return e.seccion.nrc; }));
      for (const e of celda) {
        // La sección en vista previa solo se marca a sí misma, no a los ramos ya elegidos
        if (e.esVista) {
          e.tope = distintas.size > 1;
        } else {
          e.tope = reales.size > 1;
        }
      }
      if (reales.size > 1) {
        const siglas = [];
        for (const e of celda) {
          if (!e.esVista) {
            siglas.push(e.seccion.sigla + "-" + e.seccion.seccion);
          }
        }
        topes.push({ dia: d, modulo: MODULOS[m].numero, siglas: siglas });
      }
    });
  });

  return { celdas: celdas, topes: topes };
}
