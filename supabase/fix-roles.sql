-- Corrige los roles de los usuarios de prueba (ejecutar en el SQL Editor de Supabase).
update public.profiles p set role = v.role::public.app_role
from (values
  ('admin@aulanexa.test', 'admin'),
  ('marta.ibarra@aulanexa.test', 'direccion'),
  ('javier.ortuno@aulanexa.test', 'gestor'),
  ('lucia.benavente@aulanexa.test', 'responsable'),
  ('sergio.ledesma@aulanexa.test', 'responsable'),
  ('elena.carrasco@aulanexa.test', 'responsable'),
  ('andres.penalver@aulanexa.test', 'validador'),
  ('nuria.salvatierra@aulanexa.test', 'validador')
) as v(email, role)
where p.email = v.email;

select email, role from public.profiles order by role, email;
