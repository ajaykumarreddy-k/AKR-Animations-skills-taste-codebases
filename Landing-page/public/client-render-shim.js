(() => {
  const scriptEl = document.currentScript;
  const SLUG = scriptEl?.getAttribute('data-slug') || 'studio';

  // Fix flex-shrink squishing in scrollable sidebars (e.g., lanch-test-1 .editor > .section)
  const fixStyle = document.createElement('style');
  fixStyle.textContent = '.editor > .section, aside > *, .sidebar > * { flex-shrink: 0 !important; }';
  (document.head || document.documentElement).appendChild(fixStyle);

  // Ensure WebGL canvases preserve drawing buffer if a studio didn't set it,
  // though we also read immediately after rAF in the same tick.
  const origGetContext = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, attrs) {
    if (type === 'webgl' || type === 'webgl2') {
      attrs = Object.assign({}, attrs, { preserveDrawingBuffer: true });
    }
    return origGetContext.call(this, type, attrs);
  };

  // Lightweight EventSource mock for /api/events
  const eventListeners = new Set();
  function emitSSE(eventName, data) {
    const payload = JSON.stringify(data);
    for (const target of eventListeners) {
      const evt = new MessageEvent(eventName, { data: payload });
      target.dispatchEvent(evt);
    }
  }

  const NativeEventSource = window.EventSource;
  window.EventSource = function (url, config) {
    if (typeof url === 'string' && url.startsWith('/api/events')) {
      const target = new EventTarget();
      target.readyState = 1;
      target.url = url;
      target.close = () => {
        target.readyState = 2;
        eventListeners.delete(target);
      };
      eventListeners.add(target);
      setTimeout(() => {
        target.dispatchEvent(new MessageEvent('status', { data: JSON.stringify({ busy: false }) }));
      }, 20);
      return target;
    }
    return new NativeEventSource(url, config);
  };

  function nextFrame() {
    return new Promise((resolve) => requestAnimationFrame(() => resolve()));
  }

  function drawCover(ctx, media, w, h) {
    const mw = media.videoWidth || media.naturalWidth || w;
    const mh = media.videoHeight || media.naturalHeight || h;
    if (!mw || !mh) return;
    const scale = Math.max(w / mw, h / mh);
    const dw = mw * scale;
    const dh = mh * scale;
    const dx = (w - dw) / 2;
    const dy = (h - dh) / 2;
    ctx.drawImage(media, dx, dy, dw, dh);
  }

  async function renderClientSideMp4(opts) {
    const glCanvas = document.getElementById('gl-canvas');
    const scrubber = document.getElementById('scrubber');
    if (!glCanvas || !scrubber) {
      throw new Error('This studio uses a DOM/CLI pipeline. Use the /output preview or run the local CLI for full URL capture.');
    }

    const width = (Number(opts.width) || glCanvas.width || 1920) & ~1;
    const height = (Number(opts.height) || glCanvas.height || 1080) & ~1;
    const fps = Number(opts.fps) || 60;
    const duration = Number(scrubber.max) || 5;
    const totalFrames = Math.max(1, Math.round(duration * fps));

    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = width;
    exportCanvas.height = height;
    const ctx = exportCanvas.getContext('2d', { alpha: false });

    const bgImg = document.getElementById('bg-img');
    const bgVideo = document.getElementById('bg-video');
    const bgDim = document.getElementById('bg-dim-layer') || document.getElementById('bg-dim');
    const useBg = opts.bgType && opts.bgType !== 'none' && opts.bgUrl;

    emitSSE('status', { busy: true });
    emitSSE('log', { line: `Client render started: ${width}×${height} @ ${fps}fps (${totalFrames} frames)...` });

    // Prefer WebCodecs + mp4-muxer for true deterministic MP4
    const hasWebCodecs = typeof VideoEncoder !== 'undefined' && typeof VideoFrame !== 'undefined';

    if (hasWebCodecs) {
      try {
        const { Muxer, ArrayBufferTarget } = await import('/vendor/mp4-muxer.mjs');
        const target = new ArrayBufferTarget();
        const muxer = new Muxer({
          target,
          video: { codec: 'avc', width, height },
          fastStart: 'in-memory',
        });

        let encoderError = null;
        const encoder = new VideoEncoder({
          output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
          error: (e) => { encoderError = e; },
        });

        const codecCandidates = ['avc1.4d002a', 'avc1.42001f', 'avc1.640028'];
        let configured = false;
        for (const codec of codecCandidates) {
          const support = await VideoEncoder.isConfigSupported({
            codec,
            width,
            height,
            bitrate: 8_000_000,
            framerate: fps,
          });
          if (support.supported) {
            encoder.configure({
              codec,
              width,
              height,
              bitrate: 8_000_000,
              framerate: fps,
            });
            configured = true;
            break;
          }
        }

        if (!configured) {
          throw new Error('H.264 VideoEncoder not supported on this device');
        }

        const frameDurationUs = Math.round(1_000_000 / fps);

        for (let i = 0; i < totalFrames; i++) {
          if (encoderError) throw encoderError;
          const t = i / fps;
          scrubber.value = String(t);
          scrubber.dispatchEvent(new Event('input', { bubbles: true }));

          if (useBg && opts.bgType === 'video' && bgVideo && bgVideo.duration) {
            bgVideo.currentTime = t % bgVideo.duration;
          }

          await nextFrame();

          // Composite background + WebGL2 canvas
          ctx.fillStyle = opts.bgColor || '#000000';
          ctx.fillRect(0, 0, width, height);

          if (useBg) {
            if (opts.bgType === 'video' && bgVideo && bgVideo.readyState >= 2) {
              drawCover(ctx, bgVideo, width, height);
            } else if (bgImg && bgImg.complete && bgImg.naturalWidth > 0) {
              drawCover(ctx, bgImg, width, height);
            }
            const dimOpacity = Number(opts.bgDimOpacity || (bgDim ? bgDim.style.opacity : 0) || 0);
            if (dimOpacity > 0) {
              ctx.fillStyle = `rgba(0,0,0,${dimOpacity})`;
              ctx.fillRect(0, 0, width, height);
            }
          }

          ctx.drawImage(glCanvas, 0, 0, width, height);

          const frame = new VideoFrame(exportCanvas, {
            timestamp: i * frameDurationUs,
            duration: frameDurationUs,
          });
          encoder.encode(frame, { keyFrame: i % fps === 0 });
          frame.close();

          if (i % 15 === 0 || i === totalFrames - 1) {
            const pct = Math.round(((i + 1) / totalFrames) * 100);
            emitSSE('log', { line: `Client GPU encoding frame ${i + 1}/${totalFrames} (${pct}%)` });
          }
        }

        await encoder.flush();
        encoder.close();
        muxer.finalize();

        const blob = new Blob([target.buffer], { type: 'video/mp4' });
        const url = URL.createObjectURL(blob);
        const filename = `${SLUG}_${Date.now()}.mp4`;
        emitSSE('done', { videoUrl: url, downloadUrl: url, filename });
        emitSSE('status', { busy: false });
        return;
      } catch (err) {
        console.warn('[client-render-shim] WebCodecs failed, falling back to MediaRecorder:', err);
        emitSSE('log', { line: `WebCodecs fallback (${err.message}); using MediaRecorder...` });
      }
    }

    // Fallback: MediaRecorder WebM
    const stream = exportCanvas.captureStream(fps);
    const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
      ? 'video/webm;codecs=vp9'
      : 'video/webm';
    const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 8_000_000 });
    const chunks = [];
    recorder.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data); };

    const donePromise = new Promise((resolve) => {
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: mimeType });
        const url = URL.createObjectURL(blob);
        const filename = `${SLUG}_${Date.now()}.webm`;
        emitSSE('done', { videoUrl: url, downloadUrl: url, filename });
        emitSSE('status', { busy: false });
        resolve();
      };
    });

    recorder.start();
    const stepMs = 1000 / fps;
    for (let i = 0; i < totalFrames; i++) {
      const t = i / fps;
      scrubber.value = String(t);
      scrubber.dispatchEvent(new Event('input', { bubbles: true }));
      await nextFrame();
      ctx.fillStyle = opts.bgColor || '#000000';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(glCanvas, 0, 0, width, height);
      if (i % 15 === 0) {
        const pct = Math.round(((i + 1) / totalFrames) * 100);
        emitSSE('log', { line: `Recording frame ${i + 1}/${totalFrames} (${pct}%)` });
      }
      await new Promise((r) => setTimeout(r, stepMs));
    }
    recorder.stop();
    await donePromise;
  }

  const origFetch = window.fetch.bind(window);
  window.fetch = async (input, init = {}) => {
    const url = typeof input === 'string' ? input : input?.url || '';

    if (url === '/api/config') {
      return origFetch(`/recrations/${SLUG}/default-config.json`, init);
    }

    if (url === '/api/upload-bg' || url === '/api/upload-media') {
      const body = init.body;
      const blob = body instanceof Blob ? body : new Blob([body]);
      const blobUrl = URL.createObjectURL(blob);
      return new Response(JSON.stringify({ url: blobUrl }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (url === '/api/export' || url === '/api/render') {
      let opts = {};
      try {
        opts = init.body ? JSON.parse(init.body) : {};
      } catch {}

      if (SLUG === '3d-view-any-site') {
        const msg = 'Live URL crawling requires the local CLI (node make-video.mjs) due to browser CORS. View the /output preview tab for the rendered film.';
        emitSSE('error', { message: msg });
        return new Response(JSON.stringify({ error: msg }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      // Run client-side render asynchronously just like server SSE
      renderClientSideMp4(opts).catch((err) => {
        emitSSE('status', { busy: false });
        emitSSE('error', { message: err.message });
        const logEl = document.getElementById('export-log');
        if (logEl) logEl.textContent = err.message;
      });

      return new Response(JSON.stringify({ started: true, clientSide: true }), {
        status: 202,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (url === '/api/analyze') {
      const msg = 'Live site scraping requires local Node server; paste JSON or edit scenes directly in the sidebar.';
      return new Response(JSON.stringify({ error: msg }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    return origFetch(input, init);
  };
})();
