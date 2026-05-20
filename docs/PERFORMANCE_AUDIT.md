# Performance audit y roadmap de escalabilidad

Fecha de analisis: 2026-05-20

Alcance revisado:

- Frontend React/Vite en `frontend/src`.
- Backend Express/Prisma en `backend/api/src`.
- Modelo Prisma e indices existentes.
- Flujo de materiales, comisiones, materias, actividades y usuarios.
- Build real de frontend y backend.

Validaciones ejecutadas:

- `frontend`: `npm run build` OK.
- `backend/api`: `npm run build` OK.
- `backend/api`: `npm test -- --runInBand` OK, 4 suites, 15 tests.

## Resumen ejecutivo

La aplicacion ya tiene algunas buenas bases: Vite, lazy loading por ruta en `App.jsx`, paginacion de materiales en backend, `Promise.all` en varias consultas y algunos indices en Prisma. Aun asi, para muchos usuarios simultaneos y muchos materiales subidos, los principales riesgos actuales son:

1. Demasiada logica duplicada en vistas largas. Las pantallas de Admin, Alumno y Profesor repiten filtros, paginacion, cards, estados vacios, alerts, tablas y carga de datos. Esto hace que cada mejora de performance tenga que replicarse varias veces.
2. Carga de datos manual con `useEffect`. React Query esta instalado y configurado, pero casi no se usa. Esto deja a la app sin cache real para listados, catalogos y detalles, y genera requests repetidos al navegar.
3. Pantallas admin que cargan demasiado al montar. `AdminDashboard`, `AdminComisiones` y `AdminMateriales` cargan usuarios, comisiones y materias completas aunque la persona no siempre necesite todo.
4. Endpoints de usuarios y catalogos no estan suficientemente acotados. `getAllUsers` devuelve usuarios completos sin `select`, lo que aumenta payload y es un riesgo de seguridad si incluye password hash.
5. El preview de PDFs pasa por el backend. `GET /materials/:id/file` descarga desde Cloudinary y re-streaming por Node. Con muchos usuarios viendo PDFs, la API se convierte en cuello de botella de ancho de banda.
6. Las busquedas por texto usan `contains`/ILIKE con `%term%`. Los indices btree actuales no aceleran bien esas busquedas. Con miles o millones de materiales, se necesita full-text search o trigram indexes.
7. La paginacion del frontend renderiza todos los numeros de pagina en varias pantallas. Si hay miles de paginas, se genera mucho DOM inutil.
8. La subida de PDF usa `memoryStorage` con limite de 50 MB. Con varios uploads simultaneos, el consumo de RAM del proceso puede crecer muy rapido.

La mejora mas importante no es solo "hacer componentes"; es crear componentes + hooks + contratos de API reutilizables. Componentizar sin cambiar la estrategia de datos dejaria el codigo mas prolijo, pero no necesariamente mas rapido. La propuesta es componentizar y, al mismo tiempo, mover la carga de datos a React Query con cache, debounce, abort/cancel, paginacion consistente y endpoints mas pequenos.

## Mediciones del estado actual

### Frontend build

Resultado de `npm run build` en `frontend`:

| Artefacto | Tamano sin gzip | Tamano gzip | Observacion |
| --- | ---: | ---: | --- |
| `assets/index-*.js` | 225.90 KB | 69.49 KB | JS inicial principal |
| `assets/ui-*.js` | 78.55 KB | 27.09 KB | React Bootstrap / Bootstrap |
| `assets/vendor-*.js` | 49.46 KB | 17.43 KB | React, React DOM, router |
| `assets/api-*.js` | 39.92 KB | 15.58 KB | Cliente API compartido |
| `assets/index-*.css` | 323.55 KB | 47.75 KB | CSS global, Bootstrap y tema |
| `bootstrap-icons-*.woff2` | 134.04 KB | n/a | Fuente de iconos |
| `bootstrap-icons-*.woff` | 180.29 KB | n/a | Fuente fallback |

