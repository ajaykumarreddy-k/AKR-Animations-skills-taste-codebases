/**
 * 6. WebGL2 GPU Typography + Animated Ribbon Renderer
 * Draws animated colored ribbon strips behind main-phrase words,
 * plus crisp 3.5x supersampled Google Sans typography.
 */
import { FONT_FAMILY, LETTER_SPACING } from './measure.js';

const VERT_SRC = `#version 300 es
in vec2 a_pos;
in vec2 a_uv;
uniform vec2 u_res;
uniform vec2 u_camPos;
uniform float u_camScale;
uniform vec2 u_wordPos;
uniform vec2 u_wordSize;
uniform float u_wordScale;
uniform float u_wordRot;
out vec2 v_uv;

void main() {
  vec2 local = a_pos * u_wordSize * u_wordScale;
  float c = cos(u_wordRot);
  float s = sin(u_wordRot);
  vec2 rotated = vec2(local.x * c - local.y * s, local.x * s + local.y * c);
  vec2 world = u_wordPos + rotated;
  vec2 screen = (world - u_camPos) * u_camScale + (u_res * 0.5);
  vec2 clip = (screen / u_res) * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
  v_uv = a_uv;
}`;

const WORD_FRAG_SRC = `#version 300 es
precision highp float;
in vec2 v_uv;
uniform sampler2D u_tex;
uniform float u_opacity;
uniform vec3 u_inkColor;
out vec4 outColor;

void main() {
  vec4 c = texture(u_tex, v_uv);
  outColor = vec4(u_inkColor, c.a * u_opacity);
}`;

