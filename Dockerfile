# ============================================================
# Dockerfile — Imagen básica (single-stage)
# Instala todo en un solo contenedor Node.js
# ============================================================

FROM node:20

# ---------- yt-dlp (requiere Python) ----------
RUN apt-get update && \
    apt-get install -y --no-install-recommends python3 python3-pip ffmpeg && \
    pip3 install --break-system-packages yt-dlp && \
    rm -rf /var/lib/apt/lists/*

WORKDIR /app

# ---------- Backend ----------
COPY backend/package*.json ./backend/
RUN npm install --prefix backend

# ---------- Frontend ----------
COPY frontend/package*.json ./frontend/
RUN npm install --prefix frontend

# ---------- Código fuente ----------
COPY backend/ ./backend/
COPY frontend/ ./frontend/

# ---------- Build de React ----------
RUN npm run build --prefix frontend

# Mover el build al directorio public del backend
RUN cp -r frontend/build backend/public

# ---------- Puerto y arranque ----------
EXPOSE 3001

WORKDIR /app/backend
CMD ["node", "server.js"]