Conclusion: el bundle inicial no es gigante para una SPA administrativa, pero hay oportunidades claras:

- Reducir dependencias visuales duplicadas o globales.
- Evitar cargar la fuente completa de `bootstrap-icons` si se puede reemplazar por `lucide-react` o iconos importados por componente.
- Mantener el lazy loading por ruta, pero evitar que cada ruta haga demasiados requests al montar.

### Archivos frontend mas grandes

| Archivo | Lineas | Riesgo principal |
| --- | ---: | --- |
| `frontend/src/Apps/Admin/AdminDashboard.jsx` | 1039 | Monolito, carga usuarios/comisiones/materias en una sola vista |
| `frontend/src/Apps/Admin/AdminComisiones.jsx` | 674 | Repite logica de dashboard y carga catalogos completos |
| `frontend/src/Apps/Profesor/ActividadForm.jsx` | 492 | Form complejo, preguntas inline, candidato a componentes |
| `frontend/src/Apps/Profesor/MaterialForm.jsx` | 466 | Form complejo, upload/link, selector comision-materia duplicado |
| `frontend/src/Apps/Admin/AdminMateriales.jsx` | 401 | Filtros propios, tabla propia, carga `users` completo |
| `frontend/src/Apps/Admin/AdminMaterias.jsx` | 350 | Form/listado agrupado por ano |
| `frontend/src/Apps/Alumno/AlumnoMateriaDetail.jsx` | 345 | Lista de actividades + materiales + filtros duplicados |
| `frontend/src/Apps/Profesor/ProfesorMateriaDetail.jsx` | 322 | Casi espejo de AlumnoMateriaDetail con acciones de profesor |
| `frontend/src/Apps/Profesor/ProfesorMateriales.jsx` | 299 | Lista de materiales duplicada con alumno |

### Backend archivos mas grandes

| Archivo | Lineas | Riesgo principal |
| --- | ---: | --- |
| `backend/api/src/services/actividad.service.ts` | 478 | Varias consultas con includes pesados y mapeos |
| `backend/api/src/services/material.service.ts` | 389 | Busqueda/listados centrales, filtros relacionales |
| `backend/api/src/services/comision.service.ts` | 283 | Detalles con alumnos/materias completos |
| `backend/api/src/controllers/material.controller.ts` | 266 | Upload y proxy de PDF |
| `backend/api/src/services/user.service.ts` | 177 | `getAllUsers` sin `select` ni paginacion |

## Diagnostico frontend

### 1. La app ya tiene lazy loading por ruta, pero los datos no tienen cache

En `frontend/src/App.jsx` se usa `lazy()` y `Suspense` para las paginas. Esto esta bien: evita que todas las pantallas entren en el JS inicial.

El problema es que las paginas luego cargan datos con `useEffect` y estados locales:

- `AdminDashboard.jsx` carga usuarios, comisiones y materias al montar.
- `AdminComisiones.jsx` carga comisiones, materias y usuarios al montar.
- `AdminMateriales.jsx` carga materias, usuarios y comisiones al montar.
- `AlumnoMateriales.jsx`, `ProfesorMateriales.jsx`, `AlumnoMateriaDetail.jsx` y `ProfesorMateriaDetail.jsx` repiten logica de listado, filtros, paginacion y estados.

React Query esta instalado en `main.jsx`, pero solo se usa realmente en `Vote.jsx`. Esto desperdicia una herramienta que ya esta en el proyecto y que resolveria:

- Cache entre navegaciones.
- Evitar requests duplicados.
- Mantener datos anteriores mientras cambia una pagina o filtro.
- Prefetch de datos.
- Invalidacion despues de crear/editar/eliminar.
- Reintentos controlados.
- Estados de loading/error consistentes.

Accion recomendada:

