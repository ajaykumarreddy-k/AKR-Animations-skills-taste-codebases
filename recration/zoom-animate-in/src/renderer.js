import { FONT_FAMILY, LETTER_SPACING } from './measure.js';

const VERT_SRC = `#version 300 es
in vec2 a_pos;
in vec2 a_uv;
uniform vec2 u_res;
uniform vec2 u_camPos;
uniform float u_camScale;
uniform vec2 u_pos;
uniform vec2 u_size;
uniform float u_scale;
out vec2 v_uv;

void main() {
  vec2 world = u_pos + (a_pos * u_size * u_scale);
  vec2 screen = (world - u_camPos) * u_camScale + (u_res * 0.5);
  vec2 clip = (screen / u_res) * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
  v_uv = a_uv;
}`;

const TEX_FRAG_SRC = `#version 300 es
precision highp float;
in vec2 v_uv;
uniform sampler2D u_tex;
uniform float u_opacity;
uniform vec3 u_color;
out vec4 outColor;

void main() {
  vec4 c = texture(u_tex, v_uv);
  outColor = vec4(u_color, c.a * u_opacity);
}`;

const SOLID_FRAG_SRC = `#version 300 es
precision highp float;
uniform vec3 u_color;
uniform float u_opacity;
out vec4 outColor;

void main() {
  outColor = vec4(u_color, u_opacity);
}`;

function compile(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
  return s;
}

