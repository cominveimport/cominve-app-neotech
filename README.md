## Neotech — Plataforma empresarial

Primera base de la plataforma Neotech, adaptable a móviles y escritorio.

## Stack
- Next.js App Router + TypeScript.
- Supabase Auth con cookies SSR.
- PostgreSQL administrado por Supabase.
- Row Level Security (RLS) para aislamiento por organización y rol.
- Route Handlers como API del servidor.

## Módulos previstos
Inventario, ventas, compras, clientes, proveedores, reportes y asistente Neotech AI.

## Requisitos
Node.js 22 o superior y un proyecto Supabase dedicado a Neotech.

## Desarrollo local (Windows PowerShell)
```powershell
Copy-Item .env.example .env.local
npm install
npm run dev
```
Completa `.env.local` con `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` desde el panel Connect. Nunca expongas claves secretas o service_role en variables NEXT_PUBLIC.

## Estado de esta entrega
Incluye landing responsive, login con Supabase Auth, panel protegido, endpoint de salud y esquema inicial SQL. No incluye registros simulados. Los módulos transaccionales y la API de negocio requieren aplicar el esquema, crear una organización y completar las operaciones de servidor antes de usar datos reales.

## Seguridad
No se almacenan secretos en Git. Las rutas privadas validan claims y usuario autenticado. Las tablas expuestas usan RLS y políticas por organización/rol. Las operaciones irreversibles deberán exigir confirmación y registrar auditoría.
