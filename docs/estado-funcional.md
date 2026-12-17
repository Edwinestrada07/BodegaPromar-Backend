# Revisión funcional de Bodega PROMAR

Fecha de revisión: 8 de diciembre de 2026.

Este documento contrasta la guía funcional con las rutas, servicios, modelos,
migraciones y pantallas presentes en el repositorio. La revisión de código no
equivale a una prueba de aceptación contra la base de datos real.

## Resumen ejecutivo

Los flujos principales de inventario, reservas, salida a corte, retorno de
láminas completas, retales y consulta de movimientos están implementados en
el backend y tienen pantallas en el frontend. Se completaron dos brechas
durante esta revisión:

- Materiales contemplan una condición funcional (`NUEVO`, `SOBRANTE`,
  `DAÑADO`) separada de `estado` (`ACTIVO`/`INACTIVO`); la fecha de compra se
  captura por cada entrada para conservar compras repetidas del mismo material.
- Un retorno de láminas completas queda restringido al nivel de origen de
  su salida de corte.
- El frontend incorpora mantenimiento de materiales, estructura de bodega y
  catálogos, limitado a usuarios con rol `ADMINISTRADOR`.

Las migraciones de materiales, imágenes de color y fecha en movimientos están
aplicadas y verificadas en la base de desarrollo configurada; deben aplicarse
también en cada entorno restante. Los proyectos, órdenes de corte, producción,
entrega y reportes gerenciales no están implementados.

## Estado por funcionalidad

| Funcionalidad | Backend | Frontend | Estado y límites |
|---|---|---|---|
| Autenticación | Login, registro, sesión actual y gestión administrativa de usuarios/roles. | Login, registro y administración de usuarios. | Implementado. El registro público asigna `OPERARIO`. |
| Roles | Seeder de `ADMINISTRADOR`, `SUPERVISOR` y `OPERARIO`. La administración de usuarios está restringida a administrador. | Rutas y pantallas administrativas restringidas por rol. | Parcial. La escritura de materiales, ubicaciones, máquinas y catálogos se restringió a administrador. La matriz de permisos para operaciones de supervisor y operario todavía no está definida de forma integral; las rutas operativas protegidas solo exigen autenticación. |
| Materiales | Consulta, alta y actualización. `estado_material` guarda la condición; `fecha_compra` queda como campo histórico nullable. | Alta, consulta, actualización y clasificación; dimensiones visibles como Largo × Ancho × Espesor (mm), sin fecha de compra en el catálogo. | Implementado en código. Los registros existentes conservan condición nula para no presumir que son `NUEVO`; un administrador debe clasificarlos. |
| Catálogos de material | Consulta, alta y actualización de tipos, colores y texturas. Colores admiten carga multipart de imagen. | Alta, consulta, edición y desactivación desde configuración; la tabla de colores ofrece vista previa de imagen. | Implementado en código. Aplicar `20261216170000-add-color-image`; los archivos se almacenan bajo `uploads/colores`. |
| Zonas, estantes y niveles | Consulta, estructura anidada, alta y actualización. | Nueva pantalla de alta, consulta, edición y desactivación. | Implementado. No se asigna compatibilidad de materiales a niveles. |
| Máquinas de corte | CRUD de máquinas; el seeder contiene SECC 1 a SECC 4. | Consulta y selección en corte; mantenimiento administrativo desde configuración. | Implementado. |
| Inventario y cantidades | Consulta por material/nivel; entrada con fecha de compra por movimiento y traslado; reservas separadas de cantidad física. | Resumen e inventario muestran cantidad física, reservada y disponible; el formulario de entrada solicita fecha de compra. | Implementado para entradas y traslados. Los ajustes positivo/negativo existen en API, pero aún no tienen pantalla en el frontend. |
| Reservas | Crear, consultar, liberar parcialmente, cancelar y consumir; el consumo de reserva registra salida a corte. | Formulario, listado y acciones de liberación/cancelación/consumo. | Implementado en código. |
| Salida a corte | Descuenta inventario disponible y registra `SALIDA_SECC` con máquina, origen y usuario. | Formulario para SECC 1 a SECC 4. | Implementado en código. |
| Retorno de láminas completas | Retornos parciales enlazados a su salida y limitados a la cantidad pendiente. Ahora exige el nivel de origen de la salida. | La ubicación de origen se selecciona y bloquea como destino de retorno. | Implementado en código; probar con Postman y comprobar persistencia. |
| Retales | Registro y consulta en entidad separada, enlazada a salida, ubicación y dimensiones; estado `REUTILIZABLE` o `DAÑADO`. | Formulario y listado de retales. | Implementado como registro trazable. Los retales no se convierten en materiales/inventario ni pueden reservarse, trasladarse o enviarse a corte desde este flujo. |
| Movimientos | Consulta de historial y por ID. No hay CRUD ordinario de movimientos; las entradas conservan su fecha de compra. | Historial de solo consulta con filtro por tipo y fecha de compra visible para entradas. | Implementado. |
| Alertas | No hay endpoint específico de alertas. | El dashboard cuenta ubicaciones con disponibilidad inferior a 5. | Parcial: no lista alertas accionables por material ni consolida existencias del mismo material entre ubicaciones. |
| Proyectos y órdenes de corte | No hay modelos, migraciones ni rutas de proyecto, cliente u orden. | No hay páginas. | Pendiente. |
| Producción y entrega | No hay entidades ni endpoints para producción, cierre o entrega de trabajos. | No hay páginas. | Pendiente. |
| Reportes e indicadores | `GET /api/movimientos-inventario/reporte-salidas` con `periodo=semanal` o `periodo=mensual` consolida láminas y salidas por SECC para el periodo calendario actual. | Dashboard permite cambiar entre semana y mes y visualiza totales y distribución por SECC. | Implementado para salidas a corte; reportes gerenciales, compras, desperdicio, ocupación y rendimiento siguen pendientes. |
| Compras, costos y proveedores | No hay módulo de compras/proveedores ni costos. | No hay páginas. | Pendiente; `fecha_compra` no representa una orden de compra ni un costo. |
| QR y mapa de bodega | No hay generación QR ni visualización espacial. | No hay páginas. | Futuro. |

