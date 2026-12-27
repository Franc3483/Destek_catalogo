# Catálogo de Afiliados Mercado Libre

Catálogo público rápido y limpio de productos afiliados de Mercado Libre,
construido con Next.js (App Router), TypeScript, Tailwind CSS y Supabase
(Postgres + Auth). Listo para desplegar en Vercel sin dominio propio.

## Estructura del proyecto

```
catalogo-afiliados/
├── app/
│   ├── layout.tsx
│   ├── page.tsx
│   ├── go/[slug]/route.ts
│   ├── admin/
│   │   ├── layout.tsx
│   │   ├── login/page.tsx
│   │   ├── page.tsx
│   │   ├── products/new/page.tsx
│   │   └── products/[id]/edit/page.tsx
│   └── globals.css
├── components/
├── lib/
│   ├── actions/
│   ├── supabase/
│   └── validations.ts
├── sql/
│   └── schema.sql
├── next.config.mjs
├── tailwind.config.ts
├── postcss.config.js
├── tsconfig.json
├── .env.example
└── README.md
```

## 1. Base de datos en Supabase

1. Crea un proyecto en [Supabase](https://supabase.com).
2. Abre el **SQL Editor** y ejecuta el contenido de `sql/schema.sql`.
3. Esto crea las tablas `categories`, `products` y `click_events`, habilita RLS,
   define políticas de lectura pública y crea la función `increment_product_clicks`.
4. El script es **re-ejecutable**: incluye los `GRANT` que el rol `anon`
   necesita sobre `categories` y `products`. Si la API responde
   `permission denied for table categories`, vuelve a ejecutar el script completo.
5. Ejecuta también **`sql/admin-policies.sql`** (o el bloque final de
   `schema.sql`). Son las políticas RLS que permiten al administrador
   **crear, editar y borrar** productos, categorías y registrar clics.
   **Son necesarias** para que el panel funcione: las escrituras se hacen con
   la sesión del usuario, no con la service role key.

## 2. Variables de entorno

Copia `.env.example` a `.env.local` (desarrollo) y configura las mismas variables
en **Vercel > Configuración > Variables de entorno**:

| Variable | Descripción | Ejemplo |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | URL de tu proyecto Supabase | `https://xxxxx.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Clave pública anon | `eyJhbG...` |
| `SUPABASE_SERVICE_ROLE_KEY` | Clave de servicio (solo servidor) | `eyJhbG...` |
| `ADMIN_EMAIL` | Correo del administrador único | `admin@tu-dominio.com` |
| `NEXT_PUBLIC_SITE_URL` | Opcional, para OpenGraph | `https://tu-app.vercel.app` |

⚠️ `SUPABASE_SERVICE_ROLE_KEY` nunca se expone al cliente. Solo se usa en Server
Actions y Route Handlers.

## 3. Auth en Supabase

1. En Supabase ve a **Authentication > Settings** y habilita el proveedor **Email**.
2. Define `ADMIN_EMAIL` en Vercel (Production y Preview) si quieres cambiar el
   correo autorizado. **Es opcional**: por defecto la app usa
   `franc3483ofi@gmail.com` (constante `DEFAULT_ADMIN_EMAIL` en
   `lib/admin-config.ts`). Ese correo es el único autorizado como administrador.
3. Entra en `/admin/login` y abre la pestaña **"Crear cuenta"**. El servidor
   valida en el backend que el correo coincida con `ADMIN_EMAIL` (sin importar
   mayúsculas) y crea el usuario con la contraseña que elijas.
   - Si `SUPABASE_SERVICE_ROLE_KEY` es válida, la cuenta se crea **confirmada**
     y entras al panel de inmediato.
   - Si no lo es, Supabase envía un **correo de confirmación** a esa dirección:
     ábrelo, confirma la cuenta y ya podrás iniciar sesión.
     - Si el correo no llega, usa **"Reenviar correo de confirmación"**.
     - Si olvidaste la contraseña, usa **"¿Olvidaste tu contraseña?"** para
       recibir un enlace de recuperación en el correo autorizado.
4. Para que los enlaces de confirmación y recuperación funcionen, en Supabase →
   **Authentication → URL Configuration** define:
   - **Site URL**: `https://destek-catalogo.vercel.app`
   - **Redirect URLs**: `https://destek-catalogo.vercel.app/admin/login`
5. Solo ese correo puede acceder a `/admin`: el middleware y las Server Actions
   comparan `user.email` contra `ADMIN_EMAIL` sin distinguir mayúsculas.

## 4. Instalación y desarrollo local

```bash
npm install
cp .env.example .env.local
# Edita .env.local con tus valores reales
npm run dev
```

Abre `http://localhost:3000`.

## 5. Despliegue en Vercel (sin dominio propio)

1. Sube el código a un repositorio GitHub.
2. Conecta el repositorio en **Vercel** (Add New Project > Import Git Repository).
3. Vercel detectará Next.js automáticamente. Usa los ajustes por defecto.
4. Agrega las variables de entorno listadas en la sección **2**.
5. Despliega. La aplicación estará disponible en `https://tu-app.vercel.app`.
6. Las rutas son relativas (`/go/[slug]`, `/admin`, etc.), por lo que no
   requieren un dominio propio.

## 6. Importar productos desde Mercado Libre

En **Nuevo producto / Editar producto** hay un panel *"Importar desde Mercado
Libre"* que permite pegar el enlace del producto (también sirve un link de
afiliado) y rellenar automáticamente el título, el precio, la imagen, la
descripción y la categoría.