- Crear hooks de datos por dominio:
  - `useMaterials(scope, filters, pagination)`
  - `useMaterial(id)`
  - `useProfesorComisiones()`
  - `useAlumnoComisiones()`
  - `useAdminMaterias()`
  - `useAdminProfesores()`
  - `useComisionDetail(id, options)`
- Configurar `QueryClient` con defaults:
  - `staleTime` 1 a 5 minutos para catalogos.
  - `gcTime` 10 a 30 minutos para datos de navegacion.
  - `refetchOnWindowFocus: false` para panel administrativo.
  - `retry: 1` para no castigar API bajo error real.

### 2. AdminDashboard es demasiado grande y carga demasiado

`AdminDashboard.jsx` tiene 1039 lineas. No solo es un problema de legibilidad. Tambien es un problema de performance porque en su `useEffect` inicial carga:

- `userService.getAll()`
- `comisionService.getAll()`
- `materiaService.getAll()`

Eso significa que entrar a `/admin/dashboard` puede traer todos los usuarios, comisiones y materias aunque el admin solo quiera ver accesos rapidos. Ademas ya existen paginas dedicadas:

- `AdminMaterias.jsx`
- `AdminMateriales.jsx`
- `AdminComisiones.jsx`

Accion recomendada:

- Convertir `AdminDashboard` en un tablero liviano con stats y accesos.
- Mover la gestion real a las pantallas dedicadas.
- Si se mantienen tabs dentro del dashboard, cada tab debe ser un componente lazy y cargar datos solo cuando se active.
- Crear endpoints de stats para el dashboard:
  - total usuarios por rol
  - total materiales
  - total comisiones activas
  - actividad reciente limitada

Impacto esperado:

- Menor tiempo de carga inicial del admin.
- Menos payload en cada entrada al dashboard.
- Menos renders por estado compartido.
- Menos riesgo al mantener el codigo.

### 3. Listados de materiales repetidos

Hay al menos cuatro vistas con patrones casi iguales:

- `AlumnoMateriales.jsx`
- `ProfesorMateriales.jsx`
- `AlumnoMateriaDetail.jsx`
- `ProfesorMateriaDetail.jsx`

Repiten:

- Constante `TIPOS_MATERIAL`.
- Funcion `getTipoBadgeClass`.
- Inputs de busqueda.
- Select de tipo.
- Estado `page`.
- Estado `pagination`.
- Render de cards.
- Empty state.
- Paginacion.
- Acciones de ver/compartir/editar/eliminar segun rol.

Accion recomendada:

Crear `frontend/src/features/materials/`:

```text
features/materials/
  constants/materialTypes.js
  utils/materialFormatters.js
  hooks/useMaterials.js
  hooks/useMaterialFilters.js
  components/MaterialFilters.jsx
  components/MaterialGrid.jsx
  components/MaterialCard.jsx
  components/MaterialActions.jsx
  components/MaterialEmptyState.jsx
  components/MaterialResultsHeader.jsx
  components/MaterialTable.jsx
```

La clave es que `MaterialGrid` no sepa si esta en Alumno o Profesor. Recibe props:

- `materials`
- `loading`
- `emptyTitle`
- `emptyDescription`
- `renderActions`
- `showMateria`
- `showProfesor`
- `showComision`

`MaterialActions` decide acciones segun `mode`:

- `student`: ver, compartir.
- `teacher`: ver, editar, eliminar.
- `admin`: ver, eliminar, revisar.

Impacto esperado:

- Una sola implementacion de paginacion.
- Una sola implementacion de card.
- Una sola implementacion de filtros.
- Menor riesgo de que Alumno sea rapido y Profesor lento, o viceversa.

### 4. La paginacion puede romperse con muchos materiales

En varias pantallas se usa:

```jsx
{[...Array(pagination.totalPages)].map((_, i) => (...))}
```

Esto esta en:

- `AlumnoMateriales.jsx`
- `ProfesorMateriales.jsx`
- `AlumnoMateriaDetail.jsx`
- `AdminMateriales.jsx`

