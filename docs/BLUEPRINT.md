# Arquitectura objetivo
Frontend React/TypeScript/Vite, diseño azul/blanco/verde, responsive y táctil. Tailwind/shadcn deseables pero no requisito para publicar la primera versión. Separar UI, casos de uso, dominio, contratos y adaptadores. Zustand solo si aporta valor; IndexedDB/Dexie para persistencia local, migración versionada y recuperación; PWA con caché versionada. API simulada bajo contratos compatibles con futuro Laravel/PostgreSQL. Backend futuro valida todas las reglas críticas, permisos y concurrencia. GitHub Pages únicamente demo estática; nunca dinero ni datos reales. No serverless.
# Políticas operativas conocidas
- CAJ-01 base inicial inmutable en cierre; CAJ-02 relevo con conteo; CAJ-03 diferencias justificadas y controladas.
- FIN-01 foto no acredita transferencia; FIN-02 liberación excepcional con autorización de riesgo; FIN-03 crédito solo autorizado por propietario.
- PED-01 preparar solo con pago acreditado o modalidad autorizada; PED-02 faltantes/parciales acordados con cliente; PED-03 versionar antes de despacho, correctivo después.
- LOG-01 separar cargo cliente, costo domicilio, anticipo y responsable.
- Operación normal se cierra en su flujo; excepciones controladas sin fingir cierre ni bloquear otras operaciones.
Estas son las políticas recuperadas con detalle; no inventar las restantes del conjunto aprobado de 15. Verificar contra documentación original si está disponible.