Mercado Libre bloquea la lectura de sus páginas desde servidores (403
anti-bot), por eso la app **no hace scraping**. Aun así, del propio enlace se
extraen sin credenciales:

| Dato | Origen |
|---|---|
| Título | del slug de la URL (`/almohada-spring-air-.../`) |
| Imagen | del CDN `mlstatic.com` usando el ID del item (`D_NQ_NP_2X_<id>-V-F.jpg`) |
| Badge “Oferta” | del filtro `pdp_filters=deal...` del enlace |
| ID del producto | del propio enlace (`MLM20649365`) |

El **precio** y la **descripción** solo están disponibles con la API oficial:
para eso hay que registrar una app gratis en
[developers.mercadolibre.com](https://developers.mercadolibre.com) y definir
en Vercel:

| Variable | Descripción |
|---|---|
| `MERCADOLIBRE_CLIENT_ID` | Client ID de la app |
| `MERCADOLIBRE_CLIENT_SECRET` | Secret de la app |
| `MERCADOLIBRE_SITE_ID` | Marketplace (por defecto `MLM` = México) |

Sin esas credenciales, el importador rellena título, imagen y badge, y te
avisa con un aviso de lo que falta por completar. Los links cortos de
afiliado (`/sec/…`) no contienen el ID del producto, así que para esos usa
la opción **“buscar por nombre”** y elige el resultado.

## 7. Rutas principales

| Ruta | Descripción | Acceso |
|---|---|---|
| `/` | Catálogo público con búsqueda, filtros y grid de tarjetas | Público |
| `/go/[slug]` | Contabiliza clic y redirige (302) a `affiliate_url` | Público |
| `/admin/login` | Inicio de sesión con Supabase Auth | Público |
| `/admin` | Dashboard protegido (KPIs, productos, categorías) | Solo admin |
| `/admin/products/new` | Crear producto | Solo admin |
| `/admin/products/[id]/edit` | Editar producto | Solo admin |

## Seguridad

- RLS impide escritura pública directa en tablas.
- `SUPABASE_SERVICE_ROLE_KEY` solo existe en el servidor.
- Todas las rutas de `/admin` están protegidas por middleware y verifican
  `ADMIN_EMAIL`.
- Las URLs de afiliado se validan para comenzar con `https://`.
- Entradas validadas con Zod.