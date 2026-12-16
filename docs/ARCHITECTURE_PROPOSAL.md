# ARCHITECTURE_PROPOSAL.md

## Nexova Solutions — propuesta de arquitectura de backend

## 1. Patron arquitectonico

Se propone una arquitectura en capas organizada por dominios de negocio. FastAPI sera el framework de la API central, pero la organizacion del codigo seguira separacion por dominios: seleccion de talento, atencion al cliente, capacitacion corporativa, ventas, marketing, recursos humanos y direccion ejecutiva.

### Justificacion

- Alinea la estructura del backend con las areas y servicios reales de Nexova.
- Permite que el equipo trabaje en modulos relativamente independientes.
- Separa los endpoints de la logica de negocio y del acceso a datos.
- Permite evolucionar primero dentro de una API centralizada y extraer microservicios solo cuando exista una necesidad operativa comprobada.
- Facilita incorporar agentes de IA como servicios especializados sin mezclar IA y transporte HTTP.
- Encaja con el estado actual del repositorio: no hay decisiones tecnicas cerradas ni una implementacion ejecutable que obligue a elegir microservicios desde el inicio.

### Patrones descartados inicialmente

| Patron         | Motivo                                                                                                                                                                                       |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Microservicios | Introducen costos operativos de despliegue, observabilidad y consistencia antes de que existan dominios y carga suficientes.                                                                 |
| Serverless     | Algunos procesos pueden ser largos o continuos, y el equipo necesita una operacion centralizada y observable desde el primer flujo vertical.                                                 |
| Hexagonal puro | Es viable a largo plazo, pero puede añadir abstracciones innecesarias al MVP documental. Los modulos pueden adoptar puertos internos cuando un dominio tenga integraciones que lo requieran. |

## 2. Estructura propuesta

```text
services/
└── api/
    ├── main.py
    ├── config.py
    ├── dependencies.py
    ├── core/
    │   ├── database.py
    │   ├── security.py
    │   ├── telemetry.py
    │   ├── cache.py
    │   ├── exceptions.py
    │   └── middleware.py
    ├── talent_selection/
    │   ├── router.py
    │   ├── schemas.py
    │   ├── service.py
    │   ├── repository.py
    │   └── models.py
    ├── customer_support/
    ├── corporate_training/
    ├── sales/
    ├── marketing/
    ├── hr/
    ├── executive/
    ├── ai_agents/
    │   ├── router.py
    │   ├── cv_scorer.py
    │   ├── support_chatbot.py
    │   ├── training_recommender.py
    │   └── rag_engine.py
    └── shared/
        ├── pagination.py
        ├── filters.py
        └── notifications.py
```

Cada dominio debe contener, cuando sea necesario:

- `router.py`: rutas HTTP y delegacion a la capa de servicio.
- `schemas.py`: modelos Pydantic de entrada y salida.
- `service.py`: reglas de negocio y orquestacion.
- `repository.py`: acceso a datos o integraciones externas.
- `models.py`: modelos de persistencia.

Las capas compartidas deben contener infraestructura reutilizable, no reglas de un dominio concreto.

## 3. Routers y endpoints

La API se versionara con el prefijo `/api/v1`. Las rutas propuestas agrupan operaciones por dominio:

### Seleccion de talento

| Metodo  | Ruta                             | Proposito                                      |
| ------- | -------------------------------- | ---------------------------------------------- |
| `POST`  | `/api/v1/searches`               | Crear una vacante o busqueda.                  |
| `GET`   | `/api/v1/searches`               | Listar busquedas.                              |
| `GET`   | `/api/v1/searches/{id}`          | Consultar una busqueda.                        |
| `POST`  | `/api/v1/searches/{id}/match`    | Ejecutar el matching explicable de candidatos. |
| `POST`  | `/api/v1/candidates`             | Registrar o cargar un candidato.               |
| `GET`   | `/api/v1/candidates/{id}`        | Consultar un candidato.                        |
| `PATCH` | `/api/v1/candidates/{id}/status` | Cambiar su estado en el proceso.               |

### Atencion al cliente

| Metodo  | Ruta                                  | Proposito                                |
| ------- | ------------------------------------- | ---------------------------------------- |
| `GET`   | `/api/v1/support/tickets`             | Listar tickets con filtros.              |
| `GET`   | `/api/v1/support/tickets/{id}`        | Consultar un ticket.                     |
| `PATCH` | `/api/v1/support/tickets/{id}/status` | Actualizar el estado.                    |
| `POST`  | `/api/v1/support/tickets/{id}/assign` | Asignar un agente.                       |
| `GET`   | `/api/v1/support/knowledge-base`      | Buscar conocimiento.                     |
| `POST`  | `/api/v1/support/chatbot/query`       | Consultar al asistente de primera linea. |
| `GET`   | `/api/v1/support/analytics/sla`       | Consultar cumplimiento de SLA.           |

### Capacitacion corporativa

| Metodo | Ruta                                        | Proposito                  |
| ------ | ------------------------------------------- | -------------------------- |
| `GET`  | `/api/v1/training/programmes`               | Consultar el catalogo.     |
| `POST` | `/api/v1/training/programmes/{id}/enrol`    | Inscribir participantes.   |
| `GET`  | `/api/v1/training/enrolments/{id}/progress` | Consultar progreso.        |
| `POST` | `/api/v1/training/recommendations`          | Solicitar recomendaciones. |

### Ventas

