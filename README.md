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
Incluye landing responsive, login con Supabase Auth, panel protegido, endpoint de salud y esquema inicial SQL. No incluye registros simulados. Los módulos transaccionales aún no constituyen un ERP terminado.

### Configuración inicial de Supabase
1. Crea un proyecto Supabase dedicado a Neotech.
2. Configura `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` en el entorno local o de despliegue. No uses claves `service_role` en el cliente ni en variables `NEXT_PUBLIC_*`.
3. Aplica en orden las migraciones de `supabase/migrations/`: primero `202612120001_initial_schema.sql` y luego `202612280001_organization_bootstrap.sql`.
4. Registra una cuenta desde el flujo de autenticación de Supabase.
5. Entra en `/app` y crea la organización inicial. El servidor invoca una función SQL `SECURITY DEFINER` que crea la organización y vincula al usuario autenticado como `owner` dentro de una sola transacción.
6. Comprueba que el usuario ve únicamente las organizaciones de las que es miembro. Las políticas RLS siguen siendo la frontera de autorización de los datos.

La función de bootstrap no usa una clave administrativa desde el navegador. Rechaza llamadas sin identidad autenticada y valida el nombre de la organización. Si la migración no está aplicada, el panel muestra un error de configuración en lugar de fingir que la organización se creó.

## Seguridad
No se almacenan secretos en Git. Las rutas privadas validan claims y usuario autenticado. Las tablas expuestas usan RLS y políticas por organización/rol. Las operaciones irreversibles deberán exigir confirmación y registrar auditoría.