Si hay 500, 1000 o 5000 paginas, React intenta crear cientos o miles de botones. Eso no escala.

Ya existe `frontend/src/Components/Pagination.jsx`, que muestra un numero limitado de paginas con puntos suspensivos. Deberia usarse en todos los listados.

Accion recomendada:

- Reemplazar todas las paginaciones inline por un componente unico.
- Limitar paginas visibles a 5 o 7.
- Deshabilitar cambios mientras `isLoading`.
- Mantener pagina en URL para poder compartir filtros.
- Opcional: para materiales, migrar a cursor pagination/infinite loading cuando haya mucho volumen.

### 5. Filtros: algunos tienen debounce, otros no

`AdminMateriales`, `ProfesorMateriales` y `ProfesorMateriaDetail` ya usan `useDebouncedValue`. Pero `AlumnoMateriales` y `AlumnoMateriaDetail` llaman a la API en cada cambio de `filters`, incluyendo cada tecla del buscador.

Accion recomendada:

- Usar `useDebouncedValue` en todas las busquedas por texto.
- Centralizar esto en `useMaterialFilters`.
- Usar `useDeferredValue` solo para render local, no como reemplazo de debounce de red.

Impacto:

- Menos requests por usuario.
- Menos carga en backend.
- Menos parpadeos de loading.

### 6. `useFetch` tiene problemas de cache y un bug de loading

`frontend/src/Hooks/useFetch.jsx` no cachea. Tambien tiene este flujo:

```js
setLoading(true);
setError(null);
if (!enabled) return;
```

Si `enabled` es falso, puede quedar `loading` en `true`. Ademas las dependencias del `useEffect` son `[url, enabled]`, pero `options`, `requireAuth` y `navigate` no participan.

Accion recomendada:

- Reemplazar gradualmente `useFetch` por React Query.
- Si se mantiene, corregir:
  - `if (!enabled) { setLoading(false); return; }`
  - dependencias completas
  - memoizacion de options
  - manejo consistente de AbortController

### 7. Bootstrap e iconos

Se importa Bootstrap CSS en:

- `frontend/src/main.jsx`
- `frontend/src/App.jsx`

Esto es redundante. Vite puede deduplicar parte del grafo, pero no conviene mantener imports globales duplicados. Tambien `bootstrap-icons/font/bootstrap-icons.css` carga fuentes completas de iconos:

- woff2: 134.04 KB
- woff: 180.29 KB

Accion recomendada:

- Dejar `bootstrap/dist/css/bootstrap.min.css` en un solo lugar, idealmente `main.jsx`.
- Evaluar reemplazar `bi bi-*` por `lucide-react`, que ya esta instalado y se importa por icono.
- Si no se reemplaza todo, no es urgente, pero si suma al peso inicial.

### 8. Imagen pesada en `public/images`

Existe:

- `EdificioUTN.jpeg`: 8.18 MB
- `EdificioUTN.webp`: 51.95 KB

Actualmente `Auth.css` usa la version `.webp`, lo cual esta bien. La version JPEG pesada deberia eliminarse del deploy o quedar fuera de `public` si no se usa, porque Vercel puede servirla y puede terminar siendo usada por error.

Accion recomendada:

- Mantener solo `.webp` optimizada.
- Si se necesita fallback, generar un JPEG optimizado real, no 8 MB.

## Diagnostico backend y base de datos

### 1. `getAllUsers` devuelve demasiado

En `backend/api/src/services/user.service.ts`, `getAllUsers` hace:

```ts
prisma.user.findMany({ orderBy: { id: 'asc' } })
```

No hay `select`, paginacion ni filtro por rol. Esto implica:

- Payload grande al crecer usuarios.
- Posible exposicion de campos sensibles como `password`.
- AdminMateriales descarga todos los usuarios solo para filtrar profesores.
- AdminDashboard y AdminComisiones cargan todo aunque no siempre lo necesiten.

Accion critica:

