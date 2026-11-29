// Datos de ejemplo de Aulanexa (ficticios). Es la única fuente de datos:
// la usan el script de instalación (Supabase) y el modo local de demostración.

export type Role = 'admin' | 'gestor' | 'responsable' | 'validador' | 'direccion';

export interface SeedUser { key: string; email: string; full_name: string; job_title: string; role: Role }

export const DEMO_PASSWORD = 'Aulanexa-2026!';

export const users: SeedUser[] = [
  { key: 'admin',   email: 'admin@aulanexa.test',            full_name: 'Administración GRC', job_title: 'Administrador de la plataforma', role: 'admin' },
  { key: 'ibarra',  email: 'marta.ibarra@aulanexa.test',     full_name: 'Marta Ibarra',       job_title: 'Directora general',            role: 'direccion' },
  { key: 'ortuno',  email: 'javier.ortuno@aulanexa.test',    full_name: 'Javier Ortuño',      job_title: 'CISO · Responsable de la Seguridad', role: 'gestor' },
  { key: 'benavente', email: 'lucia.benavente@aulanexa.test', full_name: 'Lucía Benavente',   job_title: 'Dir. Operaciones · Responsable del Sistema', role: 'responsable' },
  { key: 'ledesma', email: 'sergio.ledesma@aulanexa.test',   full_name: 'Sergio Ledesma',     job_title: 'CTO',                          role: 'responsable' },
  { key: 'carrasco', email: 'elena.carrasco@aulanexa.test',  full_name: 'Elena Carrasco',     job_title: 'Compras y proveedores',        role: 'responsable' },
  { key: 'penalver', email: 'andres.penalver@aulanexa.test', full_name: 'Andrés Peñalver',    job_title: 'Delegado de Protección de Datos', role: 'validador' },
  { key: 'salvatierra', email: 'nuria.salvatierra@aulanexa.test', full_name: 'Nuria Salvatierra', job_title: 'Calidad y auditoría interna', role: 'validador' },
];

export const frameworks = [
  { id: 'ISO',  name: 'ISO/IEC 27001', version: '2022', role: 'Eje del catálogo unificado y de la metodología' },
  { id: 'ENS',  name: 'Esquema Nacional de Seguridad', version: 'RD 311/2022 · categoría ALTA', role: 'Obligación contractual y legal' },
  { id: 'RGPD', name: 'RGPD + LOPDGDD', version: 'Reglamento (UE) 2016/679 · LO 3/2018', role: 'Obligaciones del encargado del tratamiento' },
];

export const domains = [
  { id: 'D1', name: 'Control de acceso e identidades' },
  { id: 'D2', name: 'Protección de datos personales' },
  { id: 'D3', name: 'Criptografía' },
  { id: 'D4', name: 'Copias de seguridad y continuidad' },
  { id: 'D5', name: 'Incidentes, registro y monitorización' },
  { id: 'D6', name: 'Proveedores y servicios en la nube' },
];

