# Restaurante QR: instalación

## 1. Supabase
1. Crea un proyecto **nuevo**. En SQL Editor pega y ejecuta todo `supabase/schema.sql`.
2. Authentication > Sign In / Providers: **desactiva "Allow new users to sign up"**. Pon contraseña mínima de 12.
3. Authentication > Users > Add user: crea TU correo y contraseña (marca Auto Confirm). Copia su UID.
4. En SQL Editor hazte administrador (cambia el UID y tu nombre):
   `insert into public.perfiles(id,nombre,rol) values('PEGA-TU-UID','Tu nombre','admin');`

## 2. Datos que debes poner
- En `config.js`: URL del proyecto y clave **publicable** (`sb_publishable_…`).
- La clave **secreta** (`sb_secret_…`) va SOLO en Vercel. Nunca en GitHub ni en un chat.

## 3. GitHub
Crea un repositorio (mejor privado) y sube TODO el contenido de esta carpeta, incluida `api/`.

## 4. Vercel
1. Add New > Project > importa el repositorio. Framework: Other. Sin comando de build.
2. Settings > Environment Variables: `SUPABASE_URL` y `SUPABASE_SECRET_KEY`.
3. Deploy (si agregaste las variables después, haz Redeploy).

## 5. Primer uso
Entra con tu usuario > admin: nombre y logo, productos, usuarios, e imprime los QR **desde la liga de Vercel**.

## 6. Después
- Apaga GitHub Pages del repositorio anterior.
- Activa verificación en dos pasos en GitHub, Vercel, Supabase y tu correo.

## Riesgos que quedan
- Quien fotografíe un QR puede pedir desde fuera si la mesa está libre. El mesero puede cancelar el pedido y tú puedes "Cambiar QR".
- La verificación en dos pasos para meseros/admin dentro de la app no está incluida.
- No hay límite propio contra inundación de peticiones: se depende de Supabase y Vercel.
- Haz respaldos (el plan Pro de Supabase los incluye a diario).