- Cambiar `getAllUsers` para usar `select` seguro.
- Agregar paginacion.
- Agregar filtro por rol.
- Crear endpoint especifico para profesores:
  - `GET /users?role=PROFESOR&limit=50&q=...`
  - o `GET /users/profesores/options`

Ejemplo de shape seguro:

```ts
select: {
  id: true,
  name: true,
  surname: true,
  email: true,
  username: true,
  role: true,
  profilePicture: true,
  createdAt: true,
}
```

Impacto:

- Menor payload.
- Menos memoria en frontend.
- Menos riesgo de seguridad.
- Mejor escalabilidad para admin.

### 2. Busqueda de materiales no escala con indices btree normales

En `material.service.ts` se usa:

- `titulo contains`
- `descripcion contains`
- `materia.nombre contains`
- `comision.nombre contains`

Con PostgreSQL, `contains` insensible suele traducirse a `ILIKE '%texto%'`. Un indice btree normal sobre `titulo` o `descripcion` no ayuda mucho con `%texto%`.

Acciones recomendadas:

Opcion A: trigram indexes

```sql
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE INDEX materials_titulo_trgm_idx ON materials USING gin (titulo gin_trgm_ops);
CREATE INDEX materials_descripcion_trgm_idx ON materials USING gin (descripcion gin_trgm_ops);
```

Opcion B: full-text search

- Crear columna `searchVector` o indice funcional `to_tsvector`.
- Buscar con `@@ plainto_tsquery`.
- Opcionalmente denormalizar materia/comision/profesor en una tabla de busqueda o vista materializada.

Para un MVP escalable, trigram suele ser mas rapido de integrar.

### 3. Indices actuales son buenos, pero faltan compuestos

El schema ya tiene:

- `materials.comisionMateriaId`
- `materials.tipo`
- `materials.createdAt`
- `comision_materia.profesorId`
- `comision_materia.materiaId`
- `alumno_comision.comisionId`

Pero las queries reales combinan filtros y orden:

- profesor + createdAt
- comision + materia + createdAt
- tipo + createdAt
- comisionMateriaId + createdAt
- alumno activo + comisiones

Acciones recomendadas:

- `Material(comisionMateriaId, createdAt DESC)`
- `Material(tipo, createdAt DESC)`
- `ComisionMateria(profesorId, comisionId, materiaId)`
- `ComisionMateria(comisionId, materiaId)`
- `AlumnoComision(alumnoId, activo)` o partial index `WHERE activo = true`
- Para actividades: `Actividad(comisionMateriaId, fechaLimite)` y `Actividad(comisionMateriaId, createdAt DESC)`

### 4. `skip/take` puede degradarse en paginas profundas

La API usa:

- `skip = (page - 1) * limit`
- `take = limit`

Esto esta bien con pocos miles de filas. Con muchas filas y paginas profundas, la base tiene que saltar muchas filas antes de devolver la pagina.

Accion recomendada:

- Mantener `page/limit` para admin y MVP.
- Para feed/listados grandes, agregar cursor pagination:
  - `?cursorCreatedAt=...&cursorId=...&limit=20`
  - ordenar por `createdAt desc, id desc`
- En frontend, ofrecer "Cargar mas" o infinite scroll controlado.

### 5. `count` en cada listado duplica trabajo

Cada listado hace `findMany` y `count` con el mismo `where`. Es correcto para UX de "total exacto", pero caro con filtros complejos.

Acciones recomendadas:

- Mantener `count` para admin si se necesita.
- Para vistas de alumno/profesor, considerar:
  - `hasNextPage` en vez de `totalPages`.
  - cachear conteos por filtros frecuentes.
  - devolver total solo en primera carga o bajo demanda.

### 6. El proxy de PDF por backend es el mayor riesgo de ancho de banda

`getMaterialPdfFile` hace:

1. Busca material por id.
2. Descarga el archivo desde Cloudinary con axios stream.
3. Setea headers.
4. Pipea la respuesta al cliente.

