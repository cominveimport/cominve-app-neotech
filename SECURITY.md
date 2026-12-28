# Seguridad de Neotech

## Alcance

Neotech se encuentra en desarrollo. No debe considerarse listo para producción hasta completar la configuración de Supabase, el aprovisionamiento de organizaciones y miembros, las pruebas de autorización por rol y la revisión de despliegue.

## Reportar una vulnerabilidad

No publiques credenciales, tokens, datos personales ni detalles explotables en issues públicos.

Para reportar un problema de seguridad, utiliza la función de reporte privado de vulnerabilidades de GitHub del repositorio, si está habilitada. Si no está disponible, contacta directamente al propietario del repositorio por un canal privado y comparte:
- componente y versión o commit afectado;
- impacto observado y condiciones necesarias;
- pasos mínimos para reproducirlo, sin acceder a datos ajenos ni degradar servicios;
- una forma segura de coordinar la corrección.

No incluyas secretos ni datos reales de clientes en el reporte.

## Controles que deben mantenerse

- Mantener habilitado Row Level Security (RLS) en todas las tablas expuestas.
- No colocar claves `service_role`, contraseñas ni secretos en variables `NEXT_PUBLIC_*` ni en el repositorio.
- Validar autenticación y autorización en el servidor; la interfaz no es un control de acceso.
- Verificar que cada operación esté limitada a una organización y al rol correspondiente.
- No aplicar migraciones sobre una base de datos con datos reales sin respaldo y revisión previa.
- Registrar y revisar las operaciones sensibles antes de habilitarlas en producción.

## Estado de soporte

No se declara ninguna versión como soportada para producción mientras el proyecto permanezca en fase de desarrollo.
