/**
 * 6. WebGL2 GPU Typography Renderer
 * Renders crisp 2x supersampled Google Sans word textures on a pure #FFFFFF
 * background in pure #000000 ink, transformed by the Virtual Camera.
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
out vec2 v_uv;

void main() {
  vec2 local = a_pos * u_wordSize * u_wordScale;
  vec2 world = u_wordPos + local;
  vec2 screen = (world - u_camPos) * u_camScale + (u_res * 0.5);
  vec2 clip = (screen / u_res) * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
  v_uv = a_uv;
}`;

const FRAG_SRC = `#version 300 es
precision highp float;
in vec2 v_uv;
uniform sampler2D u_tex;
uniform float u_opacity;
out vec4 outColor;

void main() {
  vec4 c = texture(u_tex, v_uv);
  float a = c.a * u_opacity;
  outColor = vec4(0.0, 0.0, 0.0, a);
}`;

function compile(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(s));
  }
  return s;
}

export class WebGLTypographyRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, preserveDrawingBuffer: true });
    if (!gl) throw new Error('WebGL2 is required.');
    this.gl = gl;

    const prog = gl.createProgram();
    gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VERT_SRC));
    gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FRAG_SRC));
    gl.linkProgram(prog);
    this.prog = prog;

    // Unit quad (-0.5 .. +0.5)
    const verts = new Float32Array([
      -0.5, -0.5, 0, 0,
       0.5, -0.5, 1, 0,
      -0.5,  0.5, 0, 1,
       0.5,  0.5, 1, 1,
    ]);
    this.vao = gl.createVertexArray();
    gl.bindVertexArray(this.vao);
    const vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW);

    const locPos = gl.getAttribLocation(prog, 'a_pos');
    const locUv = gl.getAttribLocation(prog, 'a_uv');
    gl.enableVertexAttribArray(locPos);
    gl.vertexAttribPointer(locPos, 2, gl.FLOAT, false, 16, 0);
    gl.enableVertexAttribArray(locUv);
    gl.vertexAttribPointer(locUv, 2, gl.FLOAT, false, 16, 8);

    this.uRes = gl.getUniformLocation(prog, 'u_res');
    this.uCamPos = gl.getUniformLocation(prog, 'u_camPos');
    this.uCamScale = gl.getUniformLocation(prog, 'u_camScale');
    this.uWordPos = gl.getUniformLocation(prog, 'u_wordPos');
    this.uWordSize = gl.getUniformLocation(prog, 'u_wordSize');
    this.uWordScale = gl.getUniformLocation(prog, 'u_wordScale');
    this.uOpacity = gl.getUniformLocation(prog, 'u_opacity');

    this.textures = new Map();
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  }

  clearTextures() {
    for (const entry of this.textures.values()) {
      this.gl.deleteTexture(entry.tex);
    }
    this.textures.clear();
  }

  prepareScenes(scenes) {
    this.clearTextures();
    const gl = this.gl;
    // Render each word at 3x supersampled resolution for razor-sharp zoom-throughs
    const superScale = 3.0;

    for (const sc of scenes) {
      for (const w of sc.words) {
        const key = `${sc.sceneIndex}:${w.globalIndex}`;
        const padX = Math.ceil(w.fontSize * 0.28);
        const padY = Math.ceil(w.fontSize * 0.35);
        const logicalW = Math.ceil(w.width + padX * 2);
        const logicalH = Math.ceil(w.fontSize * 1.25 + padY * 2);

        const c = document.createElement('canvas');
        c.width = Math.min(4096, Math.ceil(logicalW * superScale));
        c.height = Math.min(2048, Math.ceil(logicalH * superScale));
        const ctx = c.getContext('2d');
        ctx.scale(superScale, superScale);
        ctx.font = `700 ${w.fontSize}px ${FONT_FAMILY}`;
        if ('letterSpacing' in ctx) ctx.letterSpacing = LETTER_SPACING;
        ctx.fillStyle = '#000000';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(w.text, logicalW / 2, logicalH / 2);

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
    }
  }

  render(camera, wordStates, scenes) {
    const gl = this.gl;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(1.0, 1.0, 1.0, 1.0); // Pure #FFFFFF background
    gl.clear(gl.COLOR_BUFFER_BIT);

    gl.useProgram(this.prog);
    gl.bindVertexArray(this.vao);
    gl.uniform2f(this.uRes, this.canvas.width, this.canvas.height);
    gl.uniform2f(this.uCamPos, camera.x, camera.y);
    gl.uniform1f(this.uCamScale, camera.scale);

    for (let sIdx = 0; sIdx < wordStates.length; sIdx++) {
      const states = wordStates[sIdx];
      const sc = scenes[sIdx];
      for (let wIdx = 0; wIdx < states.length; wIdx++) {
        const st = states[wIdx];
        if (!st.visible || st.opacity <= 0.002 || st.scale <= 0.002) continue;

        const key = `${sIdx}:${sc.words[wIdx].globalIndex}`;
        const entry = this.textures.get(key);
        if (!entry) continue;

        gl.bindTexture(gl.TEXTURE_2D, entry.tex);
        gl.uniform2f(this.uWordPos, st.x, st.y);
        gl.uniform2f(this.uWordSize, entry.logicalW, entry.logicalH);
        gl.uniform1f(this.uWordScale, st.scale);
        gl.uniform1f(this.uOpacity, st.opacity);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
    }
  }
}