Esto significa que si 200 alumnos abren PDFs grandes a la vez, el backend se convierte en proxy de todos esos bytes. Aunque Node stream no cargue todo en memoria, consume conexiones, CPU, ancho de banda y tiempo de event loop.

Acciones recomendadas:

- Para materiales publicos dentro de usuarios autenticados:
  - validar permisos en API
  - responder con URL firmada corta o redirect 302 a Cloudinary
  - dejar que Cloudinary/CDN entregue bytes, range requests y cache
- Si se necesita ocultar la URL:
  - usar signed URLs con expiracion
  - no proxyear el archivo completo por Express
- Agregar soporte de cache:
  - `ETag`
  - `Last-Modified`
  - `Cache-Control` coherente

Frontend:

- `MaterialDetail.jsx` hoy pide `getFile(id)` como `blob` y crea `objectUrl`.
- Eso obliga a descargar el PDF completo antes del preview.
- Mejor usar URL directa en iframe o PDF viewer con range requests.

### 7. Upload de PDF en memoria

`memoryPdfUpload` usa `multer.memoryStorage()` con maximo 50 MB. Con uploads simultaneos:

- 10 uploads de 50 MB = 500 MB potenciales solo en buffers.
- 30 uploads de 50 MB = 1.5 GB.

Accion recomendada:

- Preferir streaming directo a Cloudinary.
- Si se mantiene memoria, bajar limite o mover upload a un servicio/worker.
- Validar MIME y extension, pero tambien validar magic bytes de PDF.
- Considerar upload directo desde frontend a Cloudinary con firma generada por backend.

### 8. Logs por request con `console.log`

`logger.middleware.ts` loguea cada request con `console.log`. Bajo carga, stdout puede ser un cuello de botella.

Accion recomendada:

- Usar logger estructurado como pino.
- Bajar verbosidad en produccion.
- Loguear latencia, status y request id.
- Evitar imprimir bodies sensibles.

## Propuesta de componentizacion

### Objetivo

Reducir duplicacion y hacer que toda mejora de performance se aplique una vez y llegue a Admin, Alumno y Profesor.

### Estructura recomendada

```text
frontend/src/
  components/
    common/
      PageHeader.jsx
      DataState.jsx
      EmptyState.jsx
      ConfirmDialog.jsx
      SearchInput.jsx
      SelectFilter.jsx
      PaginationBar.jsx
      ToastAlert.jsx
  features/
    materials/
      constants/materialTypes.js
      utils/materialFormatters.js
      hooks/useMaterials.js
      hooks/useMaterial.js
      components/MaterialFilters.jsx
      components/MaterialGrid.jsx
      components/MaterialCard.jsx
      components/MaterialActions.jsx
      components/MaterialTable.jsx
      components/MaterialDetailViewer.jsx
    comisiones/
      hooks/useComisiones.js
      hooks/useComisionDetail.js
      components/ComisionCard.jsx
      components/ComisionYearGroup.jsx
      components/ComisionDetailPanel.jsx
      components/ComisionMateriaSelector.jsx
      components/AlumnoPicker.jsx
    actividades/
      hooks/useActividades.js
      components/ActividadCard.jsx
      components/ActividadList.jsx
      components/QuestionEditor.jsx
      components/QuestionViewer.jsx
    admin/
      users/
        hooks/useAdminUsers.js
        components/UserCard.jsx
        components/UserForm.jsx
        components/UserFilters.jsx
```

### Componentes prioritarios

1. `PaginationBar`
   - Reemplaza todas las paginaciones inline.
   - Muestra maximo 5 o 7 paginas.
   - Evita render masivo de botones.

2. `MaterialCard`
   - Reutilizable por Alumno y Profesor.
   - Props para metadata visible.
   - Props para acciones.

3. `MaterialFilters`
   - Busqueda con debounce.
   - Select de tipo.
   - Select opcional de materia/comision/profesor.
   - Boton limpiar.