function link(gl, vs, fs) {
  const p = gl.createProgram();
  gl.attachShader(p, compile(gl, gl.VERTEX_SHADER, vs));
  gl.attachShader(p, compile(gl, gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(p);
  return p;
}

export function hexToRgb(hex) {
  const h = String(hex || '#000000').replace('#', '');
  if (h.length !== 6) return [0, 0, 0];
  return [parseInt(h.slice(0, 2), 16) / 255, parseInt(h.slice(2, 4), 16) / 255, parseInt(h.slice(4, 6), 16) / 255];
}

export class ZoomAnimateRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    const gl = canvas.getContext('webgl2', { antialias: true, alpha: true, preserveDrawingBuffer: true });
    if (!gl) throw new Error('WebGL2 required');
    this.gl = gl;
    this.transparent = false;

    this.texProg = link(gl, VERT_SRC, TEX_FRAG_SRC);
    this.solidProg = link(gl, VERT_SRC, SOLID_FRAG_SRC);

    const verts = new Float32Array([-0.5, -0.5, 0, 0, 0.5, -0.5, 1, 0, -0.5, 0.5, 0, 1, 0.5, 0.5, 1, 1]);
    this.vao = gl.createVertexArray();
    gl.bindVertexArray(this.vao);
    const vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW);

    const lp = gl.getAttribLocation(this.texProg, 'a_pos');
    const lu = gl.getAttribLocation(this.texProg, 'a_uv');
    gl.enableVertexAttribArray(lp); gl.vertexAttribPointer(lp, 2, gl.FLOAT, false, 16, 0);
    gl.enableVertexAttribArray(lu); gl.vertexAttribPointer(lu, 2, gl.FLOAT, false, 16, 8);

    this.tU = {
      res: gl.getUniformLocation(this.texProg, 'u_res'),
      camPos: gl.getUniformLocation(this.texProg, 'u_camPos'),
      camScale: gl.getUniformLocation(this.texProg, 'u_camScale'),
      pos: gl.getUniformLocation(this.texProg, 'u_pos'),
      size: gl.getUniformLocation(this.texProg, 'u_size'),
      scale: gl.getUniformLocation(this.texProg, 'u_scale'),
      opacity: gl.getUniformLocation(this.texProg, 'u_opacity'),
      color: gl.getUniformLocation(this.texProg, 'u_color'),
    };
    this.sU = {
      res: gl.getUniformLocation(this.solidProg, 'u_res'),
      camPos: gl.getUniformLocation(this.solidProg, 'u_camPos'),
      camScale: gl.getUniformLocation(this.solidProg, 'u_camScale'),
      pos: gl.getUniformLocation(this.solidProg, 'u_pos'),
      size: gl.getUniformLocation(this.solidProg, 'u_size'),
      scale: gl.getUniformLocation(this.solidProg, 'u_scale'),
      opacity: gl.getUniformLocation(this.solidProg, 'u_opacity'),
      color: gl.getUniformLocation(this.solidProg, 'u_color'),
    };

    this.textures = new Map();
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  }

  uploadText(key, text, fontSize, fontStyle = '700') {
    const gl = this.gl;
    if (this.textures.has(key)) gl.deleteTexture(this.textures.get(key).tex);

    const superScale = 3.5;
    const tmp = document.createElement('canvas').getContext('2d');
    tmp.font = `${fontStyle} ${fontSize}px ${FONT_FAMILY}`;
    if ('letterSpacing' in tmp) tmp.letterSpacing = LETTER_SPACING;
    const w = Math.max(8, tmp.measureText(text).width);
    const padX = Math.ceil(fontSize * 0.28);
    const padY = Math.ceil(fontSize * 0.35);
    const logicalW = Math.ceil(w + padX * 2);
    const logicalH = Math.ceil(fontSize * 1.25 + padY * 2);

    const c = document.createElement('canvas');
    c.width = Math.min(4096, Math.ceil(logicalW * superScale));
    c.height = Math.min(2048, Math.ceil(logicalH * superScale));
    const ctx = c.getContext('2d');
    ctx.scale(superScale, superScale);
    ctx.font = `${fontStyle} ${fontSize}px ${FONT_FAMILY}`;
    if ('letterSpacing' in ctx) ctx.letterSpacing = LETTER_SPACING;
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, logicalW / 2, logicalH / 2);

    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    const entry = { tex, logicalW, logicalH, textW: w };
    this.textures.set(key, entry);
    return entry;
  }

  _drawSolid(cam, x, y, w, h, scale, rgb, opacity) {
    const gl = this.gl;
    gl.useProgram(this.solidProg);
    gl.uniform2f(this.sU.res, this.canvas.width, this.canvas.height);
    gl.uniform2f(this.sU.camPos, cam.x, cam.y);
    gl.uniform1f(this.sU.camScale, cam.scale);
    gl.uniform2f(this.sU.pos, x, y);
    gl.uniform2f(this.sU.size, w, h);
    gl.uniform1f(this.sU.scale, scale);
    gl.uniform3f(this.sU.color, rgb[0], rgb[1], rgb[2]);
    gl.uniform1f(this.sU.opacity, opacity);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  _drawTex(cam, key, x, y, scale, rgb, opacity) {
    const entry = this.textures.get(key);
    if (!entry) return;
    const gl = this.gl;
    gl.useProgram(this.texProg);
    gl.bindTexture(gl.TEXTURE_2D, entry.tex);
    gl.uniform2f(this.tU.res, this.canvas.width, this.canvas.height);
    gl.uniform2f(this.tU.camPos, cam.x, cam.y);
    gl.uniform1f(this.tU.camScale, cam.scale);
    gl.uniform2f(this.tU.pos, x, y);
    gl.uniform2f(this.tU.size, entry.logicalW, entry.logicalH);
    gl.uniform1f(this.tU.scale, scale);
    gl.uniform3f(this.tU.color, rgb[0], rgb[1], rgb[2]);
    gl.uniform1f(this.tU.opacity, opacity);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  setTransparent(enabled) {
    this.transparent = Boolean(enabled);
  }

  render(state, cfg) {
    const gl = this.gl;
    const { bg, camera } = state;
    const ink = hexToRgb(cfg.inkColor || '#000000');
    const fastRgb = hexToRgb(cfg.fastColor || '#00F000');

    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    // Keep end-card solid black when happens.visible, otherwise transparent if BG media is active
    if (this.transparent && !state.happens.visible) gl.clearColor(0, 0, 0, 0);
    else gl.clearColor(bg[0], bg[1], bg[2], 1.0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bindVertexArray(this.vao);

    if (state.think.visible) {
      this._drawTex(camera, 'think', state.think.x, state.think.y, state.think.scale, ink, state.think.opacity);
    }

    for (let i = state.fastLayers.length - 1; i >= 0; i--) {
      const l = state.fastLayers[i];
      if (!l.visible || l.opacity <= 0.01) continue;
      this._drawSolid(camera, l.x, l.y, l.boxW, l.boxH, l.scale, fastRgb, l.opacity);
      this._drawTex(camera, 'fast', l.x, l.y, l.scale, ink, l.opacity);
    }

    if (state.cant.visible) {
      const len = Math.max(1, cfg.typeWord.length);
      const step = Math.max(1, Math.min(len, Math.round(state.cant.chars)));
      const key = `cant_${step}`;
      this._drawTex(camera, key, state.cant.x, state.cant.y, state.cant.scale, ink, state.cant.opacity);
      if (state.cant.cursorVis > 0.5) {
        const entry = this.textures.get(key);
        const cx = state.cant.x + ((entry ? entry.textW : 0) / 2 + 10) * state.cant.scale;
        this._drawSolid(camera, cx, state.cant.y, 3.5, 118 * state.S, state.cant.scale, ink, state.cant.opacity);
      }
    }

    for (let i = 0; i < state.zoomWords.length; i++) {
      const zw = state.zoomWords[i];
      if (zw.visible) this._drawTex(camera, `zoom_${i}`, zw.x, zw.y, zw.scale, ink, zw.opacity);
    }

    if (state.iphone.visible) {
      this._drawTex(camera, 'iphone', state.iphone.x, state.iphone.y, state.iphone.scale, ink, state.iphone.opacity);
    }

    if (state.happens.visible) {
      this._drawTex(camera, 'happens', state.happens.x, state.happens.y, state.happens.scale, [1, 1, 1], state.happens.opacity);
    }
  }
}