type Req = { id: string; framework_id: string; ref: string; title: string; summary: string; domain_id: string; applicable?: boolean; applicability?: string };
export const requirements: Req[] = [
  // ISO/IEC 27001:2022 · Anexo A
  { id: 'ISO-A.5.3',  framework_id: 'ISO', ref: 'A.5.3',  title: 'Segregación de funciones', summary: 'Separar funciones y áreas de responsabilidad en conflicto.', domain_id: 'D1' },
  { id: 'ISO-A.5.15', framework_id: 'ISO', ref: 'A.5.15', title: 'Control de acceso', summary: 'Reglas de acceso físico y lógico según requisitos de negocio y seguridad.', domain_id: 'D1' },
  { id: 'ISO-A.5.18', framework_id: 'ISO', ref: 'A.5.18', title: 'Derechos de acceso', summary: 'Conceder, revisar, modificar y retirar accesos según la política.', domain_id: 'D1' },
  { id: 'ISO-A.8.2',  framework_id: 'ISO', ref: 'A.8.2',  title: 'Derechos de acceso privilegiado', summary: 'Restringir y gestionar los accesos de administración.', domain_id: 'D1' },
  { id: 'ISO-A.8.5',  framework_id: 'ISO', ref: 'A.8.5',  title: 'Autenticación segura', summary: 'Tecnologías y procedimientos de autenticación seguros.', domain_id: 'D1' },
  { id: 'ISO-A.6.6',  framework_id: 'ISO', ref: 'A.6.6',  title: 'Acuerdos de confidencialidad', summary: 'Acuerdos de confidencialidad firmados por el personal y terceros.', domain_id: 'D1' },
  { id: 'ISO-A.5.34', framework_id: 'ISO', ref: 'A.5.34', title: 'Privacidad y protección de datos personales', summary: 'Identificar y cumplir los requisitos legales de privacidad.', domain_id: 'D2' },
  { id: 'ISO-A.8.10', framework_id: 'ISO', ref: 'A.8.10', title: 'Borrado de información', summary: 'Borrar la información cuando ya no se necesita.', domain_id: 'D2' },
  { id: 'ISO-A.8.24', framework_id: 'ISO', ref: 'A.8.24', title: 'Uso de criptografía', summary: 'Reglas de uso de la criptografía y gestión de claves.', domain_id: 'D3' },
  { id: 'ISO-A.8.13', framework_id: 'ISO', ref: 'A.8.13', title: 'Copias de seguridad de la información', summary: 'Hacer copias y probarlas regularmente según la política.', domain_id: 'D4' },
  { id: 'ISO-A.5.30', framework_id: 'ISO', ref: 'A.5.30', title: 'Preparación de las TIC para la continuidad', summary: 'Planificar, implantar, mantener y probar la continuidad TIC.', domain_id: 'D4' },
  { id: 'ISO-A.5.24', framework_id: 'ISO', ref: 'A.5.24', title: 'Planificación de la gestión de incidentes', summary: 'Procesos, roles y responsabilidades para gestionar incidentes.', domain_id: 'D5' },
  { id: 'ISO-A.5.26', framework_id: 'ISO', ref: 'A.5.26', title: 'Respuesta a incidentes', summary: 'Responder según procedimientos documentados.', domain_id: 'D5' },
  { id: 'ISO-A.8.15', framework_id: 'ISO', ref: 'A.8.15', title: 'Registro de eventos', summary: 'Generar, guardar, proteger y analizar registros de actividad.', domain_id: 'D5' },
  { id: 'ISO-A.8.16', framework_id: 'ISO', ref: 'A.8.16', title: 'Actividades de monitorización', summary: 'Vigilar redes, sistemas y aplicaciones para detectar anomalías.', domain_id: 'D5' },
  { id: 'ISO-A.5.19', framework_id: 'ISO', ref: 'A.5.19', title: 'Seguridad en las relaciones con proveedores', summary: 'Gestionar los riesgos de usar productos y servicios de proveedores.', domain_id: 'D6' },
  { id: 'ISO-A.5.20', framework_id: 'ISO', ref: 'A.5.20', title: 'Seguridad en los acuerdos con proveedores', summary: 'Acordar con cada proveedor los requisitos de seguridad.', domain_id: 'D6' },
  { id: 'ISO-A.5.21', framework_id: 'ISO', ref: 'A.5.21', title: 'Seguridad en la cadena de suministro TIC', summary: 'Gestionar los riesgos de la cadena de suministro de productos y servicios TIC.', domain_id: 'D6' },
  { id: 'ISO-A.5.23', framework_id: 'ISO', ref: 'A.5.23', title: 'Seguridad en el uso de servicios en la nube', summary: 'Contratar, usar, gestionar y abandonar servicios cloud de forma segura.', domain_id: 'D6' },
  // ENS · RD 311/2022 · Anexo II
  { id: 'ENS-op.acc.3', framework_id: 'ENS', ref: 'op.acc.3', title: 'Segregación de funciones y tareas', summary: 'Las tareas críticas exigen a dos o más personas.', domain_id: 'D1', applicability: 'CITA → ALTO: + R1' },
  { id: 'ENS-op.acc.4', framework_id: 'ENS', ref: 'op.acc.4', title: 'Proceso de gestión de derechos de acceso', summary: 'Mínimo privilegio, necesidad de conocer y revisión de accesos.', domain_id: 'D1', applicability: 'CITA → ALTO: aplica' },
  { id: 'ENS-op.acc.5', framework_id: 'ENS', ref: 'op.acc.5', title: 'Mecanismo de autenticación (usuarios externos)', summary: 'Autenticación de familias, docentes y alumnado.', domain_id: 'D1', applicability: 'CITA → ALTO: + [R2 o R3 o R4] + R5' },
  { id: 'ENS-op.acc.6', framework_id: 'ENS', ref: 'op.acc.6', title: 'Mecanismo de autenticación (usuarios de la organización)', summary: 'Autenticación de empleados y administradores.', domain_id: 'D1', applicability: 'CITA → ALTO: + [R1-R4] + R5 a R9' },
  { id: 'ENS-mp.per.2', framework_id: 'ENS', ref: 'mp.per.2', title: 'Deberes y obligaciones', summary: 'Informar al personal de sus deberes de seguridad.', domain_id: 'D1', applicability: 'Categoría: aplica' },
  { id: 'ENS-mp.info.1', framework_id: 'ENS', ref: 'mp.info.1', title: 'Datos personales', summary: 'Cumplir la normativa de protección de datos en el sistema.', domain_id: 'D2', applicability: 'Categoría: aplica' },
  { id: 'ENS-op.exp.10', framework_id: 'ENS', ref: 'op.exp.10', title: 'Protección de claves criptográficas', summary: 'Proteger las claves durante todo su ciclo de vida.', domain_id: 'D3', applicability: 'Categoría ALTA: + R1' },
  { id: 'ENS-mp.com.2', framework_id: 'ENS', ref: 'mp.com.2', title: 'Protección de la confidencialidad', summary: 'Cifrar las comunicaciones fuera del dominio de seguridad.', domain_id: 'D3', applicability: 'C → ALTO: + R1 + R2 + R3' },
  { id: 'ENS-mp.si.2', framework_id: 'ENS', ref: 'mp.si.2', title: 'Criptografía', summary: 'Cifrado de soportes de información, incluidas las copias.', domain_id: 'D3', applicability: 'CI → ALTO: + R1 + R2' },
  { id: 'ENS-mp.info.6', framework_id: 'ENS', ref: 'mp.info.6', title: 'Copias de seguridad', summary: 'Copias que permitan recuperar la información.', domain_id: 'D4', applicability: 'D → MEDIO: + R1' },
  { id: 'ENS-op.cont.1', framework_id: 'ENS', ref: 'op.cont.1', title: 'Análisis de impacto', summary: 'Requisitos de disponibilidad de cada servicio.', domain_id: 'D4', applicability: 'D → MEDIO: aplica' },
  { id: 'ENS-op.cont.2', framework_id: 'ENS', ref: 'op.cont.2', title: 'Plan de continuidad', summary: 'Plan de continuidad del servicio.', domain_id: 'D4', applicable: false, applicability: 'D → MEDIO: no aplica' },
  { id: 'ENS-op.exp.7', framework_id: 'ENS', ref: 'op.exp.7', title: 'Gestión de incidentes', summary: 'Proceso integral de gestión de incidentes.', domain_id: 'D5', applicability: 'Categoría ALTA: + R1 + R2 + R3' },
  { id: 'ENS-op.exp.8', framework_id: 'ENS', ref: 'op.exp.8', title: 'Registro de la actividad', summary: 'Registrar la actividad de los usuarios.', domain_id: 'D5', applicability: 'T → MEDIO: + R1 a R4' },
  { id: 'ENS-op.mon.1', framework_id: 'ENS', ref: 'op.mon.1', title: 'Detección de intrusión', summary: 'Herramientas de detección o prevención de intrusiones.', domain_id: 'D5', applicability: 'Categoría ALTA: + R1 + R2' },
  { id: 'ENS-op.ext.1', framework_id: 'ENS', ref: 'op.ext.1', title: 'Contratación y acuerdos de nivel de servicio', summary: 'Requisitos de seguridad y SLA con terceros.', domain_id: 'D6', applicability: 'Categoría ALTA: aplica' },
  { id: 'ENS-op.ext.3', framework_id: 'ENS', ref: 'op.ext.3', title: 'Protección de la cadena de suministro', summary: 'Analizar los riesgos de la cadena de suministro.', domain_id: 'D6', applicability: 'Solo en categoría ALTA' },
  { id: 'ENS-op.ext.4', framework_id: 'ENS', ref: 'op.ext.4', title: 'Interconexión de sistemas', summary: 'Autorizar y documentar las interconexiones.', domain_id: 'D6', applicability: 'Categoría ALTA: + R1' },
  { id: 'ENS-op.nub.1', framework_id: 'ENS', ref: 'op.nub.1', title: 'Protección de servicios en la nube', summary: 'Requisitos de seguridad para servicios cloud.', domain_id: 'D6', applicability: 'Categoría ALTA: + R1 + R2' },
  // RGPD
  { id: 'RGPD-28.3.b', framework_id: 'RGPD', ref: 'Art. 28.3.b', title: 'Confidencialidad del personal', summary: 'El personal autorizado se compromete a guardar confidencialidad.', domain_id: 'D1' },
  { id: 'RGPD-28.3.a', framework_id: 'RGPD', ref: 'Art. 28.3.a', title: 'Tratar solo por instrucciones', summary: 'Tratar los datos solo según instrucciones documentadas del responsable.', domain_id: 'D2' },
  { id: 'RGPD-28.3.g', framework_id: 'RGPD', ref: 'Art. 28.3.g', title: 'Supresión o devolución', summary: 'Borrar o devolver los datos al acabar el contrato.', domain_id: 'D2' },
  { id: 'RGPD-30.2', framework_id: 'RGPD', ref: 'Art. 30.2', title: 'Registro del encargado', summary: 'Registro de las categorías de tratamiento por cuenta del responsable.', domain_id: 'D2' },
  { id: 'RGPD-32.1.a', framework_id: 'RGPD', ref: 'Art. 32.1.a', title: 'Seudonimización y cifrado', summary: 'Seudonimización y cifrado según el riesgo.', domain_id: 'D3' },
  { id: 'RGPD-32.1.c', framework_id: 'RGPD', ref: 'Art. 32.1.c', title: 'Restauración', summary: 'Restaurar rápidamente la disponibilidad y el acceso a los datos.', domain_id: 'D4' },
  { id: 'RGPD-33.2', framework_id: 'RGPD', ref: 'Art. 33.2', title: 'Aviso del encargado', summary: 'Avisar al responsable de las brechas sin dilación indebida.', domain_id: 'D5' },
  { id: 'RGPD-28.2', framework_id: 'RGPD', ref: 'Art. 28.2 y 28.4', title: 'Subencargados', summary: 'Autorización previa por escrito y mismas obligaciones al subencargado.', domain_id: 'D6' },
];