4. `MaterialGrid`
   - Renderiza loading, empty, grid y pagination.
   - No conoce API.

5. `MaterialTable`
   - Version admin.
   - Reutiliza formatters y acciones.

6. `ComisionMateriaSelector`
   - Usado en `MaterialForm` y `ActividadForm`.
   - Evita repetir seleccion de comision, materia y `comisionMateriaId`.

7. `QuestionEditor`
   - Divide `ActividadForm`.
   - Maneja pregunta abierta/multiple choice.

8. `AdminEntityPage`
   - Patron comun para CRUD admin:
     - header
     - mensajes
     - formulario
     - listado
     - delete modal

### Hooks prioritarios

`useMaterials`:

- Recibe `scope`: `admin`, `student`, `teacher`, `comision`, `materia`.
- Recibe filtros normalizados.
- Usa React Query.
- Usa `placeholderData` para mantener pagina anterior durante cambios.
- Expone `materials`, `pagination`, `isLoading`, `isFetching`, `error`.

`useMaterialFilters`:

- Mantiene filtros.
- Debounce de query.
- Resetea pagina a 1 al cambiar filtros.
- Puede sincronizar con URL.

`useCatalogOptions`:

- Materias, comisiones, profesores.
- `staleTime` alto.
- Respuestas pequenas y seguras.

## Roadmap recomendado

### Fase 0: seguridad y payload

Prioridad: critica.

- Cambiar `getAllUsers` para no devolver password.
- Agregar `select` seguro en create/update/profile responses.
- Agregar paginacion y filtro por rol en users.
- Ajustar `AdminMateriales` para pedir solo profesores.
- Ajustar `AdminComisiones` para no traer todos los usuarios si solo necesita profesores.

### Fase 1: quick wins frontend

Prioridad: alta.

- Usar `Pagination.jsx` o `PaginationBar` en todos los listados.
- Agregar debounce a `AlumnoMateriales` y `AlumnoMateriaDetail`.
- Quitar import duplicado de Bootstrap CSS.
- Eliminar o sacar de `public` imagen JPEG de 8 MB si no se usa.
- Corregir `useFetch` mientras se migra.
- Configurar defaults de React Query.

### Fase 2: componentizacion de materiales

Prioridad: alta.

- Crear `features/materials/constants/materialTypes.js`.
- Crear `features/materials/utils/materialFormatters.js`.
- Crear `MaterialFilters`, `MaterialCard`, `MaterialGrid`, `MaterialActions`.
- Migrar `AlumnoMateriales`.
- Migrar `ProfesorMateriales`.
- Migrar `AlumnoMateriaDetail` y `ProfesorMateriaDetail`.
- Migrar `AdminMateriales` a `MaterialTable` y hooks compartidos.

### Fase 3: React Query para datos centrales

Prioridad: alta.

- Migrar listados de materiales.
- Migrar catalogos de materias/comisiones/profesores.
- Migrar detalles de material/comision/actividad.
- Invalidar cache despues de crear/editar/eliminar.
- Prefetch de detalle al hover o al render de links importantes.

### Fase 4: backend escalable para materiales

Prioridad: alta.

- Agregar indices compuestos.
- Agregar trigram/full-text search.
- Revisar `count` exacto en listados.
- Agregar cursor pagination para feeds grandes.
- Estandarizar respuesta:

```json
{
  "success": true,
  "data": [],
  "pagination": {
    "page": 1,
    "limit": 12,
    "total": 120,
    "totalPages": 10,
    "hasNextPage": true
  }
}
```

Hoy hay mezcla de `data`, `pagination`, arrays directos y fallback en frontend. Esa inconsistencia obliga a `readList` y condicionales defensivos.

### Fase 5: PDFs y uploads

Prioridad: muy alta si habra muchos materiales.

