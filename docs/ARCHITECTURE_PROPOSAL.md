# ARCHITECTURE_PROPOSAL.md

## Nexova Solutions — propuesta de arquitectura de backend

## 1. Patron arquitectonico

Se propone una **arquitectura en capas organizada por dominios de negocio**. FastAPI sera el framework de la API central y el codigo se dividira por las areas reales de Nexova: seleccion de talento, atencion al cliente, capacitacion corporativa, ventas, marketing, recursos humanos y direccion ejecutiva.

### Justificacion vinculada al negocio

La estructura debe resolver problemas concretos descritos en el briefing y en el memory bank:

- Nexova opera tres servicios principales y varios departamentos internos. Separar routers, servicios y repositorios por dominio evita que las reglas de seleccion, soporte, formacion y ventas se mezclen en un unico modulo.
- El soporte trabaja contra un SLA de 24 horas y actualmente tiene resoluciones cercanas a 48 horas. El dominio de soporte necesita medicion de SLA, trazabilidad y endpoints rapidos, mientras que el scoring de CV puede aceptar trabajo asincrono; una arquitectura central modular permite adoptar estrategias distintas sin aislar todo el sistema.
- Los datos estan hoy repartidos entre HubSpot, Zendesk, un ATS antiguo, Google Workspace y hojas de calculo. La capa de repositorio puede integrar estas fuentes gradualmente sin obligar a cambiar todos los endpoints al mismo tiempo.
- El equipo necesita visibilidad ejecutiva compartida. El dominio ejecutivo consumira contratos estables de los demas dominios para construir dashboards e informes sin leer directamente tablas ajenas.
- El scoring y las recomendaciones de personas deben ser explicables y sujetos a revision humana. La logica de IA pertenece a un modulo de dominio, pero sus decisiones se entregan como datos evaluables y no como decisiones automaticas definitivas.
- El repositorio esta en fase de plantilla y no tiene aun base de datos, proveedor de IA, autenticacion ni frontend seleccionado. Una API modular permite demostrar un primer flujo vertical sin introducir la complejidad de red y despliegue de microservicios.

### Decision de evolucion

El sistema debe comenzar como una API monolitica modular. Cada dominio sera el limite natural para futuras extracciones, pero no se creara un servicio independiente hasta que existan una carga, dependencia o requisito de despliegue que justifique ese costo. Los repositorios compartiran inicialmente una base de datos, con esquemas o bases separadas como una evolucion posterior, no como una suposicion inicial.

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

- `router.py`: rutas HTTP, validacion transportada por Pydantic y delegacion a la capa de servicio. No debe contener reglas de negocio, SQL ni llamadas directas a proveedores externos.
- `schemas.py`: contratos de entrada y salida; representa la API sin exponer internamente los modelos de persistencia.
- `service.py`: reglas del dominio, casos de uso, orquestacion y supervisiones humanas; es la unica capa que decide como combinar repositorios y agentes.
- `repository.py`: acceso a persistencia o integraciones externas. Debe cumplir contratos para permitir sustituir una fuente sin cambiar el caso de uso.
- `models.py`: representacion de persistencia privada del dominio. Otros dominios no deben importar estos modelos directamente.

El paquete `core/` solo contiene infraestructura transversal: configuracion, base de datos, autenticacion, seguridad, caché, telemetria y excepciones. El paquete `shared/` solo contiene utilidades reutilizables sin reglas comerciales.

La dependencia permitida es principalmente descendente: `router -> service -> repository` o `router -> service -> ai_agent`. Los modulos no deben acceder directamente al router o al servicio privado de otro dominio; las dependencias transversales se expresaran mediante servicios publicos o interfaces documentadas.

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

## 4. Convenciones FastAPI y origen de las decisiones

La propuesta se basa en las convenciones documentadas por FastAPI, no solo en preferencias de equipo:

| Convencion investigada                                                                                                                | Decision en este documento                                                                                                   | Fuente oficial                                                                                                                                                             |
| ------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Dividir una aplicacion grande en modulos con `APIRouter` y montar routers desde `main.py`, con prefijos, tags y dependencias comunes. | Un `router.py` por dominio, un prefijo `/api/v1/<dominio>` y montaje central desde `main.py`.                                | [FastAPI: Bigger Applications - Multiple Files](https://fastapi.tiangolo.com/tutorial/bigger-applications/)                                                                |
| Separar validacion HTTP de persistencia y usar `Depends` para recursos compartidos.                                                   | Pydantic vive en `schemas.py`; SQLAlchemy vive en `models.py`; sesiones, usuario y logging se inyectan mediante `Depends`.   | [FastAPI: Dependencies](https://fastapi.tiangolo.com/tutorial/dependencies/) y [FastAPI: SQL (Relational) Databases](https://fastapi.tiangolo.com/tutorial/sql-databases/) |
| Generar automaticamente el esquema OpenAPI y exponerlo como documentacion de la API.                                                  | OpenAPI sera el contrato que sincronice frontend y backend sin copiar manualmente tipos.                                     | [FastAPI: First Steps / OpenAPI](https://fastapi.tiangolo.com/tutorial/first-steps/)                                                                                       |
| Limitar CORS mediante una lista explicita de orígenes y aplicar middleware.                                                           | `CORSMiddleware` se configura por entorno y solo acepta dominios de Nexova y localhost durante desarrollo.                   | [FastAPI: CORS](https://fastapi.tiangolo.com/tutorial/cors/)                                                                                                               |
| Cargar configuracion desde variables de entorno mediante settings.                                                                    | `config.py` usara Pydantic Settings para el backend y nunca expondrá secretos al frontend.                                   | [FastAPI: Settings and Environment Variables](https://fastapi.tiangolo.com/advanced/settings/)                                                                             |
| Validar entrada, serializar salida y usar codes HTTP semanticos.                                                                      | Cada endpoint declarara `response_model`, status code y errores estructurados; los routers no contendran reglas comerciales. | [FastAPI: Response Model](https://fastapi.tiangolo.com/tutorial/response-model/)                                                                                           |

Para mantener una aplicacion FastAPI reconocible, `main.py` debe registrar routers por dominio de una forma equivalente a:

```python
app.include_router(talent_selection.router, prefix="/api/v1/searches", tags=["talent-selection"])
app.include_router(customer_support.router, prefix="/api/v1/support", tags=["customer-support"])
app.include_router(corporate_training.router, prefix="/api/v1/training", tags=["corporate-training"])
```

Cada modulo exportara su propia instancia `APIRouter`. La respuesta, la validacion y la orquestacion deben usar Pydantic y dependencias oficiales de FastAPI; SQLAlchemy, migraciones, proveedores de IA y otros detalles se colocaran detras de servicios y repositorios.

## 5. Separacion frontend y backend

El frontend se ubicara en `uis/` y el backend en `services/`. Ambos pueden coexistir en el monorepo, pero son sistemas separados con dependencias, procesos y despliegues independientes.

- El frontend conocido actualmente es `uis/website/`; los futuros backoffice, portales y dashboards tambien deben vivir bajo `uis/`.
- El backend sera la unica capa que acceda a bases de datos y APIs externas.
- El frontend consumira `/api/v1/*` mediante HTTP/REST y autenticara sus requests segun el mecanismo que se adopte.
- FastAPI generara OpenAPI automaticamente. Ese documento sera el contrato vivo para revisar endpoints, modelos y cambios incompatibles.
- El frontend no importara funciones, modelos SQLAlchemy ni secretos del backend.
- El backend validara toda entrada con Pydantic y aplicara autorizacion independientemente de lo que valide la interfaz.
- Los despliegues deben poder ejecutarse de forma independiente para reducir el acoplamiento operativo.

### Comunicacion por API

Un flujo concreto sera: el frontend envia `GET /api/v1/sales/pipeline`; FastAPI valida autenticacion y parametros, delega en el servicio de ventas, el repository consulta datos locales o HubSpot y devuelve un modelo Pydantic serializado como JSON. Para una operacion asincrona de IA, el frontend envia `POST`, recibe un identificador de tarea y consulta su estado sin mantener una conexion HTTP abierta durante todo el proceso.

### CORS

El middleware `CORSMiddleware` debe registrarse en `main.py` o en `core/middleware.py` y limitar los orígenes segun el entorno:

- Desarrollo: `http://localhost:3000`, `http://localhost:5173` y otros orígenes locales que use el frontend elegido.
- Staging: dominios de staging conocidos.
- Produccion: dominios exactos de Nexova, por ejemplo portales de candidatos y backoffice, sin comodines.

Las cabeceras necesarias deben incluir `Authorization`, `Content-Type` y `X-Request-ID`; los metodos permitidos deben limitarse a los verbos utilizados por la API.

### Variables de entorno

La API se configurara mediante Pydantic Settings y el frontend mediante variables publicas propias del framework elegido. La API puede necesitar:

- `DATABASE_URL`
- `REDIS_URL`
- `OPENAI_API_KEY` o el proveedor de IA finalmente elegido
- `CORS_ORIGINS`
- `ATS_LEGACY_API_URL`
- `SUPPORT_SLA_THRESHOLD_HOURS`

El frontend puede necesitar una variable como `PUBLIC_API_BASE_URL=https://api.nexova.example/api/v1`, pero no debe recibir claves privadas ni datos de conexion del servidor. Estas decisiones concretas quedan sujetas a seleccionar base de datos, proveedor de IA y entorno de despliegue.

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