type Ctrl = { id: string; name: string; domain_id: string; description: string; control_type: 'Preventivo' | 'Detectivo' | 'Correctivo'; owner_name: string; status: 'Implantado' | 'Parcial' | 'No implantado'; verified: boolean; level_framework: string; gap_note?: string; reqs: string[] };
export const controls: Ctrl[] = [
  { id: 'UCC-01', name: 'Política y gestión de derechos de acceso', domain_id: 'D1', control_type: 'Preventivo', owner_name: 'Lucía Benavente', status: 'Implantado', verified: false, level_framework: 'ENS', description: 'Mínimo privilegio y necesidad de conocer, altas y bajas por personal autorizado, revisión semestral.', reqs: ['ISO-A.5.15', 'ISO-A.5.18', 'ENS-op.acc.4'] },
  { id: 'UCC-02', name: 'Gestión de accesos privilegiados', domain_id: 'D1', control_type: 'Preventivo', owner_name: 'Lucía Benavente', status: 'Parcial', verified: false, level_framework: 'ISO = ENS', gap_note: 'Hay cuentas de administración compartidas en la nube', description: 'Cuentas de administración nominales, sin cuentas compartidas, autorización expresa y registro de uso.', reqs: ['ISO-A.8.2', 'ENS-op.acc.4'] },
  { id: 'UCC-03', name: 'Segregación de funciones', domain_id: 'D1', control_type: 'Preventivo', owner_name: 'Javier Ortuño', status: 'Parcial', verified: false, level_framework: 'ENS', gap_note: 'Los desarrolladores pueden desplegar en producción', description: 'Separar desarrollo y producción, autorización y control, y la auditoría del resto de funciones.', reqs: ['ISO-A.5.3', 'ENS-op.acc.3'] },
  { id: 'UCC-04', name: 'Autenticación robusta de empleados', domain_id: 'D1', control_type: 'Preventivo', owner_name: 'Lucía Benavente', status: 'Implantado', verified: true, level_framework: 'ENS', description: 'MFA obligatorio para toda la plantilla, límite de intentos y doble factor en el acceso remoto.', reqs: ['ISO-A.8.5', 'ENS-op.acc.6'] },
  { id: 'UCC-05', name: 'Autenticación reforzada de usuarios externos', domain_id: 'D1', control_type: 'Preventivo', owner_name: 'Sergio Ledesma', status: 'Parcial', verified: false, level_framework: 'ENS', gap_note: 'El MFA de las familias es opcional (incumple op.acc.5)', description: 'Contraseña con código de un solo uso obligatoria para familias, registro de accesos y aviso del último acceso.', reqs: ['ISO-A.8.5', 'ENS-op.acc.5'] },
  { id: 'UCC-06', name: 'Compromiso de confidencialidad del personal', domain_id: 'D1', control_type: 'Preventivo', owner_name: 'Andrés Peñalver', status: 'Parcial', verified: false, level_framework: 'RGPD + ENS', gap_note: 'Los agentes de soporte externos no lo han firmado', description: 'Acuerdo de confidencialidad firmado por empleados y agentes externos, con deberes vigentes tras dejar el puesto.', reqs: ['ISO-A.6.6', 'ENS-mp.per.2', 'RGPD-28.3.b'] },
  { id: 'UCC-07', name: 'Cumplimiento de protección de datos', domain_id: 'D2', control_type: 'Preventivo', owner_name: 'Andrés Peñalver', status: 'Implantado', verified: false, level_framework: 'ISO = ENS', description: 'DPO, análisis de riesgos para los interesados y apoyo a la EIPD de la Conselleria.', reqs: ['ISO-A.5.34', 'ENS-mp.info.1'] },
  { id: 'UCC-08', name: 'Gestión del encargo de tratamiento', domain_id: 'D2', control_type: 'Preventivo', owner_name: 'Andrés Peñalver', status: 'Parcial', verified: false, level_framework: 'RGPD', gap_note: 'El registro del art. 30.2 está desactualizado', description: 'Contrato de encargo firmado, tratamiento solo según instrucciones y registro de actividades del encargado.', reqs: ['ISO-A.5.34', 'RGPD-28.3.a', 'RGPD-30.2'] },
  { id: 'UCC-09', name: 'Borrado y devolución de datos', domain_id: 'D2', control_type: 'Preventivo', owner_name: 'Lucía Benavente', status: 'No implantado', verified: false, level_framework: 'RGPD', gap_note: 'No existe procedimiento de fin de contrato', description: 'Procedimiento para borrar o devolver los datos, incluidas las copias, al acabar el contrato.', reqs: ['ISO-A.8.10', 'RGPD-28.3.g'] },
  { id: 'UCC-10', name: 'Gestión de claves criptográficas', domain_id: 'D3', control_type: 'Preventivo', owner_name: 'Lucía Benavente', status: 'Parcial', verified: false, level_framework: 'ENS', gap_note: 'Hay secretos en las variables del pipeline CI/CD', description: 'Gestor de secretos centralizado, ciclo de vida completo de las claves y algoritmos autorizados por el CCN.', reqs: ['ISO-A.8.24', 'ENS-op.exp.10'] },
  { id: 'UCC-11', name: 'Cifrado en tránsito', domain_id: 'D3', control_type: 'Preventivo', owner_name: 'Lucía Benavente', status: 'Parcial', verified: false, level_framework: 'ENS', gap_note: 'La VPN de administración no usa productos certificados', description: 'TLS en todas las conexiones y VPN cifrada con productos certificados para la administración remota.', reqs: ['ISO-A.8.24', 'ENS-mp.com.2', 'RGPD-32.1.a'] },
  { id: 'UCC-12', name: 'Cifrado en reposo y de copias', domain_id: 'D3', control_type: 'Preventivo', owner_name: 'Lucía Benavente', status: 'Parcial', verified: false, level_framework: 'ENS', gap_note: 'Las copias no se cifran con algoritmos del CCN', description: 'Cifrado de base de datos, documentos y copias con algoritmos autorizados; seudonimización en pruebas.', reqs: ['ISO-A.8.24', 'ENS-mp.si.2', 'RGPD-32.1.a'] },
  { id: 'UCC-13', name: 'Copias de seguridad y restauración', domain_id: 'D4', control_type: 'Correctivo', owner_name: 'Lucía Benavente', status: 'Implantado', verified: true, level_framework: 'ISO = ENS', description: 'Copias diarias con réplica en una segunda región y pruebas de restauración trimestrales (RPO 1 h).', reqs: ['ISO-A.8.13', 'ENS-mp.info.6', 'RGPD-32.1.c'] },
  { id: 'UCC-14', name: 'Continuidad TIC', domain_id: 'D4', control_type: 'Correctivo', owner_name: 'Lucía Benavente', status: 'Parcial', verified: false, level_framework: 'ISO', gap_note: 'Hay análisis de impacto pero no plan probado', description: 'Análisis de impacto, plan de continuidad y pruebas anuales priorizando las evaluaciones (RTO 4 h).', reqs: ['ISO-A.5.30', 'ENS-op.cont.1', 'ENS-op.cont.2'] },
  { id: 'UCC-15', name: 'Gestión de incidentes', domain_id: 'D5', control_type: 'Correctivo', owner_name: 'Javier Ortuño', status: 'Implantado', verified: false, level_framework: 'ENS', description: 'Procedimiento con roles, respuesta, notificación al CCN-CERT y lecciones aprendidas.', reqs: ['ISO-A.5.24', 'ISO-A.5.26', 'ENS-op.exp.7'] },
  { id: 'UCC-16', name: 'Aviso de brechas a la Conselleria', domain_id: 'D5', control_type: 'Correctivo', owner_name: 'Andrés Peñalver', status: 'Parcial', verified: false, level_framework: 'RGPD', gap_note: 'No hay procedimiento formal ni simulacros', description: 'Aviso a la Conselleria en 24 h con la información del art. 33.3 y apoyo a su notificación a la AEPD.', reqs: ['ISO-A.5.26', 'ENS-op.exp.7', 'RGPD-33.2'] },
  { id: 'UCC-17', name: 'Registro de actividad', domain_id: 'D5', control_type: 'Detectivo', owner_name: 'Lucía Benavente', status: 'Parcial', verified: false, level_framework: 'ENS', gap_note: 'No se registran las consultas a los informes de NEE', description: 'Registros de accesos y cambios, reloj sincronizado, retención definida, acceso restringido y revisión periódica.', reqs: ['ISO-A.8.15', 'ENS-op.exp.8'] },
  { id: 'UCC-18', name: 'Monitorización y detección', domain_id: 'D5', control_type: 'Detectivo', owner_name: 'Javier Ortuño', status: 'Parcial', verified: false, level_framework: 'ISO + ENS', gap_note: 'Hay detección pero sin procedimiento de respuesta', description: 'Detección de intrusiones basada en reglas, comportamiento anómalo y respuesta a alertas.', reqs: ['ISO-A.8.16', 'ENS-op.mon.1'] },
  { id: 'UCC-19', name: 'Seguridad en contratos con proveedores', domain_id: 'D6', control_type: 'Preventivo', owner_name: 'Elena Carrasco', status: 'Implantado', verified: false, level_framework: 'ISO = ENS', description: 'Cláusulas de seguridad y SLA con servicio mínimo, responsabilidades y penalizaciones.', reqs: ['ISO-A.5.19', 'ISO-A.5.20', 'ENS-op.ext.1'] },
  { id: 'UCC-20', name: 'Gestión de riesgos de la cadena de suministro', domain_id: 'D6', control_type: 'Preventivo', owner_name: 'Elena Carrasco', status: 'No implantado', verified: false, level_framework: 'ISO = ENS', gap_note: 'No se analiza el impacto de incidentes en proveedores', description: 'Impacto de incidentes en proveedores, estimación del riesgo y medidas de contención.', reqs: ['ISO-A.5.21', 'ENS-op.ext.3'] },
  { id: 'UCC-21', name: 'Servicios en la nube certificados', domain_id: 'D6', control_type: 'Preventivo', owner_name: 'Elena Carrasco', status: 'Implantado', verified: true, level_framework: 'ENS', description: 'Proveedor de nube certificado ENS ALTA y configuración según guías CCN-STIC para SaaS.', reqs: ['ISO-A.5.23', 'ENS-op.nub.1'] },
  { id: 'UCC-22', name: 'Interconexión con la Conselleria', domain_id: 'D6', control_type: 'Preventivo', owner_name: 'Lucía Benavente', status: 'Parcial', verified: false, level_framework: 'ENS (específico)', gap_note: 'Funciona pero no está documentada formalmente', description: 'Autorización y documentación formal de la API con la gestión académica y coordinación de seguridad.', reqs: ['ENS-op.ext.4'] },
  { id: 'UCC-23', name: 'Gestión de subencargados', domain_id: 'D6', control_type: 'Preventivo', owner_name: 'Andrés Peñalver', status: 'Parcial', verified: false, level_framework: 'RGPD', gap_note: 'El proveedor de SMS no tiene autorización por escrito', description: 'Autorización escrita de la Conselleria por subencargado y contratos con las mismas obligaciones.', reqs: ['ISO-A.5.19', 'ISO-A.5.20', 'RGPD-28.2'] },
];