## Cambios realizados en esta revisión

### Datos de materiales y fechas de entrada

- Se añadieron los campos `fecha_compra` y `estado_material` al modelo
  Material mediante la migración `src/migrations/20261208230000-add-material-condition-and-purchase-date.js`.
- La migración `src/migrations/20261208230000-add-material-condition-and-purchase-date.js`
  agrega ambos campos y actualiza la unicidad para distinguir variantes por
  condición.
- Los registros existentes reciben `NULL` en ambos campos: no se inventa una
  fecha ni se les asigna condición. Si el campo histórico
  `materiales.fecha_compra` se envía al servicio, se valida, pero ya no es
  obligatorio para crear materiales.
- Cada entrada nueva exige una fecha `YYYY-MM-DD` y la persiste en
  `movimientos_inventario.fecha_compra` junto con el movimiento `ENTRADA`.
  La migración aditiva `src/migrations/20261216180000-add-purchase-date-to-movements.js`
  permite mantener `NULL` para los movimientos históricos. La fecha del
  catálogo ya no se captura ni se muestra en su pantalla.
- El catálogo presenta las dimensiones como Largo × Ancho × Espesor (mm).
- La creación de materiales valida la condición permitida; si no se envía,
  el servicio asigna `NUEVO`.
- El frontend incorpora la página `AdminMaterialsPage` para alta, consulta,
  actualización y clasificación.
- Las escrituras de materiales, catálogos, ubicaciones y máquinas requieren
  token de administrador en las rutas de backend.

### Retornos

- `salidaCorte.service.js` rechaza la devolución a un nivel distinto de
  `salida.nivel_origen_id` antes de modificar existencias o crear el movimiento.
- El formulario de retorno usa como destino la ubicación de origen de la
  salida seleccionada y no permite cambiarla.

### Reporte de láminas enviadas a corte

- `GET /api/movimientos-inventario/reporte-salidas?periodo=semanal` devuelve
  las salidas desde el lunes hasta el domingo de la semana actual.
- `GET /api/movimientos-inventario/reporte-salidas?periodo=mensual` devuelve
  las salidas del mes calendario actual.
- Ambos rangos usan `America/Bogota`, cuentan únicamente movimientos
  `SALIDA_SECC` y suman las láminas por `SECC 1` a `SECC 4`. El reporte
  también muestra el número de salidas por máquina e incluye máquinas sin
  movimientos con valor cero.
- El Dashboard incorpora selectores de semana y mes, totales y barras de
  distribución por máquina. El reporte es de solo lectura y no requiere
  migración.

### Imágenes de colores

- Los colores tienen una columna nullable `imagen_url`; la migración
  `20261216170000-add-color-image.js` conserva los colores existentes.
- Administradores pueden cargar imágenes JPG, PNG o WebP de hasta 5 MB al
  crear o actualizar un color. El backend verifica el tipo y la firma del
  archivo y guarda la ruta en PostgreSQL; el archivo se guarda en
  `uploads/colores` con un nombre UUID.
