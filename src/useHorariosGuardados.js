/*
=====================================================================
  PROPÓSITO
  - Recordar los horarios armados aunque se cierre la página.

  DESCRIPCIÓN
  - Lee los horarios guardados en el navegador al abrir la aplicación.
  - Los vuelve a guardar cada vez que cambian.
  - Usa la misma clave que la versión anterior, así no se pierde nada.
=====================================================================
*/
import { useEffect, useState } from "react";

const CLAVE_GUARDADO = "horario-uc-v1";

function cargar() {
  const inicial = { horarios: { "Horario A": [] }, activo: "Horario A" };
  try {
    const texto = localStorage.getItem(CLAVE_GUARDADO);
    if (!texto) {
      return inicial;
    }
    const datos = JSON.parse(texto);
    if (datos.horarios && Object.keys(datos.horarios).length > 0) {
      inicial.horarios = datos.horarios;
    }
    if (datos.activo && inicial.horarios[datos.activo]) {
      inicial.activo = datos.activo;
    } else {
      inicial.activo = Object.keys(inicial.horarios)[0];
    }
  } catch (error) {
    console.warn("No se pudo leer el horario guardado", error);
  }
  return inicial;
}

export default function useHorariosGuardados() {
  const [guardado, setGuardado] = useState(cargar);

  useEffect(function () {
    try {
      localStorage.setItem(CLAVE_GUARDADO, JSON.stringify(guardado));
    } catch (error) {
      console.warn("No se pudo guardar el horario", error);
    }
  }, [guardado]);

  return [guardado, setGuardado];
}