type CW = { id: string; domain_id: string; req_a: string; req_b: string | null; grade: 'Total' | 'Parcial' | 'Inexistente'; stricter?: string; justification: string; ccn825?: string; control_id: string };
export const crosswalk: CW[] = [
  { id: 'CW-01', domain_id: 'D1', req_a: 'ISO-A.5.15', req_b: 'ENS-op.acc.4', grade: 'Parcial', stricter: 'ENS', justification: 'El ENS fija los principios (todo prohibido salvo autorización, mínimo privilegio, necesidad de conocer); ISO no los fija.', ccn825: 'Discrepancia: la 825 empareja A.5.15 con op.acc.2', control_id: 'UCC-01' },
  { id: 'CW-02', domain_id: 'D1', req_a: 'ISO-A.5.18', req_b: 'ENS-op.acc.4', grade: 'Total', justification: 'Ambos regulan conceder, revisar y retirar permisos.', ccn825: 'Coincide (Análogo)', control_id: 'UCC-01' },
  { id: 'CW-03', domain_id: 'D1', req_a: 'ISO-A.8.2', req_b: 'ENS-op.acc.4', grade: 'Total', justification: 'El mínimo privilegio del ENS cubre las cuentas de administración.', ccn825: 'Corregido según la 825 (Análogo)', control_id: 'UCC-02' },
  { id: 'CW-04', domain_id: 'D1', req_a: 'ISO-A.5.3', req_b: 'ENS-op.acc.3', grade: 'Parcial', stricter: 'ENS', justification: 'En nivel ALTO el ENS (R1) concreta qué funciones separar; ISO lo dice en general.', ccn825: 'Discrepancia: la 825 evalúa en MEDIA', control_id: 'UCC-03' },
  { id: 'CW-05', domain_id: 'D1', req_a: 'ISO-A.8.5', req_b: 'ENS-op.acc.6', grade: 'Parcial', stricter: 'ENS', justification: 'El ENS exige factores concretos, límite de intentos y refuerzos R5 a R9; ISO no fija mecanismo.', ccn825: 'Discrepancia: la 825 evalúa en MEDIA', control_id: 'UCC-04' },
  { id: 'CW-06', domain_id: 'D1', req_a: 'ISO-A.8.5', req_b: 'ENS-op.acc.5', grade: 'Parcial', stricter: 'ENS', justification: 'El ENS exige código de un solo uso o certificado a los externos. El MFA opcional cumple ISO pero no el ENS.', ccn825: 'Coincide (Parcialmente análogo)', control_id: 'UCC-05' },
  { id: 'CW-07', domain_id: 'D1', req_a: 'RGPD-28.3.b', req_b: 'ISO-A.6.6', grade: 'Total', justification: 'Ambos exigen un compromiso de confidencialidad del personal.', control_id: 'UCC-06' },
  { id: 'CW-08', domain_id: 'D1', req_a: 'RGPD-28.3.b', req_b: 'ENS-mp.per.2', grade: 'Parcial', stricter: 'Complementarios', justification: 'El ENS informa de los deberes; el RGPD exige un compromiso expreso (y el art. 5 LOPDGDD).', control_id: 'UCC-06' },
  { id: 'CW-09', domain_id: 'D2', req_a: 'ISO-A.5.34', req_b: 'ENS-mp.info.1', grade: 'Total', justification: 'Ambos obligan a cumplir la normativa de protección de datos.', ccn825: 'Coincide (Análogo)', control_id: 'UCC-07' },
  { id: 'CW-10', domain_id: 'D2', req_a: 'RGPD-28.3.a', req_b: 'ISO-A.5.34', grade: 'Parcial', stricter: 'RGPD', justification: 'El RGPD obliga a tratar solo según las instrucciones de la Conselleria.', control_id: 'UCC-08' },
  { id: 'CW-11', domain_id: 'D2', req_a: 'RGPD-30.2', req_b: null, grade: 'Inexistente', justification: 'Ni ISO ni el ENS exigen el registro de actividades del encargado.', control_id: 'UCC-08' },
  { id: 'CW-12', domain_id: 'D2', req_a: 'RGPD-28.3.g', req_b: 'ISO-A.8.10', grade: 'Parcial', stricter: 'RGPD', justification: 'El RGPD añade borrar o devolver al acabar el contrato, incluidas las copias.', control_id: 'UCC-09' },
  { id: 'CW-13', domain_id: 'D3', req_a: 'ISO-A.8.24', req_b: 'ENS-op.exp.10', grade: 'Parcial', stricter: 'ENS', justification: 'El ENS detalla el ciclo de vida de las claves y exige algoritmos del CCN.', ccn825: 'Coincide (Parcialmente análogo)', control_id: 'UCC-10' },
  { id: 'CW-14', domain_id: 'D3', req_a: 'ISO-A.8.24', req_b: 'ENS-mp.com.2', grade: 'Parcial', stricter: 'ENS', justification: 'El ENS obliga a cifrar las comunicaciones con productos certificados.', ccn825: 'Coincide en grado; la 825 usa A.8.20/A.8.21', control_id: 'UCC-11' },
  { id: 'CW-15', domain_id: 'D3', req_a: 'ISO-A.8.24', req_b: 'ENS-mp.si.2', grade: 'Parcial', stricter: 'ENS', justification: 'El ENS obliga a cifrar soportes y copias con algoritmos del CCN.', ccn825: 'Coincide (Parcialmente análogo)', control_id: 'UCC-12' },
  { id: 'CW-16', domain_id: 'D3', req_a: 'RGPD-32.1.a', req_b: 'ISO-A.8.24', grade: 'Parcial', stricter: 'Complementarios', justification: 'El RGPD añade la seudonimización; ISO aporta la gestión de la criptografía.', control_id: 'UCC-12' },
  { id: 'CW-17', domain_id: 'D3', req_a: 'RGPD-32.1.a', req_b: 'ENS-mp.com.2', grade: 'Parcial', stricter: 'ENS', justification: 'Lo que en el RGPD depende del riesgo, en el ENS es obligatorio (también mp.si.2).', control_id: 'UCC-11' },
  { id: 'CW-18', domain_id: 'D4', req_a: 'ISO-A.8.13', req_b: 'ENS-mp.info.6', grade: 'Total', justification: 'Ambos exigen copias y pruebas de recuperación.', ccn825: 'Coincide (Análogo)', control_id: 'UCC-13' },
  { id: 'CW-19', domain_id: 'D4', req_a: 'RGPD-32.1.c', req_b: 'ISO-A.8.13', grade: 'Parcial', stricter: 'Complementarios', justification: 'El RGPD pide el resultado (restaurar rápido); ISO y el ENS, el medio.', control_id: 'UCC-13' },
  { id: 'CW-20', domain_id: 'D4', req_a: 'ISO-A.5.30', req_b: 'ENS-op.cont.1', grade: 'Parcial', stricter: 'ISO', justification: 'Con disponibilidad MEDIO el ENS solo exige el análisis de impacto; ISO pide plan y pruebas.', ccn825: 'Discrepancia de enfoque; la 825 recomienda continuidad a nivel ALTA', control_id: 'UCC-14' },
  { id: 'CW-21', domain_id: 'D5', req_a: 'ISO-A.5.24', req_b: 'ENS-op.exp.7', grade: 'Parcial', stricter: 'ENS', justification: 'El ENS añade notificación al CCN-CERT, medidas urgentes y reconfiguración dinámica (también A.5.26).', ccn825: 'Mismos controles; veredicto no localizado', control_id: 'UCC-15' },
  { id: 'CW-22', domain_id: 'D5', req_a: 'RGPD-33.2', req_b: 'ENS-op.exp.7', grade: 'Parcial', stricter: 'RGPD', justification: 'El RGPD obliga a avisar a la Conselleria sin dilación de toda brecha de datos.', control_id: 'UCC-16' },
  { id: 'CW-23', domain_id: 'D5', req_a: 'RGPD-33.2', req_b: 'ISO-A.5.26', grade: 'Parcial', stricter: 'RGPD', justification: 'ISO no fija ni destinatario ni plazo de aviso.', control_id: 'UCC-16' },
  { id: 'CW-24', domain_id: 'D5', req_a: 'ISO-A.8.15', req_b: 'ENS-op.exp.8', grade: 'Parcial', stricter: 'ENS', justification: 'El ENS concreta revisión, reloj, retención y acceso a los registros.', ccn825: 'Coincide (Parcialmente análogo)', control_id: 'UCC-17' },
  { id: 'CW-25', domain_id: 'D5', req_a: 'ISO-A.8.16', req_b: 'ENS-op.mon.1', grade: 'Parcial', stricter: 'Complementarios', justification: 'ISO tiene más alcance; el ENS concreta herramientas y respuesta a alertas.', ccn825: 'Coincide (Parcialmente análogo)', control_id: 'UCC-18' },
  { id: 'CW-26', domain_id: 'D6', req_a: 'ISO-A.5.20', req_b: 'ENS-op.ext.1', grade: 'Total', justification: 'Pactar requisitos con el proveedor (A.5.19 y A.5.20) incluye el SLA del ENS.', ccn825: 'Corregido según la 825 (Análogo)', control_id: 'UCC-19' },
  { id: 'CW-27', domain_id: 'D6', req_a: 'ISO-A.5.21', req_b: 'ENS-op.ext.3', grade: 'Total', justification: 'Ambos gestionan los riesgos de la cadena de suministro TIC.', ccn825: 'Corregido según la 825 (Análogo)', control_id: 'UCC-20' },
  { id: 'CW-28', domain_id: 'D6', req_a: 'ISO-A.5.23', req_b: 'ENS-op.nub.1', grade: 'Parcial', stricter: 'ENS', justification: 'El ENS exige nube certificada y que Aulanexa cumpla las guías para SaaS.', ccn825: 'Coincide (Parcialmente análogo)', control_id: 'UCC-21' },
  { id: 'CW-29', domain_id: 'D6', req_a: 'ENS-op.ext.4', req_b: null, grade: 'Inexistente', justification: 'ISO no exige autorizar y documentar cada interconexión.', ccn825: 'Coincide (Nula)', control_id: 'UCC-22' },
  { id: 'CW-30', domain_id: 'D6', req_a: 'RGPD-28.2', req_b: 'ISO-A.5.19', grade: 'Parcial', stricter: 'RGPD', justification: 'El RGPD exige autorización escrita de la Conselleria para cada subencargado.', control_id: 'UCC-23' },
];

