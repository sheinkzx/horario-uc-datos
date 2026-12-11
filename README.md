# BuscaCursos Zero

Aplicación web para buscar cursos de la Pontificia Universidad Católica de Chile y armar horarios tentativos, usando datos actualizados automáticamente todos los días.

🌐 **Página en vivo:** https://sheinkzx.github.io/horario-uc-datos/

## Características

- **Búsqueda rápida** por sigla, nombre del curso o profesor (sin importar tildes ni mayúsculas).
- **Filtros** por área de Formación General, campus y escuela.
- **Grilla semanal por módulos UC** con colores por tipo de clase, vista previa al pasar el mouse y aviso de topes de horario.
- **Requisitos de cada ramo** (prerrequisitos, restricciones y equivalencias) con siglas clickeables para buscar directo.
- **Calendario de evaluaciones** con fechas de interrogaciones y exámenes por mes, detección de topes y exportación a archivo **iCalendar (`.ics`)** compatible con Google Calendar y Apple Calendar.
- **Múltiples horarios guardados** en el navegador (`localStorage`) para comparar alternativas.
- **Diseño responsive** (vistas separadas en celular) y soporte automático para modo claro y oscuro.

## Stack Tecnológico

- **Frontend:** React 18
- **Empaquetador:** Vite 5
- **Estilos:** CSS nativo con variables para modo claro/oscuro
- **Despliegue:** GitHub Pages (`gh-pages`)

## Prerrequisitos

- **Node.js** 18 o superior
- **npm**

## Configuración local

1. Clonar el repositorio:

```bash
git clone https://github.com/sheinkzx/horario-uc-datos.git
cd horario-uc-datos
```

2. Instalar dependencias:

```bash
npm install
```

3. Levantar el servidor de desarrollo:

```bash
npm run dev
```

Abre la dirección que muestra Vite en la terminal (por defecto `http://localhost:5173/horario-uc-datos/`).

## Scripts disponibles

| Script            | Descripción                                               |
| ----------------- | --------------------------------------------------------- |
| `npm run dev`     | Inicia el servidor de desarrollo local con Vite           |
| `npm run build`   | Genera el compilado de producción en `dist/`              |
| `npm run preview` | Previsualiza localmente el compilado de producción        |
| `npm run deploy`  | Compila y publica la aplicación en la rama `gh-pages`     |

## Estructura del proyecto

```
├── cursos202720.json         # Listado de cursos y horarios (actualización diaria 5 AM)
├── requisitos.json           # Prerrequisitos, restricciones y equivalencias por sigla
├── index.html                # Entrada HTML
├── vite.config.js            # Configuración de Vite y base para GitHub Pages
└── src/
    ├── main.jsx              # Punto de montaje de React
    ├── App.jsx               # Estado principal, carga de datos y navegación móvil
    ├── datos.js              # Normalización, búsqueda y filtros de secciones
    ├── horario.js            # Cálculo de módulos, topes, evaluaciones y exportación .ics
    ├── useHorariosGuardados.js # Persistencia de horarios en localStorage
    ├── estilos.css           # Estilos globales (claro/oscuro y responsive)
    └── componentes/
        ├── Encabezado.jsx    # Barra superior y pestañas de horarios guardados
        ├── Buscador.jsx      # Campo de búsqueda, filtros y resultados
        ├── Grilla.jsx        # Horario semanal por módulos UC
        ├── Resumen.jsx       # Listado de "Mis cursos" y sección de evaluaciones
        ├── Evaluaciones.jsx  # Resumen de pruebas y modal de calendario mensual
        ├── Requisitos.jsx    # Modal de requisitos por curso
        └── Iconos.jsx        # Íconos SVG
```

## Despliegue

Para publicar una nueva versión en GitHub Pages:

```bash
npm run deploy
```

Esto ejecuta `npm run build` y sube el contenido de `dist/` a la rama `gh-pages`.
