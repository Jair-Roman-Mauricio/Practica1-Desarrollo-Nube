# Instagram Video Downloader

Aplicación web para descargar videos públicos de Instagram (posts y reels).  
Corre completamente dentro de un contenedor Docker — **no necesitas instalar Node.js, Python ni yt-dlp** en tu computadora.

---

## Lo único que necesitas instalar: Docker Desktop

### macOS

1. Ve a [https://www.docker.com/products/docker-desktop](https://www.docker.com/products/docker-desktop)
2. Haz clic en **"Download for Mac"**
   - Mac con chip **Apple Silicon (M1/M2/M3)** → descarga **Apple Silicon**
   - Mac con chip **Intel** → descarga **Intel Chip**
3. Abre el `.dmg` descargado y arrastra Docker a tu carpeta de Aplicaciones
4. Abre Docker Desktop desde Aplicaciones
5. Acepta los términos y espera a que el ícono de la ballena 🐳 en la barra superior quede **estático** (eso indica que Docker está listo)
6. Verifica en la Terminal:
   ```bash
   docker --version
   ```

---

### Windows

**Paso 1 — Habilitar WSL 2** (requerido por Docker en Windows)

Abre **PowerShell como Administrador** (`Win + X` → "Windows PowerShell (Administrador)") y ejecuta:
```powershell
wsl --install
```
Reinicia tu computadora cuando termine.

**Paso 2 — Instalar Docker Desktop**

1. Ve a [https://www.docker.com/products/docker-desktop](https://www.docker.com/products/docker-desktop)
2. Haz clic en **"Download for Windows"**
3. Ejecuta el instalador `.exe`
4. Asegúrate de que la opción **"Use WSL 2 instead of Hyper-V"** esté marcada
5. Completa la instalación y reinicia si te lo pide
6. Abre Docker Desktop, acepta los términos y espera a que el ícono de la ballena 🐳 en la barra de tareas quede **estático**
7. Verifica en PowerShell:
   ```powershell
   docker --version
   ```

---

## Ejecutar la aplicación

> Todos los comandos se ejecutan desde la carpeta raíz del proyecto.  
> **macOS:** usa la Terminal. **Windows:** usa PowerShell.

### Paso 1 — Clonar el repositorio

```bash
git clone https://github.com/Jair-Roman-Mauricio/practica1-desarrollo-nube.git
cd practica1-desarrollo-nube
```

> Si no tienes Git, descarga el proyecto como ZIP desde el repositorio, extráelo y abre una terminal en esa carpeta.

---

### Paso 2 — Elegir y construir una imagen

El proyecto incluye tres Dockerfiles. Todas producen la misma aplicación, la diferencia es el tamaño final de la imagen. Ejecuta **uno** de los siguientes comandos:

**Opción A — Multi-stage** ✅ Recomendado (~300 MB)
```bash
docker build -f Dockerfile.multistage -t insta-downloader:multistage .
```

**Opción B — Optimizado** (~400 MB)
```bash
docker build -f Dockerfile.optimizado -t insta-downloader:optimizado .
```

**Opción C — Básico** (~1.5 GB)
```bash
docker build -f Dockerfile -t insta-downloader:basic .
```

La **primera vez tarda varios minutos** porque descarga la imagen base e instala las dependencias. Las siguientes veces es mucho más rápido gracias al cache.

---

### Paso 3 — Correr el contenedor

Usa el comando correspondiente a la imagen que construiste:

**Multi-stage:**
```bash
docker run -p 3001:3001 insta-downloader:multistage
```

**Optimizado:**
```bash
docker run -p 3001:3001 insta-downloader:optimizado
```

**Básico:**
```bash
docker run -p 3001:3001 insta-downloader:basic
```

Cuando veas esto en la terminal, la app está lista:
```
Servidor corriendo en http://localhost:3001
```

---

### Paso 4 — Abrir la aplicación

Abre tu navegador y ve a:
```
http://localhost:3001
```

Para detener la aplicación presiona `Ctrl + C` en la terminal.

---

## Comparar el tamaño de las imágenes

Si construiste más de una imagen, puedes ver y comparar sus tamaños con:
```bash
docker images insta-downloader
```

---

## Usar la aplicación

1. Abre Instagram y encuentra el video que quieres descargar (debe ser de una cuenta **pública**)
2. Copia el enlace del post:
   - **Desde el navegador:** copia la URL de la barra de direcciones
   - **Desde la app móvil:** toca los tres puntos `···` del post → **Copiar enlace**
3. Pega el enlace en el campo de la aplicación
4. Haz clic en **"Buscar Video"**
5. Haz clic en **"Descargar MP4"**

**Tipos de enlace compatibles:**
```
https://www.instagram.com/p/XXXXXXX/
https://www.instagram.com/reel/XXXXXXX/
https://www.instagram.com/reels/XXXXXXX/
```

> ⚠️ Solo funciona con publicaciones y reels de cuentas **públicas**.

---

## Solución de problemas

**"Port is already allocated"**  
El puerto 3001 está ocupado. Detén el contenedor anterior y vuelve a correr:
```bash
docker stop $(docker ps -q)
docker run -p 3001:3001 insta-downloader
```

**"No se encontró el video" con un reel público**  
Instagram actualiza su plataforma con frecuencia. Reconstruye la imagen para obtener la versión más reciente de yt-dlp:
```bash
docker build --no-cache -f Dockerfile.multistage -t insta-downloader .
```

**Docker no inicia en Windows**  
Verifica que WSL 2 esté activo ejecutando en PowerShell como Administrador:
```powershell
wsl --status
```
Si no está activo, ejecuta `wsl --install` y reinicia.