| Metodo  | Ruta                                         | Proposito                             |
| ------- | -------------------------------------------- | ------------------------------------- |
| `GET`   | `/api/v1/sales/pipeline`                     | Consultar el pipeline.                |
| `GET`   | `/api/v1/sales/deals/{id}`                   | Consultar una oportunidad.            |
| `PATCH` | `/api/v1/sales/deals/{id}/status`            | Cambiar su etapa.                     |
| `POST`  | `/api/v1/sales/prospects/{id}/suggest-angle` | Solicitar un enfoque asistido por IA. |

### Marketing, RR.HH. y direccion

- `/api/v1/marketing/*`: metricas, contenidos y newsletter.
- `/api/v1/hr/*`: empleados, ausencias, onboarding y KPIs internos.
- `/api/v1/executive/*`: dashboard ejecutivo, informes semanales y alertas.

Los routers deben mantener endpoints delgados: validar con Pydantic, delegar en servicios y transformar errores mediante manejadores comunes.

## 4. Convenciones FastAPI

- Crear un `APIRouter` independiente por dominio y montarlo desde `main.py`.
- Mantener separados los modelos Pydantic de los modelos de persistencia.
- Usar `Depends` para sesiones de base de datos, autenticacion y logging.
- Centralizar variables de entorno y settings con Pydantic Settings.
- Gestionar el esquema con migraciones de base de datos versionadas, preferiblemente con Alembic.
- Publicar el esquema OpenAPI generado por FastAPI como contrato compartido con frontend.
- Usar status codes, errores estructurados y nombres de rutas consistentes.
- Utilizar query parameters para filtros, paginacion y ordenacion.

## 5. Separacion frontend y backend

El frontend se ubicara en `uis/` y el backend en `services/`. Ambos pueden coexistir en el monorepo sin compartir dependencias ni ciclos de ejecucion.

- El backend sera la unica capa que acceda a bases de datos e integraciones externas.
- El frontend consumira `/api/v1/*` mediante HTTP/REST.
- OpenAPI actuara como contrato de integracion.
- La API aplicara CORS solo sobre los dominios autorizados en cada entorno.
- El backend gestionara secretos mediante variables de entorno y no los exponera al cliente.
- El frontend validara datos de presentacion, mientras FastAPI y Pydantic validaran el contrato del servidor.
- Los despliegues deben poder ejecutarse de forma independiente para reducir el acoplamiento operativo.

Variables posibles de backend:

- `DATABASE_URL`
- `REDIS_URL`
- `OPENAI_API_KEY` o el proveedor de IA finalmente elegido
- `CORS_ORIGINS`
- `ATS_LEGACY_API_URL`
- `SUPPORT_SLA_THRESHOLD_HOURS`

Las variables reales deben definirse despues de seleccionar base de datos, proveedor de IA y entorno de despliegue.

## 6. Consideraciones sobre datos e IA

- El ranking de candidatos debe ser explicable y sujeto a revision humana.
- Las consultas a IA deben registrar modelo, entrada relevante, resultado y coste sin almacenar datos personales innecesarios.
- Los procesos pesados deben ser asincronos, con estado y identificador de tarea.
- Las tareas interactivas pueden ser sincronas solo si tienen timeout corto y un comportamiento definido ante fallos.
- El acceso a datos personales debe limitarse por rol y finalidad.
- Deben aplicarse minimizacion, retencion y mecanismos de borrado segun las obligaciones aplicables.

## 7. Riesgos y mitigaciones

### Acoplamiento entre dominios

**Riesgo:** compartir tablas o importar modelos de otros modulos puede crear dependencias ocultas.

**Mitigacion:**

- Cada repository solo consulta los recursos que pertenecen a su dominio.
- Las comunicaciones transversales pasan por servicios o contratos definidos.
- Documentar la propiedad de tablas y esquemas.
- Separar esquemas PostgreSQL por dominio antes de considerar bases de datos independientes.

### Coste y latencia de IA

**Riesgo:** los endpoints pueden tardar demasiado o generar costes sin control.

**Mitigacion:**

- Diferenciar consultas interactivas de procesos asincronos.
- Aplicar timeouts y limites de concurrencia.
- Registrar consumo y coste por operacion.
- Exponer estados de tarea en vez de mantener requests HTTP abiertos durante procesos largos.
- Permitir revision humana y evaluacion antes de aprobar resultados sensibles.

### Falta de observabilidad

**Riesgo:** los fallos pueden atribuirse tarde y sin diagnostico util.

**Mitigacion:**

- Incorporar logging estructurado desde el primer flujo vertical.
- Asignar un request ID a cada operacion.
- Registrar latencia, estado y errores sin datos personales innecesarios.
- Evaluar OpenTelemetry y un destino central de metricas antes del despliegue.

### Integraciones legacy

**Riesgo:** HubSpot, Zendesk, ATS y Google Workspace pueden no tener APIs, formatos o permisos disponibles.

**Mitigacion:** no asumir integraciones ya disponibles. Validar acceso, licencias, esquemas y limites antes de implementar adapters de produccion.

## Resumen

La propuesta mantiene una API central con FastAPI y organiza el codigo por dominios de negocio. Esta opcion es coherente con el estado actual del monorepo, evita microservicios prematuros y permite evolucionar hacia servicios separados si crecen la carga o los limites operativos. La arquitectura debe incorporarse junto con observabilidad, privacidad, evaluacion de IA y tests desde el primer flujo vertical.
