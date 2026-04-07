const express = require('express');
const axios = require('axios');
const cors = require('cors');
const path = require('path');
const { spawn } = require('child_process');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors({ origin: process.env.FRONTEND_URL || '*' }));
app.use(express.json());

// Serve React build in production
app.use(express.static(path.join(__dirname, 'public')));

function extractShortcode(url) {
  const patterns = [
    /instagram\.com\/p\/([\w-]+)/,
    /instagram\.com\/reel\/([\w-]+)/,
    /instagram\.com\/reels\/([\w-]+)/,
    /instagram\.com\/tv\/([\w-]+)/,
  ];
  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) return match[1];
  }
  return null;
}

// Usa yt-dlp como proceso hijo (spawn evita inyección de comandos)
function ytDlpInfo(url) {
  return new Promise((resolve, reject) => {
    const proc = spawn('yt-dlp', [
      '--dump-json',
      '--no-playlist',
      '--no-warnings',
      url,
    ]);

    let stdout = '';
    let stderr = '';

    proc.stdout.on('data', (d) => { stdout += d; });
    proc.stderr.on('data', (d) => { stderr += d; });

    const timer = setTimeout(() => {
      proc.kill();
      reject(new Error('Tiempo de espera agotado (30s)'));
    }, 30000);

    proc.on('close', (code) => {
      clearTimeout(timer);
      if (code === 0) {
        try {
          resolve(JSON.parse(stdout));
        } catch {
          reject(new Error('No se pudo parsear la respuesta de yt-dlp'));
        }
      } else {
        reject(new Error(stderr.trim() || `yt-dlp salió con código ${code}`));
      }
    });
  });
}

// POST /api/download
app.post('/api/download', async (req, res) => {
  const { url } = req.body;

  if (!url || typeof url !== 'string') {
    return res.status(400).json({ error: 'Se requiere una URL válida.' });
  }

  const trimmed = url.trim();
  const shortcode = extractShortcode(trimmed);

  if (!shortcode) {
    return res.status(400).json({
      error: 'URL inválida. Usa un enlace de post, reel o IGTV de Instagram.',
    });
  }

  try {
    const info = await ytDlpInfo(trimmed);

    // yt-dlp puede devolver la URL directa o un array de formatos
    let videoUrl = info.url;
    if (!videoUrl && Array.isArray(info.formats) && info.formats.length > 0) {
      // Elegir el formato de mejor calidad que tenga URL directa
      const fmt = info.formats
        .filter((f) => f.url && f.ext === 'mp4')
        .pop();                    // último = mayor calidad
      videoUrl = fmt?.url || info.formats[info.formats.length - 1]?.url;
    }

    if (!videoUrl) {
      return res.status(404).json({ error: 'No se encontró la URL del video.' });
    }

    const thumbUrl = info.thumbnail || null;

    return res.json({
      success: true,
      shortcode: info.id || shortcode,
      videoUrl,
      thumbnail: thumbUrl
        ? `/api/thumb?url=${encodeURIComponent(thumbUrl)}`
        : null,
      caption: info.description || info.title || '',
      downloadUrl: `/api/proxy?url=${encodeURIComponent(videoUrl)}&shortcode=${info.id || shortcode}`,
    });
  } catch (err) {
    console.error('Error yt-dlp:', err.message);

    if (err.message.includes('not found') || err.message.includes('404')) {
      return res.status(404).json({ error: 'Post de Instagram no encontrado.' });
    }
    if (err.message.includes('private')) {
      return res.status(403).json({ error: 'El post es privado.' });
    }
    if (err.message.includes('yt-dlp')) {
      return res.status(500).json({
        error: 'yt-dlp no está instalado en el servidor.',
      });
    }

    return res.status(500).json({ error: `Error: ${err.message}` });
  }
});

// GET /api/thumb — proxea la miniatura para evitar bloqueos CORS de Instagram
app.get('/api/thumb', async (req, res) => {
  const { url } = req.query;

  if (!url) return res.status(400).json({ error: 'Parámetro url requerido.' });

  try {
    const response = await axios({
      method: 'GET',
      url: decodeURIComponent(url),
      responseType: 'stream',
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        Referer: 'https://www.instagram.com/',
      },
      timeout: 15000,
    });

    res.setHeader('Content-Type', response.headers['content-type'] || 'image/jpeg');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    response.data.pipe(res);
  } catch (error) {
    console.error('Error proxy thumbnail:', error.message);
    res.status(500).json({ error: 'No se pudo cargar la miniatura.' });
  }
});

// GET /api/proxy — descarga proxeando a Instagram
app.get('/api/proxy', async (req, res) => {
  const { url, shortcode } = req.query;

  if (!url) {
    return res.status(400).json({ error: 'Parámetro url requerido.' });
  }

  try {
    const response = await axios({
      method: 'GET',
      url: decodeURIComponent(url),
      responseType: 'stream',
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        Referer: 'https://www.instagram.com/',
      },
      timeout: 60000,
    });

    const filename = `instagram_${shortcode || Date.now()}.mp4`;
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Type', 'video/mp4');

    if (response.headers['content-length']) {
      res.setHeader('Content-Length', response.headers['content-length']);
    }

    response.data.pipe(res);
  } catch (error) {
    console.error('Error proxy:', error.message);
    res.status(500).json({ error: 'Error al descargar el video.' });
  }
});

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// SPA fallback
app.get('*', (req, res) => {
  const indexPath = path.join(__dirname, 'public', 'index.html');
  res.sendFile(indexPath, (err) => {
    if (err) res.status(404).json({ error: 'Not found' });
  });
});

app.listen(PORT, () => {
  console.log(`Servidor corriendo en http://localhost:${PORT}`);
});
