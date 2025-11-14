'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export default function VideoGenerator() {
  const canvasRef = useRef(null);
  const videoRef = useRef(null);
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);
  const [title, setTitle] = useState('Hello World');
  const [subtitle, setSubtitle] = useState('Made with Next.js');
  const [bgColor, setBgColor] = useState('#111827');
  const [textColor, setTextColor] = useState('#ffffff');
  const [accentColor, setAccentColor] = useState('#22c55e');
  const [width, setWidth] = useState(1280);
  const [height, setHeight] = useState(720);
  const [fps, setFps] = useState(30);
  const [duration, setDuration] = useState(6);
  const [isRecording, setIsRecording] = useState(false);
  const [videoUrl, setVideoUrl] = useState('');
  const [image, setImage] = useState(null);

  const onSelectImage = useCallback((file) => {
    if (!file) return;
    const img = new Image();
    img.onload = () => setImage(img);
    img.src = URL.createObjectURL(file);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = width;
    canvas.height = height;
  }, [width, height]);

  const drawFrame = useCallback((ctx, t) => {
    // t in seconds
    const w = ctx.canvas.width;
    const h = ctx.canvas.height;

    // background
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, w, h);

    // subtle grid
    ctx.save();
    ctx.globalAlpha = 0.06;
    ctx.strokeStyle = '#ffffff';
    const grid = 40;
    for (let x = 0; x < w; x += grid) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y < h; y += grid) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    ctx.restore();

    // animated accent bar
    const barHeight = 10;
    const prog = (t % 2) / 2; // 0..1
    const barX = -w + (w * 2) * prog;
    ctx.fillStyle = accentColor;
    ctx.fillRect(barX, h - barHeight * 3, w * 0.4, barHeight);

    // image (if any)
    if (image) {
      const maxW = w * 0.25;
      const scale = Math.min(maxW / image.width, maxW / image.height);
      const imgW = image.width * scale;
      const imgH = image.height * scale;
      ctx.save();
      ctx.globalAlpha = 0.9;
      ctx.drawImage(image, w - imgW - 32, 32, imgW, imgH);
      ctx.restore();
    }

    // title animation
    ctx.fillStyle = textColor;
    ctx.textAlign = 'left';

    const titleFontSize = Math.floor(h * 0.12);
    ctx.font = `700 ${titleFontSize}px system-ui, -apple-system, Segoe UI, Roboto`;
    const easeIn = (x) => 1 - Math.cos((x * Math.PI) / 2);
    const slideIn = Math.min(1, t / 1.2);
    const tx = 64 - 64 * (1 - easeIn(slideIn));
    const ty = h * 0.45;

    ctx.shadowColor = 'rgba(0,0,0,0.35)';
    ctx.shadowBlur = 20;
    ctx.fillText(title, tx, ty);

    // subtitle
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 0.9;
    ctx.font = `400 ${Math.floor(h * 0.05)}px system-ui, -apple-system, Segoe UI, Roboto`;
    ctx.fillText(subtitle, 64, ty + titleFontSize * 0.6 + 16);
    ctx.globalAlpha = 1;

    // corner badge
    ctx.fillStyle = accentColor;
    const badge = `${w}x${h} @ ${fps}fps`;
    ctx.font = `500 ${Math.floor(h * 0.03)}px system-ui, -apple-system, Segoe UI, Roboto`;
    const metrics = ctx.measureText(badge);
    const pad = 10;
    const bw = metrics.width + pad * 2;
    const bh = Math.floor(h * 0.05) + pad * 2;
    ctx.fillRect(32, 32, bw, bh);
    ctx.fillStyle = '#000000';
    ctx.fillText(badge, 32 + pad, 32 + bh - pad * 1.2);
  }, [bgColor, textColor, accentColor, image, fps]);

  const record = useCallback(async () => {
    if (isRecording) return;
    setVideoUrl('');
    setIsRecording(true);

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');

    const stream = canvas.captureStream(fps);
    const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
      ? 'video/webm;codecs=vp9'
      : 'video/webm;codecs=vp8';

    const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 6_000_000 });
    recorderRef.current = recorder;
    chunksRef.current = [];

    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
    };

    const totalFrames = Math.floor(duration * fps);
    let frame = 0;

    recorder.start(Math.max(1000 / fps, 100));

    const start = performance.now();
    const step = () => {
      const now = performance.now();
      const t = (now - start) / 1000; // seconds
      drawFrame(ctx, t);
      frame++;
      if (frame < totalFrames) {
        requestAnimationFrame(step);
      } else {
        recorder.stop();
      }
    };

    requestAnimationFrame(step);

    await new Promise((resolve) => {
      recorder.onstop = resolve;
    });

    const blob = new Blob(chunksRef.current, { type: 'video/webm' });
    const url = URL.createObjectURL(blob);
    setVideoUrl(url);
    setIsRecording(false);
  }, [duration, fps, drawFrame, isRecording]);

  const download = useCallback(() => {
    if (!videoUrl) return;
    const a = document.createElement('a');
    a.href = videoUrl;
    const safeTitle = title.trim().replace(/\s+/g, '-').toLowerCase().slice(0, 40) || 'video';
    a.download = `${safeTitle}-${width}x${height}-${fps}fps.webm`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }, [videoUrl, title, width, height, fps]);

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '360px 1fr', gap: 24, padding: 24 }}>
      <section style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <span>Title</span>
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title" />
        </label>
        <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <span>Subtitle</span>
          <input value={subtitle} onChange={(e) => setSubtitle(e.target.value)} placeholder="Subtitle" />
        </label>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <span>Background</span>
            <input type="color" value={bgColor} onChange={(e) => setBgColor(e.target.value)} />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <span>Text</span>
            <input type="color" value={textColor} onChange={(e) => setTextColor(e.target.value)} />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <span>Accent</span>
            <input type="color" value={accentColor} onChange={(e) => setAccentColor(e.target.value)} />
          </label>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <span>Width</span>
            <input type="number" min="256" max="4096" step="2" value={width} onChange={(e) => setWidth(parseInt(e.target.value || '0', 10))} />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <span>Height</span>
            <input type="number" min="256" max="4096" step="2" value={height} onChange={(e) => setHeight(parseInt(e.target.value || '0', 10))} />
          </label>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <span>FPS</span>
            <input type="number" min="1" max="60" value={fps} onChange={(e) => setFps(parseInt(e.target.value || '0', 10))} />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <span>Duration (s)</span>
            <input type="number" min="1" max="60" value={duration} onChange={(e) => setDuration(parseInt(e.target.value || '0', 10))} />
          </label>
        </div>
        <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <span>Optional image (logo/watermark)</span>
          <input type="file" accept="image/*" onChange={(e) => onSelectImage(e.target.files?.[0])} />
        </label>
        <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
          <button onClick={record} disabled={isRecording} style={{ padding: '10px 14px' }}>
            {isRecording ? 'Rendering?' : 'Render video'}
          </button>
          <button onClick={download} disabled={!videoUrl} style={{ padding: '10px 14px' }}>
            Download
          </button>
        </div>
        <p style={{ color: '#6b7280', fontSize: 13 }}>
          Videos are generated fully in your browser using MediaRecorder (WebM).
        </p>
      </section>
      <section style={{ display: 'grid', gridTemplateRows: 'auto 1fr', gap: 12 }}>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <span style={{ color: '#6b7280' }}>Preview</span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 360px', gap: 16 }}>
          <div style={{ overflow: 'auto' }}>
            <canvas ref={canvasRef} style={{ width: '100%', height: 'auto', borderRadius: 8, background: '#000' }} />
          </div>
          <div>
            <video ref={videoRef} src={videoUrl} controls style={{ width: '100%', borderRadius: 8, background: '#000' }} />
            {videoUrl && (
              <div style={{ marginTop: 8, display: 'flex', gap: 8 }}>
                <a href={videoUrl} download={`video-${width}x${height}-${fps}fps.webm`} style={{ textDecoration: 'underline' }}>Download .webm</a>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
