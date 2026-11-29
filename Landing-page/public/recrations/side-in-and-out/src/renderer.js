// WebGL2 GPU-Accelerated 16:9 Background & Wipe Renderer (960x540 logical)
const VS = `#version 300 es
in vec2 a_pos;
void main() {
  gl_Position = vec4(a_pos, 0.0, 1.0);
}`;

const FS = `#version 300 es
precision mediump float;
out vec4 outColor;
uniform vec4 u_bgColor;
uniform vec4 u_wipeColor;
uniform vec4 u_wipeRect;
uniform vec2 u_res;
void main() {
  vec2 p = vec2(gl_FragCoord.x, u_res.y - gl_FragCoord.y);
  bool inWipe = p.x >= u_wipeRect.x && p.x <= (u_wipeRect.x + u_wipeRect.z)
             && p.y >= u_wipeRect.y && p.y <= (u_wipeRect.y + u_wipeRect.w);
  outColor = inWipe ? u_wipeColor : u_bgColor;
}`;

function compile(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
  return s;
}

export function hexToRgb01(hex) {
  const clean = String(hex || '#000000').replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean.padEnd(6, '0');
  return [
    parseInt(full.slice(0, 2), 16) / 255,
    parseInt(full.slice(2, 4), 16) / 255,
    parseInt(full.slice(4, 6), 16) / 255,
  ];
}

export class WebGL2WipeRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, premultipliedAlpha: false, preserveDrawingBuffer: true });
    if (!gl) throw new Error('WebGL2 unavailable');
    this.gl = gl;

    const prog = gl.createProgram();
    gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VS));
    gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(prog);
    this.prog = prog;

    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'a_pos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    this.vao = vao;

    this.uBg = gl.getUniformLocation(prog, 'u_bgColor');
    this.uWipeCol = gl.getUniformLocation(prog, 'u_wipeColor');
    this.uWipeRect = gl.getUniformLocation(prog, 'u_wipeRect');
    this.uRes = gl.getUniformLocation(prog, 'u_res');
  }

  render({ bg = [0, 0, 0, 1], wipeCol = [1, 1, 1, 1], wipeRect = [0, 0, 0, 0] }) {
    const { gl, canvas } = this;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(this.prog);
    gl.bindVertexArray(this.vao);
    gl.uniform4fv(this.uBg, bg);
    gl.uniform4fv(this.uWipeCol, wipeCol);
    gl.uniform4fv(this.uWipeRect, wipeRect);
    gl.uniform2f(this.uRes, canvas.width, canvas.height);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
}
