# Mis notas ASIR

App web (PWA) para apuntar las tareas, los exámenes y las notas de 1º de ASIR. Funciona en el PC y en el iPhone, se puede instalar como app y calcula la nota media de cada asignatura.

## 📱 Tenerla en el móvil

### 👉 [Abrir la app: notas-asir-ags.netlify.app](https://notas-asir-ags.netlify.app)

Abre el enlace desde el móvil y añádela a la pantalla de inicio:

- **iPhone:** en Safari, botón **Compartir** → **Añadir a pantalla de inicio**.
- **Android:** en Chrome, menú **⋮** → **Añadir a pantalla de inicio** o **Instalar aplicación**.

Después ábrela desde el icono, entra con tu cuenta (o crea una) y activa los avisos en **Ajustes → Activar recordatorios**.

## Cómo está montada
- **Web:** Netlify (sitio `notas-asir-ags`). Para volver a publicarla, ejecuta `.\scripts\publicar.ps1` con `$env:NETLIFY_TOKEN` puesto.
- **Datos y login:** Supabase, proyecto `notas-asir` (`hdpqvqcvfyhbfwzkxvkm`). Cualquiera puede crearse una cuenta desde la pantalla de entrar (sin confirmar el correo). Cada uno solo ve sus propios datos (RLS). Para cerrar el registro: Supabase → Authentication → Sign In / Providers → desactivar "Allow new users to sign up".
- **Recordatorios:** la Edge Function `enviar-avisos`, que el cron lanza cada hora. Las claves VAPID están en los secretos de Supabase, y la privada también en `.vapid.json` (local, no se publica).

## 1. Probarla en local (sin nada más)

```powershell
npm install
npm run dev
```

Abre http://localhost:5173. Si no hay archivo `.env`, la app arranca en **modo local**: los datos se guardan solo en ese navegador.

## 2. Conectar Supabase (para sincronizar el móvil y el PC)

1. Crea una cuenta en https://supabase.com y un proyecto nuevo (región: Europe).
2. Ve a **SQL Editor → New query**, pega el contenido de `supabase/migrations/001_init.sql` y dale a **Run**. Haz lo mismo con `supabase/migrations/003_porcentaje.sql` y `004_examen_final.sql`.
3. En **Authentication → Sign In / Providers → Email** puedes quitar "Confirm email" para no tener que confirmar el correo.
4. En **Project Settings → API** copia la *Project URL* y la clave *anon public*.
5. Copia `.env.example` como `.env` y rellena `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`.
6. Reinicia `npm run dev`. Ahora te pide entrar: crea tu cuenta y las 6 asignaturas se crean solas.

> Los datos que metiste en modo local se pueden pasar a la nube con **Ajustes → Exportar JSON**, y después, ya con la sesión iniciada, **Importar JSON**.

## 3. Notificaciones (recordatorios)

1. Genera las claves VAPID:
   ```powershell
   npx web-push generate-vapid-keys
   ```
2. Pon la **pública** en `.env` como `VITE_VAPID_PUBLIC_KEY`.
3. Instala la CLI de Supabase y sube la función:
   ```powershell
   npx supabase login
   ```
   ```powershell
   npx supabase link --project-ref TU-PROYECTO
   ```
   ```powershell
   npx supabase secrets set VAPID_PUBLIC_KEY=... VAPID_PRIVATE_KEY=... VAPID_SUBJECT=mailto:tu@correo.com
   ```
   ```powershell
   npx supabase functions deploy enviar-avisos
   ```
4. En **Database → Extensions** activa `pg_cron` y `pg_net`. Después ejecuta `supabase/migrations/002_cron.sql` en el SQL Editor, cambiando primero la dirección del proyecto por la tuya.
5. En la app: **Ajustes → Activar recordatorios**.

La función revisa cada hora lo que tienes **pendiente** o **en progreso** y te avisa según lo que marcaste (1 semana, 3 días, 1 día, 2 horas o 1 hora antes).

## 4. Publicarla (para usarla en el iPhone)

- **Netlify**: arrastra la carpeta `dist` (sale de `npm run build`) a https://app.netlify.com/drop. También puedes conectar un repositorio de GitHub, con el comando `npm run build` y la carpeta `dist`.
- Las variables del `.env` hay que ponerlas también en Netlify: **Site settings → Environment variables**.

### Instalar en el iPhone
1. Abre la web en **Safari**.
2. Toca **Compartir → Añadir a pantalla de inicio**.
3. Abre la app desde el icono y ve a **Ajustes → Activar recordatorios**. En iPhone las notificaciones solo funcionan así, con iOS 16.4 o superior.

### Instalar en el PC
En Chrome o Edge, pulsa el icono de "Instalar" de la barra de direcciones.

## Cómo calcula la media
- Media de la asignatura = media de los exámenes × % exámenes + media de las tareas × % tareas. Los % se cambian en **Ajustes**.
- Cada tarea o examen puede llevar su **%** (cuánto vale en la nota final). Lo que se deja vacío se reparte a partes iguales lo que quede de su categoría.
- Si una parte todavía no tiene notas, se calcula solo con la otra y sale con **≈** (aproximada).
- Media general = media de las asignaturas que ya tienen alguna nota.
- **"Para aprobar necesitas un… en el examen final"** mira todas las tareas y los parciales. Lo que aún no tiene nota cuenta como la media que llevas, y como un 5 si no hay ninguna.

## Avisos
- El plan gratuito de Supabase pausa el proyecto si pasa 7 días sin usarse. Se reactiva desde su panel.
- Los recordatorios pueden llegar con hasta 1 hora de margen (el de "1 hora antes" puede llegar justo a la hora de entrega).