- Los archivos están disponibles en `/uploads/colores/<nombre-seguro>` para
  su visualización desde el navegador. La carpeta debe persistir y estar
  incluida en los respaldos; no se guarda el archivo en PostgreSQL ni se
  sincroniza entre instancias automáticamente.
- La pantalla administrativa de colores muestra «Ver» cuando existe imagen
  y abre una vista ampliada. Al editar, se puede conservar la imagen actual.

### Interfaz de configuración

- La nueva página administrativa permite crear, listar, editar y desactivar
  zonas, estantes, niveles, máquinas, tipos de material, colores y texturas.
- La nueva página de materiales permite registrar y actualizar sus
  características, fecha de compra y condición.

## Pendientes que requieren diseño antes de implementar

1. **Retales reutilizables como existencias consumibles:** definir si un retal
   se convertirá en un material `SOBRANTE` con inventario propio o si se
   mantendrá una entidad separada con operaciones de reserva/traslado/consumo.
   No se deben contar piezas de retal como láminas completas.
2. **Piezas dañadas:** definir si una pieza dañada es un retal con estado
   `DAÑADO`, una lámina completa dañada o ambos; el inventario actual no
   clasifica unidades individuales dentro de una misma fila.
3. **Proyectos y órdenes:** definir campos, clientes, estados, cantidades,
   asignación a máquinas, reservas, consumo real, producción y relación de
   entregas antes de crear tablas o endpoints.
4. **Permisos:** acordar acciones permitidas por rol para entradas,
   traslados, reservas, ajustes, corte y retornos. En el código actual, solo
   la administración de configuración y usuarios es exclusiva de
   `ADMINISTRADOR`.
5. **Alertas y reportes adicionales:** acordar si el mínimo de 5 se evalúa
   por ubicación, por material sumado globalmente o ambos; definir filtros y
   formato para desperdicio, ocupación, compras y rendimiento.
6. **Compras/costos:** definir proveedores, órdenes, precios, moneda,
   impuestos y cómo atribuir el costo a los materiales y retales.
7. **Concurrencia en alta de inventario:** las filas existentes se bloquean
   para operaciones concurrentes, pero una fila aún inexistente no se puede
   bloquear; la restricción única de base de datos evita duplicados, aunque
   una colisión concurrente puede hacer que una solicitud falle y necesite
   reintento.

## Verificación realizada y pasos de despliegue

- `npm run build` del frontend pasó después de los cambios.
- `node --check` pasó para los archivos JavaScript del backend modificados.
- El backend no declara una suite de pruebas automatizadas en `package.json`.
- La migración `20261208230000-add-material-condition-and-purchase-date`
  se aplicó correctamente en la base de desarrollo configurada localmente.
  Los campos nuevos quedaron sin clasificar/fecha para las filas existentes.
- `npm run sequelize -- db:migrate:status` confirma la migración como `up` en
  la base de desarrollo.
- No se insertaron datos de prueba ni se verificaron los flujos funcionales
  con Postman durante esta revisión. Las bases de otros entornos deben
  migrarse por separado.
- El endpoint de reporte de salidas a corte es de solo lectura y no requiere
  migración. Verifica los periodos `semanal` y `mensual` con Postman y compara
  sus totales contra movimientos `SALIDA_SECC` del mismo rango horario de
  `America/Bogota`.
- En la implementación del reporte se consultó la base de desarrollo para
  ambos periodos y se compararon los totales agregados con los movimientos
  `SALIDA_SECC` del rango. Los totales coincidieron; un periodo inválido se
  rechazó con HTTP 400. No se crearon ni modificaron registros.
- Antes de migrar otra base con información, realiza un respaldo y ejecuta
  desde `BodegaPromar-Backend`:

  ```bash
  npm run sequelize -- db:migrate
  ```

- Comprueba la migración aplicada con el estado de Sequelize CLI; luego
  prueba alta/edición de materiales, permisos de administrador y retornos a
  la ubicación correcta e incorrecta. Para el retorno inválido, confirma que
  no se alteraron inventario ni movimientos.
- Para habilitar imágenes de colores, aplica la migración
  `20261216170000-add-color-image.js` y configura almacenamiento persistente
  y respaldo de `uploads/colores` en cada entorno.
- El `down` de la migración restablece la restricción histórica por
  características. Si ya se crearon materiales con dimensiones iguales y
  distintas condiciones, PostgreSQL puede rechazar ese rollback hasta que se
  resuelvan esos duplicados de negocio.
