/*
=====================================================================
  PROPÓSITO
  - Poner en marcha la aplicación dentro de la página.

  DESCRIPCIÓN
  - Carga los estilos generales.
  - Dibuja la aplicación principal en el espacio reservado del HTML.
=====================================================================
*/
import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import "./estilos.css";

createRoot(document.getElementById("raiz")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