const RIBBON_VERT_SRC = `#version 300 es
in vec2 a_pos;
uniform vec2 u_res;
uniform vec2 u_camPos;
uniform float u_camScale;
uniform vec2 u_wordPos;
uniform vec2 u_wordSize;
uniform float u_wordScale;
uniform float u_wordRot;
uniform float u_ribbonCurve;
out vec2 v_rUv;

void main() {
  vec2 local = a_pos * u_wordSize * u_wordScale;
  local.y += u_ribbonCurve * (4.0 * a_pos.x * a_pos.x) * u_wordScale;
  float c = cos(u_wordRot);
  float s = sin(u_wordRot);
  vec2 rotated = vec2(local.x * c - local.y * s, local.x * s + local.y * c);
  vec2 world = u_wordPos + rotated;
  vec2 screen = (world - u_camPos) * u_camScale + (u_res * 0.5);
  vec2 clip = (screen / u_res) * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
  v_rUv = vec2(a_pos.x + 0.5, a_pos.y + 0.5);
}`;
const RIBBON_FRAG_SRC = `#version 300 es
precision highp float;
in vec2 v_rUv;
uniform vec3 u_ribbonColor;
uniform float u_opacity;
out vec4 outColor;

void main() {
  float edge = smoothstep(0.0, 0.015, v_rUv.y) * smoothstep(1.0, 0.985, v_rUv.y);
  outColor = vec4(u_ribbonColor, u_opacity * edge);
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

function hexToRgb(hex) {
  const h = String(hex || '#000000').replace('#', '');
  if (h.length !== 6) return [0, 0, 0];
  return [parseInt(h.slice(0, 2), 16) / 255, parseInt(h.slice(2, 4), 16) / 255, parseInt(h.slice(4, 6), 16) / 255];
}

export class WebGLTypographyRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, preserveDrawingBuffer: true });
    if (!gl) throw new Error('WebGL2 is required.');
    this.gl = gl;

    this.wordProg = link(gl, VERT_SRC, WORD_FRAG_SRC);
    this.ribbonProg = link(gl, RIBBON_VERT_SRC, RIBBON_FRAG_SRC);

    const verts = new Float32Array([-0.5, -0.5, 0, 0, 0.5, -0.5, 1, 0, -0.5, 0.5, 0, 1, 0.5, 0.5, 1, 1]);
    this.vao = gl.createVertexArray();
    gl.bindVertexArray(this.vao);
    const vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW);

    const locPos = gl.getAttribLocation(this.wordProg, 'a_pos');
    const locUv = gl.getAttribLocation(this.wordProg, 'a_uv');
    gl.enableVertexAttribArray(locPos); gl.vertexAttribPointer(locPos, 2, gl.FLOAT, false, 16, 0);
    gl.enableVertexAttribArray(locUv); gl.vertexAttribPointer(locUv, 2, gl.FLOAT, false, 16, 8);

    // 32-segment ribbon mesh for smooth curved ribbons
    const segs = 32;
    const rVerts = [];
    for (let i = 0; i <= segs; i++) {
      const x = -0.5 + (i / segs);
      rVerts.push(x, -0.5, x, 0.5);
    }
    this.ribbonVertCount = (segs + 1) * 2;
    this.ribbonVao = gl.createVertexArray();
    gl.bindVertexArray(this.ribbonVao);
    const rVbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, rVbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(rVerts), gl.STATIC_DRAW);
    const rLocPos = gl.getAttribLocation(this.ribbonProg, 'a_pos');
    gl.enableVertexAttribArray(rLocPos);
    gl.vertexAttribPointer(rLocPos, 2, gl.FLOAT, false, 8, 0);

    this.wU = {
      res: gl.getUniformLocation(this.wordProg, 'u_res'),
      camPos: gl.getUniformLocation(this.wordProg, 'u_camPos'),
      camScale: gl.getUniformLocation(this.wordProg, 'u_camScale'),
      wordPos: gl.getUniformLocation(this.wordProg, 'u_wordPos'),
      wordSize: gl.getUniformLocation(this.wordProg, 'u_wordSize'),
      wordScale: gl.getUniformLocation(this.wordProg, 'u_wordScale'),
      wordRot: gl.getUniformLocation(this.wordProg, 'u_wordRot'),
      opacity: gl.getUniformLocation(this.wordProg, 'u_opacity'),
      inkColor: gl.getUniformLocation(this.wordProg, 'u_inkColor'),
    };

    this.rU = {
      res: gl.getUniformLocation(this.ribbonProg, 'u_res'),
      camPos: gl.getUniformLocation(this.ribbonProg, 'u_camPos'),
      camScale: gl.getUniformLocation(this.ribbonProg, 'u_camScale'),
      wordPos: gl.getUniformLocation(this.ribbonProg, 'u_wordPos'),
      wordSize: gl.getUniformLocation(this.ribbonProg, 'u_wordSize'),
      wordScale: gl.getUniformLocation(this.ribbonProg, 'u_wordScale'),
      wordRot: gl.getUniformLocation(this.ribbonProg, 'u_wordRot'),
      opacity: gl.getUniformLocation(this.ribbonProg, 'u_opacity'),
      ribbonColor: gl.getUniformLocation(this.ribbonProg, 'u_ribbonColor'),
      ribbonCurve: gl.getUniformLocation(this.ribbonProg, 'u_ribbonCurve'),
    };

    this.textures = new Map();
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  }

  clearTextures() {
    for (const entry of this.textures.values()) this.gl.deleteTexture(entry.tex);
    this.textures.clear();
  }

  _uploadWord(key, text, fontSize, width) {
    const gl = this.gl;
    const superScale = 3.5;
    const padX = Math.ceil(fontSize * 0.28);
    const padY = Math.ceil(fontSize * 0.35);
    const logicalW = Math.ceil(width + padX * 2);
    const logicalH = Math.ceil(fontSize * 1.25 + padY * 2);

    const c = document.createElement('canvas');
    c.width = Math.min(4096, Math.ceil(logicalW * superScale));
    c.height = Math.min(2048, Math.ceil(logicalH * superScale));
    const ctx = c.getContext('2d');
    ctx.scale(superScale, superScale);
    ctx.font = `700 ${fontSize}px ${FONT_FAMILY}`;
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

    this.textures.set(key, { tex, logicalW, logicalH });
  }

  prepareLayout(layout) {
    this.clearTextures();
    layout.mainRow.items.forEach((w, i) => this._uploadWord(`main:${i}`, w.text, w.fontSize, w.width));
    layout.closingHero.forEach((w, i) => this._uploadWord(`hero:${i}`, w.text, w.fontSize, w.width));
    layout.closingCompact.items.forEach((w, i) => this._uploadWord(`lockup:${i}`, w.text, w.fontSize, w.width));
  }

  render(camera, groups) {
    const gl = this.gl;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(1, 1, 1, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bindVertexArray(this.vao);

    const mainList = groups.main;
    // Draw each (ribbon[i], word[i]) pair in order so newer ribbons cleanly occlude older words
    for (let i = 0; i < mainList.length; i++) {
      const st = mainList[i];
      if (!st.visible || st.opacity <= 0.002 || st.scale <= 0.002) continue;

      if (st.ribbonColor) {
        gl.useProgram(this.ribbonProg);
        gl.bindVertexArray(this.ribbonVao);
        gl.uniform2f(this.rU.res, this.canvas.width, this.canvas.height);
        gl.uniform2f(this.rU.camPos, camera.x, camera.y);
        gl.uniform1f(this.rU.camScale, camera.scale);
        const [rr, rg, rb] = hexToRgb(st.ribbonColor);
        gl.uniform2f(this.rU.wordPos, st.x, st.y);
        gl.uniform2f(this.rU.wordSize, st.ribbonW, st.ribbonH);
        gl.uniform1f(this.rU.wordScale, st.scale);
        gl.uniform1f(this.rU.wordRot, st.rot || 0);
        gl.uniform1f(this.rU.ribbonCurve, st.ribbonCurve || 0);
        gl.uniform3f(this.rU.ribbonColor, rr, rg, rb);
        gl.uniform1f(this.rU.opacity, st.opacity);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, this.ribbonVertCount);
      }

      const entry = this.textures.get(`main:${i}`);
      if (entry) {
        gl.useProgram(this.wordProg);
        gl.bindVertexArray(this.vao);
        gl.uniform2f(this.wU.res, this.canvas.width, this.canvas.height);
        gl.uniform2f(this.wU.camPos, camera.x, camera.y);
        gl.uniform1f(this.wU.camScale, camera.scale);
        const [ir, ig, ib] = hexToRgb(st.inkColor || '#000000');
        gl.bindTexture(gl.TEXTURE_2D, entry.tex);
        gl.uniform2f(this.wU.wordPos, st.x, st.y);
        gl.uniform2f(this.wU.wordSize, entry.logicalW, entry.logicalH);
        gl.uniform1f(this.wU.wordScale, st.scale);
        gl.uniform1f(this.wU.wordRot, st.rot || 0);
        gl.uniform3f(this.wU.inkColor, ir, ig, ib);
        gl.uniform1f(this.wU.opacity, st.opacity);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
    }

    // Draw closing hero and lockup words
    gl.bindVertexArray(this.vao);
    gl.useProgram(this.wordProg);
    gl.uniform2f(this.wU.res, this.canvas.width, this.canvas.height);
    gl.uniform2f(this.wU.camPos, camera.x, camera.y);
    gl.uniform1f(this.wU.camScale, camera.scale);

    for (const groupName of ['hero', 'lockup']) {
      const list = groups[groupName];
      for (let i = 0; i < list.length; i++) {
        const st = list[i];
        if (!st.visible || st.opacity <= 0.002 || st.scale <= 0.002) continue;
        const entry = this.textures.get(`${groupName}:${i}`);
        if (!entry) continue;
        const [ir, ig, ib] = hexToRgb(st.inkColor || '#000000');
        gl.bindTexture(gl.TEXTURE_2D, entry.tex);
        gl.uniform2f(this.wU.wordPos, st.x, st.y);
        gl.uniform2f(this.wU.wordSize, entry.logicalW, entry.logicalH);
        gl.uniform1f(this.wU.wordScale, st.scale);
        gl.uniform1f(this.wU.wordRot, st.rot || 0);
        gl.uniform3f(this.wU.inkColor, ir, ig, ib);
        gl.uniform1f(this.wU.opacity, st.opacity);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
    }
  }
}
