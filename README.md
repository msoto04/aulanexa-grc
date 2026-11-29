# Aulanexa GRC

Aplicación web de cumplimiento y gestión de riesgos para el caso ficticio **Aulanexa S.L.** (GRC Challenge).
Une ISO/IEC 27001:2022, ENS categoría ALTA y RGPD + LOPDGDD en un catálogo único de controles conectado al registro de riesgos (MAGERIT v3).

Todos los datos son **ficticios**.

## Qué tiene

| Sección | Para qué sirve |
|---|---|
| Panel | KPIs, mapa de calor con migración inherente → residual, evolución de la exposición durante el curso, riesgos fuera del apetito, vencimientos. Cambia según el rol. |
| Registro de riesgos | Todos los campos del enunciado (nombres en inglés como subtítulo), filtros, orden y exportación CSV. |
| Ficha de riesgo | Ciclo de vida completo: identificación → evaluación → controles y residual (cálculo en vivo) → tratamiento → validación → aceptación/revisión. |
| Mis tareas | Tratamientos asignados, pendientes de validar, rechazados y revisiones. |
| Catálogo unificado | 23 controles UCC con estado y brecha. |
| Mapeo normativo | 30 correspondencias ISO ↔ ENS ↔ RGPD (Total / Parcial / Inexistente). |
| Trazabilidad | Grafo requisito → control → riesgo → tratamiento. |
| Cumplimiento | Cobertura por marco y por dominio. |
| Simulador «¿y si…?» | Marca controles como implantados y mira cómo cambian riesgo, apetito y cumplimiento sin tocar datos. |
| Activos y procesos | Inventario MAGERIT con valoración C-I-D-A-T. |
| Informe | Informe ejecutivo automático, imprimible a PDF. |
| Histórico de cambios | Auditoría generada por la base de datos. |

### Seguridad: dónde se aplican las reglas

Las reglas no están solo en la pantalla, están **en la base de datos** (PostgreSQL de Supabase):

- **RLS (Row Level Security):** cada usuario solo recibe las filas que le corresponden. Un responsable de tratamiento no ve riesgos ajenos aunque llame a la API a mano.
- **Triggers:** calculan residual, objetivo y estado; impiden que quien ejecuta un tratamiento lo valide (segregación de funciones); exigen evidencia antes de pedir validación; registran el histórico y la auditoría.
- **Funciones `accept_risk` / `revoke_acceptance`:** aplican el apetito de riesgo (datos de NEE solo con residual Bajo, Crítico nunca, etc.).
- El rol de cada usuario está en `app_metadata`, que solo puede escribir el servidor. Nadie puede registrarse como admin.

### Roles de prueba (contraseña de todos: `Aulanexa-2026!`)

| Email | Rol | Qué puede hacer |
|---|---|---|
| admin@aulanexa.test | Administración | Todo, incluido borrar |
| marta.ibarra@aulanexa.test | Dirección | Ve todo, solo consulta (acepta riesgos Altos) |
| javier.ortuno@aulanexa.test | Gestión de riesgos (CISO) | Crea y evalúa riesgos, asigna tratamientos, acepta hasta Medio |
| lucia.benavente@aulanexa.test | Tratamiento | Solo sus riesgos y tareas |
| sergio.ledesma@aulanexa.test | Tratamiento | Solo sus riesgos y tareas |
| elena.carrasco@aulanexa.test | Tratamiento | Solo sus riesgos y tareas |
| andres.penalver@aulanexa.test | Validación (DPO) | Valida o rechaza tratamientos ajenos |
| nuria.salvatierra@aulanexa.test | Validación (auditoría) | Valida o rechaza tratamientos ajenos |

---

## Puesta en marcha paso a paso

Necesitas: una cuenta en [supabase.com](https://supabase.com), una en [vercel.com](https://vercel.com), una en GitHub y Node.js 20 o superior en tu ordenador.

### 1. Crear el proyecto en Supabase

1. En Supabase: **New project**. Nombre `aulanexa-grc`, región **Europe (Frankfurt o Paris)**, apunta la contraseña de la base de datos.
2. Espera a que termine de crearse (1-2 minutos).
3. Ve a **Authentication → Sign In / Providers** y **desactiva "Allow new users to sign up"**. Así solo existen los usuarios que crea el script.

### 2. Crear las tablas

1. **SQL Editor → New query**.
2. Abre `supabase/schema.sql`, copia todo, pégalo y pulsa **Run**. Debe terminar en "Success. No rows returned".

### 3. Crear los usuarios

1. En Supabase: **Project Settings → API** (o **API Keys**). Copia:
   - Project URL
   - clave `anon` / `publishable` (pública)
   - clave `service_role` / `secret` (**secreta, no la compartas**)
2. En la carpeta del proyecto, copia `.env.example` a `.env` y rellena las tres.
3. En una terminal dentro de la carpeta:

   ```bash
   npm install
   npm run setup
   ```

   Verás los 8 usuarios creados.

### 4. Cargar los datos

1. **SQL Editor → New query**.
2. Pega el contenido de `supabase/seed.sql` y pulsa **Run**.

Si algún día quieres dejar los datos como al principio, vuelve a ejecutar `seed.sql`.

### 5. Comprobar los privilegios (evidencia para la memoria)

```bash
npm run test:rls
```

Inicia sesión con cada usuario usando solo la clave pública (igual que el navegador) y prueba qué ve y qué no puede hacer. Haz captura de la salida para el anexo de pruebas.

### 6. Probar en tu ordenador

```bash
npm run dev
```

Abre http://localhost:5173 e inicia sesión con cualquier usuario de la tabla.

### 7. Publicar en Vercel

1. Sube la carpeta a un repositorio **privado** de GitHub. El `.gitignore` ya excluye `.env`; comprueba que no aparece en el repositorio.
2. En Vercel: **Add New → Project**, importa el repositorio. Vercel detecta Vite solo.
3. En **Environment Variables** añade **solo**:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_SHOW_DEMO_USERS` = `true` (muestra los usuarios de prueba en la pantalla de acceso; ponlo a `false` si no lo quieres)
4. **Deploy**. Te dará una URL tipo `aulanexa-grc.vercel.app`.
5. **Nunca** pongas `SUPABASE_SERVICE_ROLE_KEY` en Vercel: con ella se salta toda la seguridad.

### 8. Darle acceso al profesor

Pásale la URL de Vercel y la tabla de usuarios con la contraseña. Si queréis que el repositorio también lo vea, añádelo como colaborador en GitHub.

---

## Modo demostración sin Supabase

Si arrancas la app **sin** `.env` (`npm run dev`), funciona igual con los datos guardados en el navegador (localStorage) y aparece el aviso «Modo demostración local». Sirve de plan B si falla la conexión el día de la presentación. Las reglas se imitan en el código del navegador, así que **aquí la seguridad no es real**: para la defensa usad la versión con Supabase.

## Estructura

```
supabase/schema.sql     tablas, cálculos, reglas, RLS y auditoría
supabase/seed.sql       datos del caso (generado desde src/data/seed.ts)
src/data/seed.ts        fuente única de datos (requisitos, controles, riesgos…)
src/lib/risk.ts         metodología: P×I, niveles, residual, apetito
src/lib/supabaseApi.ts  conexión con Supabase
src/lib/localApi.ts     modo demostración local
src/pages/              una página por sección
src/components/         gráficos (SVG propios) y grafo de trazabilidad
scripts/setup.ts        crea los usuarios
scripts/test-rls.ts     prueba de privilegios
```

Si cambias datos en `src/data/seed.ts`, regenera el SQL con `npx tsx scripts/seed-sql.ts`.