export const processes = [
  { id: 'P1', name: 'Docencia virtual', description: 'Tareas, entregas y materiales del aula virtual', owner_name: 'Sergio Ledesma', criticality: 'Media', rto_hours: 8 },
  { id: 'P2', name: 'Evaluación y calificaciones', description: 'Notas, asistencia y cierre de actas', owner_name: 'Sergio Ledesma', criticality: 'Alta', rto_hours: 4 },
  { id: 'P3', name: 'Comunicación con familias', description: 'Avisos, mensajes y autorizaciones', owner_name: 'Sergio Ledesma', criticality: 'Media', rto_hours: 8 },
  { id: 'P4', name: 'Soporte a usuarios', description: 'Atención de incidencias con soporte subcontratado', owner_name: 'Lucía Benavente', criticality: 'Media', rto_hours: 24 },
  { id: 'P5', name: 'Desarrollo y despliegue', description: 'Evolución de la plataforma y CI/CD', owner_name: 'Sergio Ledesma', criticality: 'Media', rto_hours: 24 },
  { id: 'P6', name: 'Operación e integración', description: 'Infraestructura en la nube e integración con la Conselleria', owner_name: 'Lucía Benavente', criticality: 'Alta', rto_hours: 4 },
];

export const assetTypes = [
  { code: '[info]', name: 'Información esencial' },
  { code: '[service]', name: 'Servicio esencial' },
  { code: '[D]', name: 'Datos / soportes de información' },
  { code: '[K]', name: 'Claves criptográficas' },
  { code: '[S]', name: 'Servicios de soporte' },
  { code: '[SW]', name: 'Aplicaciones (software)' },
  { code: '[HW]', name: 'Equipamiento informático' },
  { code: '[arch]', name: 'Arquitectura: interconexiones y terceros' },
  { code: '[P]', name: 'Personal' },
];

type Asset = { id: string; asset_type: string; magerit_code: string; name: string; processes: string[]; supports?: string; owner_name: string; essential: boolean; sensitive: boolean; v: [number | null, number | null, number, number, number] };
const A = (id: string, asset_type: string, magerit_code: string, name: string, processes: string[], owner_name: string, v: Asset['v'], essential = false, sensitive = false, supports?: string): Asset =>
  ({ id, asset_type, magerit_code, name, processes, owner_name, v, essential, sensitive, supports });

