# Política de seguridad — Neotech

## Alcance y estado

Este repositorio contiene una primera base de plataforma empresarial. No debe considerarse un ERP completo ni una versión certificada para producción. Las tablas expuestas por Supabase deben conservar Row Level Security (RLS) habilitado y las políticas deben revisarse junto con cada migración.

## Reportar una vulnerabilidad

No publiques credenciales, tokens, datos personales ni detalles explotables en issues públicos. Para reportar un problema de forma privada, utiliza el canal privado de contacto de seguridad administrado por COMINVE. Si todavía no se ha comunicado un canal oficial, solicita primero uno al titular del proyecto y no adjuntes secretos a un issue público.

Incluye, cuando sea posible:
- Repositorio y commit o versión afectados.
- Descripción del impacto y condiciones necesarias para reproducirlo.
- Pasos mínimos de reproducción o una prueba de concepto no destructiva.
- Evidencia redactada para excluir tokens, claves, datos personales y contenido de clientes.

## Reglas de manejo

- No pruebes sistemas, cuentas ni datos de terceros sin autorización expresa.
- No publiques una vulnerabilidad antes de coordinar su corrección.
- No envíes claves Supabase, cookies, tokens o secretos por issues, commits, logs o capturas.
- Las variables `NEXT_PUBLIC_*` son públicas por diseño; nunca deben contener `service_role` ni otros secretos.
- Una respuesta HTTP correcta no sustituye la verificación de RLS en PostgreSQL.

## Verificación antes de producción

- Ejecutar `npm ci`, `npm run typecheck` y `npm run build`.
- Aplicar las migraciones en un proyecto Supabase de prueba.
- Probar aislamiento entre dos usuarios y dos organizaciones distintas.
- Probar las políticas de cada rol, incluido el rechazo de operaciones no autorizadas.
- Verificar que la función de bootstrap solo crea membresías para `auth.uid()`.
- Revisar logs, cabeceras, cookies, variables de entorno y dependencias.
- No cargar datos reales hasta completar las pruebas funcionales, de autorización y de recuperación.
