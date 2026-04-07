import React, { useState } from 'react';
import './App.css';

export default function App() {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [videoData, setVideoData] = useState(null);
  const [downloading, setDownloading] = useState(false);

  const handleFetch = async (e) => {
    e.preventDefault();
    if (!url.trim()) return;

    setLoading(true);
    setError('');
    setVideoData(null);

    try {
      const response = await fetch('/api/download', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: url.trim() }),
      });

      const data = await response.json();

      if (!response.ok) throw new Error(data.error || 'Error al obtener el video');

      setVideoData(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = () => {
    if (!videoData?.downloadUrl) return;
    setDownloading(true);
    const a = document.createElement('a');
    a.href = videoData.downloadUrl;
    a.download = `instagram_${videoData.shortcode}.mp4`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => setDownloading(false), 4000);
  };

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      setUrl(text);
    } catch {
      // El navegador puede bloquear el acceso al clipboard sin interacción
    }
  };

  const handleClear = () => {
    setUrl('');
    setVideoData(null);
    setError('');
  };

  return (
    <div className="app">
      {/* Header */}
      <header className="header">
        <div className="header-inner">
          <div className="logo">
            <div className="logo-icon">
              <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <rect x="2" y="2" width="20" height="20" rx="5" stroke="white" strokeWidth="2"/>
                <circle cx="12" cy="12" r="4" stroke="white" strokeWidth="2"/>
                <circle cx="17.5" cy="6.5" r="1.5" fill="white"/>
              </svg>
            </div>
            <div>
              <h1>InstaDownloader</h1>
              <p>Descarga videos de Instagram</p>
            </div>
          </div>
        </div>
      </header>

      {/* Main */}
      <main className="main">
        <div className="card">
          <h2 className="card-title">Pega el enlace del video</h2>

          <form onSubmit={handleFetch} className="form">
            <div className="input-row">
              <input
                type="text"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://www.instagram.com/p/XXXXXXX/"
                className="url-input"
                disabled={loading}
                autoComplete="off"
                spellCheck="false"
              />
              <button
                type="button"
                onClick={url ? handleClear : handlePaste}
                className="icon-btn"
                title={url ? 'Limpiar' : 'Pegar'}
              >
                {url ? '✕' : '📋'}
              </button>
            </div>

            <button
              type="submit"
              className="submit-btn"
              disabled={loading || !url.trim()}
            >
              {loading ? (
                <>
                  <span className="spinner" />
                  Buscando...
                </>
              ) : (
                'Buscar Video'
              )}
            </button>
          </form>

          {/* Error */}
          {error && (
            <div className="alert alert-error">
              <span>⚠️</span>
              <span>{error}</span>
            </div>
          )}

          {/* Resultado */}
          {videoData && (
            <div className="result">
              <div className="divider" />

              {videoData.thumbnail && (
                <div className="thumbnail-wrap">
                  <img
                    src={videoData.thumbnail}
                    alt="Miniatura del video"
                    className="thumbnail"
                  />
                  <div className="play-badge">▶</div>
                </div>
              )}

              {videoData.caption && (
                <p className="caption">
                  {videoData.caption.length > 160
                    ? videoData.caption.slice(0, 160) + '…'
                    : videoData.caption}
                </p>
              )}

              <div className="meta">
                <span className="tag">#{videoData.shortcode}</span>
                <span className="tag tag-green">Video encontrado ✓</span>
              </div>

              <button
                onClick={handleDownload}
                className="download-btn"
                disabled={downloading}
              >
                {downloading ? '⏳ Descargando…' : '⬇ Descargar MP4'}
              </button>
            </div>
          )}
        </div>

        {/* Instrucciones */}
        <div className="card steps-card">
          <h3>¿Cómo funciona?</h3>
          <ol className="steps">
            <li>
              <span className="step-num">1</span>
              <span>Abre Instagram y copia el enlace del post o reel</span>
            </li>
            <li>
              <span className="step-num">2</span>
              <span>Pégalo en el campo de arriba y haz clic en <strong>Buscar Video</strong></span>
            </li>
            <li>
              <span className="step-num">3</span>
              <span>Haz clic en <strong>Descargar MP4</strong> para guardar el video</span>
            </li>
          </ol>
          <p className="note">⚠️ Solo funciona con publicaciones y reels <strong>públicos</strong>.</p>
        </div>
      </main>

      <footer className="footer">
        <p>Solo para uso personal · Respeta los derechos de autor</p>
      </footer>
    </div>
  );
}