- No proxyear PDFs por API para preview normal.
- Usar signed URLs o redirects a Cloudinary.
- Soportar range requests via CDN.
- Hacer upload directo/streaming.
- Generar metadata:
  - size
  - page count si aplica
  - mime
  - thumbnail opcional
  - createdAt

### Fase 6: observabilidad y pruebas de carga

Prioridad: media-alta.

- Agregar request id.
- Medir latencia p50/p95/p99 por endpoint.
- Loguear query duration de Prisma en staging.
- Definir dashboards:
  - API latency
  - DB latency
  - errores 4xx/5xx
  - tamanos de payload
  - uploads concurrentes
  - bandwidth de PDFs
- Usar k6 o Artillery para:
  - login + listar materiales
  - buscar materiales
  - abrir detalle
  - descargar/preview PDF
  - admin filtrar materiales

## Endpoints a revisar primero

### `GET /users`

Problema:

- Sin paginacion.
- Sin select.
- Puede devolver password.

Cambio:

- `GET /users?page=1&limit=20&role=PROFESOR&q=...`
- Select seguro.

### `GET /materials`

Problema:

- `count` + `findMany` siempre.
- Busqueda `contains`.
- Respuesta con includes relacionales.

Cambio:

- Indices de busqueda.
- Payload minimo para lista.
- Endpoint separado para detalle completo.
- Cursor pagination opcional.

### `GET /materials/:id/file`

Problema:

- Proxy de bytes por API.

Cambio:

- Responder URL firmada o redirect.
- Dejar que CDN sirva el archivo.

### `GET /comisiones/:id`

Problema:

- Devuelve alumnos completos de la comision.

Cambio:

- Paginacion de alumnos.
- Opciones para incluir/excluir materias, alumnos, counts:
  - `/comisiones/:id?include=summary`
  - `/comisiones/:id/alumnos?page=1&limit=30`
  - `/comisiones/:id/materias`

## Presupuesto de performance recomendado

Frontend:

- JS inicial gzip menor a 120 KB para usuario autenticado.
- CSS inicial gzip menor a 50 KB.
- LCP menor a 2.5 s en red 4G buena.
- Interaccion inicial menor a 3.5 s.
- Listado de materiales: primer render con skeleton en menos de 300 ms despues de recibir datos.

Backend:

- Listar materiales p95 menor a 300 ms con filtros comunes.
- Buscar materiales p95 menor a 500 ms con 100k materiales.
- Detalle de material p95 menor a 150 ms sin PDF.
- No servir PDFs por el mismo proceso API en produccion con alto trafico.

Payloads:

- Lista de materiales: ideal menor a 50 KB por pagina.
- Catalogos: cacheados, menor a 25 KB.
- Usuarios admin: paginado, no mas de 50 por request.

## Orden sugerido de implementacion

1. Arreglar `getAllUsers` con `select`, paginacion y filtro por rol.
2. Reemplazar paginacion inline por componente unico.
3. Agregar debounce donde falta.
4. Crear constantes y formatters compartidos para materiales.
5. Extraer `MaterialCard`, `MaterialGrid`, `MaterialFilters`.
6. Migrar listados a React Query.
7. Convertir `AdminDashboard` en dashboard liviano.
8. Agregar indices compuestos y trigram/full-text search.
9. Cambiar preview PDF a signed URL/redirect CDN.
10. Cambiar upload PDF a streaming/direct upload.

## Resultado esperado

Con estas mejoras, la aplicacion deberia:

- Cargar menos datos por pantalla.
- Reusar datos entre navegaciones.
- Evitar requests repetidos mientras el usuario escribe.
- Manejar miles de materiales sin renderizar miles de botones de pagina.
- Evitar que la API sea proxy de archivos pesados.
- Mantener el codigo de Admin, Alumno y Profesor mucho mas chico y consistente.
- Tener una base de datos preparada para busquedas reales.

El punto central: componentizar no debe ser solo mover JSX. La componentizacion tiene que venir con hooks de datos y contratos de API estables. Ahi aparece la mejora grande de performance y escalabilidad.