const rawAssets: Asset[] = [
  A('INF-01', '[info]', '[info][per][A]', 'Informes de NEE y datos de salud', ['P1', 'P2'], 'Andrés Peñalver', [5, 4, 2, 3, 4], true, true),
  A('INF-02', '[info]', '[info][per][M]', 'Calificaciones, asistencia y actas', ['P2'], 'Sergio Ledesma', [3, 4, 3, 4, 4], true),
  A('INF-03', '[info]', '[info][per][M]', 'Datos identificativos y de contacto', ['P1', 'P2', 'P3', 'P4'], 'Andrés Peñalver', [3, 3, 2, 3, 3], true),
  A('INF-04', '[info]', '[info][per][M]', 'Mensajes y autorizaciones familia-centro', ['P3'], 'Sergio Ledesma', [3, 3, 2, 3, 3], true),
  A('INF-05', '[info]', '[info][per][B]', 'Contenidos y entregas del aula virtual', ['P1'], 'Sergio Ledesma', [2, 3, 3, 2, 2], true),
  A('SRV-01', '[service]', '[service]', 'Servicio de aula virtual', ['P1'], 'Sergio Ledesma', [null, null, 3, 3, 2], true),
  A('SRV-02', '[service]', '[service]', 'Servicio de cuaderno y calificaciones', ['P2'], 'Sergio Ledesma', [null, null, 4, 4, 3], true),
  A('SRV-03', '[service]', '[service]', 'Servicio de comunicación con familias', ['P3'], 'Sergio Ledesma', [null, null, 3, 3, 2], true),
  A('SW-01', '[SW]', '[SW][prp]', 'Aplicación web (Learn, Notas, Familias)', ['P1', 'P2', 'P3'], 'Sergio Ledesma', [5, 4, 4, 4, 4], false, true, 'Todos los esenciales'),
  A('SW-02', '[SW]', '[SW][prp]', 'App móvil Familias', ['P3'], 'Sergio Ledesma', [3, 3, 3, 3, 3], false, false, 'INF-03, INF-04, SRV-03'),
  A('SW-03', '[SW]', '[SW][prp]', 'Consola de soporte', ['P4'], 'Lucía Benavente', [3, 4, 3, 4, 4], false, false, 'INF-02, INF-03'),
  A('D-01', '[D]', '[D][files]', 'Base de datos de producción (PostgreSQL)', ['P1', 'P2', 'P3'], 'Lucía Benavente', [3, 4, 3, 4, 4], false, false, 'INF-02 a INF-05'),
  A('D-02', '[D]', '[D][files]', 'Almacenamiento de documentos (informes NEE)', ['P1', 'P2'], 'Lucía Benavente', [5, 4, 3, 3, 4], false, true, 'INF-01, INF-05'),
  A('D-03', '[D]', '[D][backup]', 'Copias de seguridad (segunda región UE)', ['P6'], 'Lucía Benavente', [5, 4, 3, 4, 4], false, true, 'INF-01 a INF-05'),
  A('D-04', '[D]', '[D][source]', 'Código fuente y pipeline CI/CD', ['P5'], 'Sergio Ledesma', [5, 4, 4, 4, 4], false, false, 'SW-01 a SW-03'),
  A('K-01', '[K]', '[K]', 'Claves de cifrado, secretos y certificados', ['P6'], 'Lucía Benavente', [5, 4, 4, 4, 4], false, true, 'Todos'),
  A('S-01', '[S]', '[S][idm]', 'SSO federado con la identidad de la Conselleria', ['P1', 'P2', 'P6'], 'Lucía Benavente', [5, 4, 4, 4, 4], false, false, 'Todos'),
  A('HW-01', '[HW]', '[HW][vhost]', 'Infraestructura virtual en la nube', ['P6'], 'Lucía Benavente', [5, 4, 4, 4, 4], false, false, 'Todos'),
  A('HW-02', '[HW]', '[HW][mobile]', 'Portátiles de empleados', ['P5', 'P6'], 'Lucía Benavente', [5, 4, 4, 4, 4], false, false, 'SW-01, D-01'),
  A('ARCH-01', '[arch]', '[arch][ip]', 'API con la gestión académica de la Conselleria', ['P6'], 'Lucía Benavente', [3, 4, 3, 4, 4], false, false, 'INF-02, INF-03'),
  A('ARCH-02', '[arch]', '[arch][ext]', 'Proveedor de nube (subencargado)', ['P6'], 'Elena Carrasco', [5, 4, 4, 4, 4], false, false, 'HW-01, D-01 a D-03'),
  A('ARCH-03', '[arch]', '[arch][ext]', 'Proveedor de SMS y push (subencargado)', ['P3'], 'Elena Carrasco', [3, 3, 3, 3, 3], false, false, 'SRV-03'),
  A('ARCH-04', '[arch]', '[arch][ext]', 'Empresa de soporte (subencargado)', ['P4'], 'Elena Carrasco', [3, 4, 3, 4, 4], false, false, 'P-03, SW-03'),
  A('P-01', '[P]', '[P][adm]', 'Administradores de sistemas', ['P6'], 'Lucía Benavente', [5, 4, 4, 4, 4], false, false, 'Todos'),
  A('P-02', '[P]', '[P][des]', 'Desarrolladores', ['P5'], 'Sergio Ledesma', [5, 4, 4, 4, 4], false, false, 'SW-01 a SW-03, D-04'),
  A('P-03', '[P]', '[P][sub]', 'Agentes de soporte externos', ['P4'], 'Lucía Benavente', [3, 4, 3, 4, 4], false, false, 'SW-03'),
];
export const assets = rawAssets.map(a => ({
  id: a.id, asset_type: a.asset_type, magerit_code: a.magerit_code, name: a.name, description: null as string | null,
  processes: a.processes, supports: a.supports ?? null, owner_name: a.owner_name, essential: a.essential, sensitive: a.sensitive,
  val_c: a.v[0], val_i: a.v[1], val_d: a.v[2], val_a: a.v[3], val_t: a.v[4],
}));

export const threats = [
  { code: '[I.5]', name: 'Avería de origen físico o lógico', origin: 'Industrial' },
  { code: '[I.8]', name: 'Fallo de servicios de comunicaciones', origin: 'Industrial' },
  { code: '[E.2]', name: 'Errores del administrador', origin: 'Error' },
  { code: '[E.7]', name: 'Deficiencias en la organización', origin: 'Error' },
  { code: '[E.19]', name: 'Fugas de información', origin: 'Error' },
  { code: '[E.20]', name: 'Vulnerabilidades de los programas (software)', origin: 'Error' },
  { code: '[A.5]', name: 'Suplantación de la identidad del usuario', origin: 'Ataque' },
  { code: '[A.6]', name: 'Abuso de privilegios de acceso', origin: 'Ataque' },
  { code: '[A.8]', name: 'Difusión de software dañino', origin: 'Ataque' },
  { code: '[A.11]', name: 'Acceso no autorizado', origin: 'Ataque' },
  { code: '[A.14]', name: 'Interceptación de información (escucha)', origin: 'Ataque' },
  { code: '[A.15]', name: 'Modificación deliberada de la información', origin: 'Ataque' },
  { code: '[A.19]', name: 'Revelación de información', origin: 'Ataque' },
  { code: '[A.24]', name: 'Denegación de servicio', origin: 'Ataque' },
  { code: '[A.25]', name: 'Robo', origin: 'Ataque' },
  { code: '[A.29]', name: 'Extorsión', origin: 'Ataque' },
  { code: '[A.30]', name: 'Ingeniería social (picaresca)', origin: 'Ataque' },
];

// ---------------------------------------------------------------------
// Riesgos de ejemplo. Los responsables se indican con la clave del usuario.
// ---------------------------------------------------------------------
export type Eff = 'Alta' | 'Media' | 'Baja' | 'Nula';
export interface SeedTreatment { control_id: string; action: string; owner: string; deadline: string; status: 'Planificado' | 'En curso' | 'Pendiente de validación' | 'Completado'; evidence?: string; validation?: 'Pendiente' | 'Validado' | 'Rechazado'; validated_by?: string; validated_at?: string; validation_note?: string }
export interface SeedRisk {
  risk_id: string; asset_id: string; threat_code: string; name: string; vulnerability: string; description: string; owner: string;
  identified_at: string; p: number; i: number; temporal?: boolean; just: string; sensitive?: boolean; gap?: boolean;
  strategy: 'Mitigar' | 'Evitar' | 'Transferir/Compartir' | 'Aceptar'; controls: [string, Eff, string?][]; treatments: SeedTreatment[];
  accepted?: { by: string; at: string; until: string; note: string }; last_review?: string;
  history: [string, number][]; // [fecha, residual] evolución sintética
}

