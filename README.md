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

1. En Supabase ve a **Authentication > Settings**.
2. Habilita el proveedor **Email**.
3. Registra el correo indicado en `ADMIN_EMAIL` como usuario con contraseña.
4. Ese será el único correo que podrá acceder a `/admin` (el middleware y las
   acciones validan `user.email === process.env.ADMIN_EMAIL`).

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

## 6. Rutas principales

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