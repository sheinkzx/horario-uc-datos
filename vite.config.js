/*
=====================================================================
  PROPÓSITO
  - Dejar lista la herramienta que levanta y arma la aplicación.

  DESCRIPCIÓN
  - Activa el soporte para React.
  - Indica la carpeta donde quedará publicada en GitHub Pages.
=====================================================================
*/
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  // La página queda en sheinkzx.github.io/horario-uc-datos/
  base: "/horario-uc-datos/"
});