export const risks: SeedRisk[] = [
  {
    risk_id: 'R-01', asset_id: 'INF-01', threat_code: '[A.6]', owner: 'penalver', identified_at: '2026-09-15',
    name: 'Acceso indebido del soporte externo a informes de NEE',
    vulnerability: 'La consola de soporte muestra los informes de NEE; los agentes externos no han firmado confidencialidad y las consultas no se registran.',
    description: 'Un agente de la empresa de soporte consulta o copia informes psicopedagógicos sin necesidad para resolver una incidencia. Consecuencia: exposición de datos de salud de menores, sanción RGPD y pérdida de confianza de la Conselleria.',
    p: 3, i: 5, just: '25 personas ajenas con acceso diario; basta con abrir la ficha. C de INF-01 = 5.', sensitive: true, strategy: 'Mitigar',
    controls: [['UCC-01', 'Media', 'Política implantada pero sin verificar'], ['UCC-06', 'Baja', 'Los agentes externos no lo han firmado'], ['UCC-17', 'Baja', 'No registra consultas a NEE']],
    treatments: [
      { control_id: 'UCC-01', action: 'Ocultar los informes de NEE en la consola de soporte', owner: 'benavente', deadline: '2026-12-20', status: 'Pendiente de validación', evidence: 'Captura del perfil «Soporte N1» sin acceso al módulo de orientación y prueba con usuario de soporte (28/11/2026).' },
      { control_id: 'UCC-06', action: 'Firma del acuerdo de confidencialidad por los 25 agentes', owner: 'carrasco', deadline: '2026-12-15', status: 'En curso' },
      { control_id: 'UCC-17', action: 'Registrar y alertar de toda consulta a informes de NEE', owner: 'benavente', deadline: '2027-01-15', status: 'Planificado' },
    ],
    history: [['2026-09-15', 15], ['2026-10-01', 10]],
  },
  {
    risk_id: 'R-02', asset_id: 'SW-02', threat_code: '[A.5]', owner: 'ledesma', identified_at: '2026-09-15',
    name: 'Toma de cuentas de familias por MFA opcional',
    vulnerability: 'El segundo factor de las familias es opcional (incumple ENS op.acc.5 en nivel ALTO).',
    description: 'Un atacante reutiliza contraseñas filtradas para entrar en cuentas de familias y leer mensajes y datos de menores.',
    p: 4, i: 3, just: 'Reutilización de contraseñas muy frecuente; 250.000 cuentas. A/C de la app = 3.', gap: true, strategy: 'Mitigar',
    controls: [['UCC-05', 'Baja', 'MFA opcional'], ['UCC-17', 'Baja', 'Registro parcial']],
    treatments: [{ control_id: 'UCC-05', action: 'MFA obligatorio con código de un solo uso para familias', owner: 'ledesma', deadline: '2027-01-31', status: 'En curso' }],
    history: [['2026-09-15', 12]],
  },
  {
    risk_id: 'R-03', asset_id: 'D-01', threat_code: '[A.8]', owner: 'benavente', identified_at: '2026-09-20',
    name: 'Ransomware sobre la base de datos de calificaciones',
    vulnerability: 'Cuentas de administración compartidas y detección sin procedimiento de respuesta.',
    description: 'Un ransomware cifra la base de datos de producción en periodo de evaluaciones e impide cerrar actas.',
    p: 2, i: 4, temporal: true, just: 'Ataque sofisticado (baja). I de D-01 = 4 y +1 por evaluaciones.', strategy: 'Mitigar',
    controls: [['UCC-13', 'Alta', 'Restauración probada cada trimestre'], ['UCC-18', 'Baja', 'Sin respuesta a alertas'], ['UCC-02', 'Baja', 'Cuentas compartidas']],
    treatments: [{ control_id: 'UCC-02', action: 'Eliminar las cuentas de administración compartidas', owner: 'benavente', deadline: '2027-01-15', status: 'Planificado' }],
    history: [['2026-09-20', 6]],
  },
  {
    risk_id: 'R-04', asset_id: 'INF-02', threat_code: '[A.15]', owner: 'ledesma', identified_at: '2026-09-20',
    name: 'Alteración de calificaciones por abuso de privilegios',
    vulnerability: 'Cuentas de administración compartidas y desarrolladores con acceso a producción.',
    description: 'Un usuario con privilegios modifica notas sin trazabilidad suficiente para identificarle.',
    p: 3, i: 4, just: 'Varios perfiles técnicos con acceso; I de INF-02 = 4.', strategy: 'Mitigar',
    controls: [['UCC-01', 'Media', 'Política implantada sin verificar'], ['UCC-17', 'Baja', 'Registro parcial']],
    treatments: [
      { control_id: 'UCC-02', action: 'Cuentas de administración nominales y sin compartir', owner: 'benavente', deadline: '2026-11-20', status: 'En curso' },
      { control_id: 'UCC-03', action: 'Separar despliegue en producción de desarrollo', owner: 'ledesma', deadline: '2027-01-31', status: 'Planificado' },
    ],
    history: [['2026-09-20', 8]],
  },
  {
    risk_id: 'R-05', asset_id: 'SRV-02', threat_code: '[I.5]', owner: 'benavente', identified_at: '2026-09-25',
    name: 'Caída prolongada del cuaderno en periodo de evaluaciones',
    vulnerability: 'Existe análisis de impacto pero no un plan de continuidad probado.',
    description: 'Una avería deja el servicio de calificaciones más de 4 h en junio; se incumple el RTO y se retrasan las actas.',
    p: 3, i: 4, temporal: true, just: 'Fallo anual probable. D de SRV-02 = 4 y +1 por evaluaciones.', strategy: 'Mitigar',
    controls: [['UCC-13', 'Media', 'Recupera los datos pero no el servicio en 4 h'], ['UCC-21', 'Media', 'Nube certificada']],
    treatments: [{ control_id: 'UCC-14', action: 'Plan de continuidad con prueba antes de las evaluaciones de junio', owner: 'benavente', deadline: '2027-03-01', status: 'Planificado' }],
    history: [['2026-09-25', 8]],
  },
  {
    risk_id: 'R-06', asset_id: 'K-01', threat_code: '[A.11]', owner: 'ledesma', identified_at: '2026-10-02',
    name: 'Robo de secretos desde el pipeline CI/CD',
    vulnerability: 'Hay secretos en variables del pipeline sin gestor centralizado.',
    description: 'Un atacante obtiene claves de producción desde el repositorio o el pipeline y accede a datos de menores.',
    p: 3, i: 5, just: 'Ataques a CI/CD frecuentes en SaaS. C de K-01 = 5.', sensitive: true, strategy: 'Mitigar',
    controls: [['UCC-10', 'Baja', 'Gestión parcial'], ['UCC-04', 'Alta', 'MFA de empleados verificado'], ['UCC-18', 'Baja', 'Sin respuesta']],
    treatments: [
      { control_id: 'UCC-10', action: 'Migrar los secretos a un gestor centralizado con rotación', owner: 'benavente', deadline: '2026-12-31', status: 'En curso' },
      { control_id: 'UCC-17', action: 'Alertas por uso anómalo de secretos y claves', owner: 'benavente', deadline: '2027-01-31', status: 'Planificado' },
    ],
    history: [['2026-10-02', 10]],
  },
  {
    risk_id: 'R-07', asset_id: 'INF-03', threat_code: '[E.7]', owner: 'penalver', identified_at: '2026-10-05',
    name: 'Brecha comunicada tarde a la Conselleria',
    vulnerability: 'No hay procedimiento formal de aviso en 24 h ni simulacros.',
    description: 'Ante una brecha de datos personales no se avisa a tiempo a la Conselleria, que incumple sus 72 h ante la AEPD.',
    p: 3, i: 3, just: 'Sin procedimiento, el retraso es probable. C de INF-03 = 3.', gap: true, strategy: 'Mitigar',
    controls: [['UCC-15', 'Media', 'Procedimiento general de incidentes'], ['UCC-16', 'Baja', 'Sin procedimiento formal']],
    treatments: [{ control_id: 'UCC-16', action: 'Procedimiento de aviso en 24 h y simulacro con la Conselleria', owner: 'penalver', deadline: '2026-12-10', status: 'Pendiente de validación', evidence: 'Procedimiento PR-16 v1.0 aprobado y acta del simulacro del 25/11/2026.' }],
    history: [['2026-10-05', 6]],
  },
  {
    risk_id: 'R-08', asset_id: 'ARCH-03', threat_code: '[A.19]', owner: 'carrasco', identified_at: '2026-10-08',
    name: 'Transferencia internacional por el proveedor de SMS',
    vulnerability: 'El proveedor de SMS no tiene autorización escrita de la Conselleria.',
    description: 'El proveedor de notificaciones trata teléfonos de familias fuera de la UE sin autorización.',
    p: 2, i: 3, just: 'Subencargado con servidores fuera de la UE. C de ARCH-03 = 3.', gap: true, strategy: 'Mitigar',
    controls: [['UCC-19', 'Media', 'Contrato con cláusulas de seguridad']],
    treatments: [{ control_id: 'UCC-23', action: 'Obtener la autorización escrita y adenda con cláusulas tipo', owner: 'carrasco', deadline: '2026-11-15', status: 'En curso' }],
    history: [['2026-10-08', 3]],
  },
  {
    risk_id: 'R-09', asset_id: 'ARCH-01', threat_code: '[A.11]', owner: 'benavente', identified_at: '2026-10-10',
    name: 'Exposición de datos por la API con la Conselleria',
    vulnerability: 'La interconexión funciona pero no está autorizada ni documentada formalmente.',
    description: 'Un fallo de configuración en la API permite leer o alterar matrículas y notas sincronizadas.',
    p: 2, i: 4, just: 'API autenticada, pero sin revisión conjunta. I de ARCH-01 = 4.', gap: true, strategy: 'Mitigar',
    controls: [['UCC-01', 'Media', 'Accesos por rol'], ['UCC-11', 'Baja', 'TLS sin productos certificados']],
    treatments: [{ control_id: 'UCC-22', action: 'Documentar y autorizar la interconexión con la Conselleria', owner: 'benavente', deadline: '2027-01-20', status: 'Planificado' }],
    history: [['2026-10-10', 4]],
  },
  {
    risk_id: 'R-10', asset_id: 'INF-04', threat_code: '[A.30]', owner: 'ledesma', identified_at: '2026-10-12',
    name: 'Phishing a familias suplantando la plataforma',
    vulnerability: 'Sin MFA obligatorio, una contraseña robada basta para entrar.',
    description: 'Campañas de correo que imitan Aulanexa roban credenciales de familias y permiten leer mensajes del centro.',
    p: 5, i: 3, just: 'Campañas mensuales en el sector educativo. C de INF-04 = 3.', strategy: 'Mitigar',
    controls: [['UCC-05', 'Baja', 'MFA opcional'], ['UCC-18', 'Baja', 'Sin respuesta']],
    treatments: [{ control_id: 'UCC-05', action: 'MFA obligatorio y aviso del último acceso en la app', owner: 'ledesma', deadline: '2027-01-31', status: 'Planificado' }],
    history: [['2026-10-12', 15]],
  },
  {
    risk_id: 'R-11', asset_id: 'ARCH-03', threat_code: '[I.8]', owner: 'carrasco', identified_at: '2026-10-15',
    name: 'Caída del proveedor de SMS y push',
    vulnerability: 'Un único proveedor de notificaciones.',
    description: 'Las familias no reciben avisos durante horas; existen canales alternativos (correo del centro).',
    p: 3, i: 3, just: 'Incidencias anuales del proveedor. D de SRV-03 = 3.', strategy: 'Aceptar',
    controls: [['UCC-19', 'Media', 'SLA con penalizaciones']],
    treatments: [], accepted: { by: 'ortuno', at: '2026-10-20', until: '2027-05-31', note: 'Existen canales alternativos; coste de un segundo proveedor desproporcionado.' },
    history: [['2026-10-15', 6], ['2026-10-20', 6]],
  },
  {
    risk_id: 'R-12', asset_id: 'INF-03', threat_code: '[E.7]', owner: 'penalver', identified_at: '2026-10-20',
    name: 'Incumplimiento del RGPD al finalizar el contrato',
    vulnerability: 'Registro del art. 30.2 desactualizado y sin procedimiento de borrado.',
    description: 'Al terminar o renovar el contrato no se pueden borrar o devolver los datos y sus copias a tiempo.',
    p: 2, i: 3, just: 'Fin de contrato previsto en 2029. C de INF-03 = 3.', gap: true, strategy: 'Mitigar',
    controls: [['UCC-07', 'Media', 'Cumplimiento general']],
    treatments: [{ control_id: 'UCC-09', action: 'Procedimiento de borrado y devolución, incluidas las copias', owner: 'benavente', deadline: '2027-03-31', status: 'Planificado' }],
    history: [['2026-10-20', 3]],
  },
  {
    risk_id: 'R-13', asset_id: 'HW-02', threat_code: '[A.14]', owner: 'benavente', identified_at: '2026-10-25',
    name: 'Interceptación del acceso remoto de administración',
    vulnerability: 'La VPN de administración no usa productos certificados.',
    description: 'Un atacante intercepta la sesión de un administrador que teletrabaja y obtiene acceso a producción.',
    p: 2, i: 5, just: 'Requiere ataque dirigido. C heredada de HW-02 = 5.', sensitive: true, strategy: 'Mitigar',
    controls: [['UCC-04', 'Alta', 'MFA verificado'], ['UCC-11', 'Baja', 'VPN no certificada']],
    treatments: [
      { control_id: 'UCC-11', action: 'Sustituir la VPN por un producto del catálogo CPSTIC', owner: 'benavente', deadline: '2027-02-15', status: 'Planificado' },
      { control_id: 'UCC-18', action: 'Procedimiento de respuesta a alertas de accesos remotos', owner: 'ortuno', deadline: '2027-01-10', status: 'En curso' },
    ],
    history: [['2026-10-25', 5]],
  },
  {
    risk_id: 'R-14', asset_id: 'S-01', threat_code: '[A.5]', owner: 'benavente', identified_at: '2026-09-10',
    name: 'Robo de credenciales de empleados',
    vulnerability: 'Antes del tratamiento no había MFA para toda la plantilla.',
    description: 'Un empleado cae en un phishing y el atacante entra con su cuenta en la administración de la plataforma.',
    p: 4, i: 4, just: 'Phishing frecuente a empleados. A de S-01 = 4.', strategy: 'Mitigar',
    controls: [['UCC-04', 'Alta', 'Validado en octubre'], ['UCC-18', 'Baja', 'Sin respuesta']],
    treatments: [{ control_id: 'UCC-04', action: 'MFA obligatorio para toda la plantilla', owner: 'benavente', deadline: '2026-10-31', status: 'Completado', evidence: 'Informe del IdP: 120/120 cuentas con MFA (24/10/2026).', validation: 'Validado', validated_by: 'salvatierra', validated_at: '2026-10-28' }],
    last_review: '2026-10-28',
    history: [['2026-09-10', 16], ['2026-10-28', 8]],
  },
];
