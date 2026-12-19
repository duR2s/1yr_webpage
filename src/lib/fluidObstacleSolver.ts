export interface FluidSolverConfig {
  simResolution: number;
  dyeResolution: number;
  densityDissipation: number;
  velocityDissipation: number;
  pressure: number;
  pressureIterations: number;
  curl: number;
  splatRadius: number;
  shading: boolean;
  brightness: number;
  showObstacles: boolean;
}

interface FBO {
  texture: WebGLTexture;
  fbo: WebGLFramebuffer;
  width: number;
  height: number;
  texelSizeX: number;
  texelSizeY: number;
  attach: (id: number) => number;
}

interface DoubleFBO {
  width: number;
  height: number;
  texelSizeX: number;
  texelSizeY: number;
  read: FBO;
  write: FBO;
  swap: () => void;
}

interface GLProgram {
  program: WebGLProgram;
  uniforms: Record<string, WebGLUniformLocation | null>;
  bind: () => void;
}

const BASE_VERT = /* glsl */ `
  precision highp float;
  attribute vec2 aPosition;
  varying vec2 vUv;
  varying vec2 vL;
  varying vec2 vR;
  varying vec2 vT;
  varying vec2 vB;
  uniform vec2 texelSize;
  void main () {
    vUv = aPosition * 0.5 + 0.5;
    vL = vUv - vec2(texelSize.x, 0.0);
    vR = vUv + vec2(texelSize.x, 0.0);
    vT = vUv + vec2(0.0, texelSize.y);
    vB = vUv - vec2(0.0, texelSize.y);
    gl_Position = vec4(aPosition, 0.0, 1.0);
  }
`;

const CLEAR_FRAG = /* glsl */ `
  precision mediump float;
  precision mediump sampler2D;
  varying highp vec2 vUv;
  uniform sampler2D uTexture;
  uniform float value;
  void main () {
    gl_FragColor = value * texture2D(uTexture, vUv);
  }
`;

const SPLAT_FRAG = /* glsl */ `
  precision highp float;
  precision highp sampler2D;
  varying vec2 vUv;
  uniform sampler2D uTarget;
  uniform sampler2D uObstacles;
  uniform float aspectRatio;
  uniform vec3 color;
  uniform vec2 point;
  uniform float radius;
  void main () {
    if (texture2D(uObstacles, vUv).r > 0.5) {
      gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);
      return;
    }
    vec2 p = vUv - point.xy;
    p.x *= aspectRatio;
    vec3 splat = exp(-dot(p, p) / radius) * color;
    vec3 base = texture2D(uTarget, vUv).xyz;
    gl_FragColor = vec4(base + splat, 1.0);
  }
`;

const ADVECTION_FRAG = /* glsl */ `
  precision highp float;
  precision highp sampler2D;
  varying vec2 vUv;
  uniform sampler2D uVelocity;
  uniform sampler2D uSource;
  uniform sampler2D uObstacles;
  uniform vec2 texelSize;
  uniform float dt;
  uniform float dissipation;
  void main () {
    if (texture2D(uObstacles, vUv).r > 0.5) {
      gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);
      return;
    }
    vec2 coord = vUv - dt * texture2D(uVelocity, vUv).xy * texelSize;
    // Bordes de pantalla abiertos: si sale fuera de [0,1] no arrastra ni rebota
    if (coord.x < 0.0 || coord.x > 1.0 || coord.y < 0.0 || coord.y > 1.0) {
      gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);
      return;
    }
    vec4 result = texture2D(uSource, coord);
    float decay = 1.0 + dissipation * dt;
    gl_FragColor = result / decay;
  }
`;

const CURL_FRAG = /* glsl */ `
  precision mediump float;
  precision mediump sampler2D;
  varying highp vec2 vUv;
  varying highp vec2 vL;
  varying highp vec2 vR;
  varying highp vec2 vT;
  varying highp vec2 vB;
  uniform sampler2D uVelocity;
  uniform sampler2D uObstacles;
  void main () {
    float obsL = texture2D(uObstacles, vL).r;
    float obsR = texture2D(uObstacles, vR).r;
    float obsT = texture2D(uObstacles, vT).r;
    float obsB = texture2D(uObstacles, vB).r;
    float L = obsL > 0.5 ? 0.0 : texture2D(uVelocity, vL).y;
    float R = obsR > 0.5 ? 0.0 : texture2D(uVelocity, vR).y;
    float T = obsT > 0.5 ? 0.0 : texture2D(uVelocity, vT).x;
    float B = obsB > 0.5 ? 0.0 : texture2D(uVelocity, vB).x;
    float vorticity = R - L - T + B;
    gl_FragColor = vec4(0.5 * vorticity, 0.0, 0.0, 1.0);
  }
`;

const VORTICITY_FRAG = /* glsl */ `
  precision highp float;
  precision highp sampler2D;
  varying vec2 vUv;
  varying vec2 vL;
  varying vec2 vR;
  varying vec2 vT;
  varying vec2 vB;
  uniform sampler2D uVelocity;
  uniform sampler2D uCurl;
  uniform sampler2D uObstacles;
  uniform float curl;
  uniform float dt;
  void main () {
    if (texture2D(uObstacles, vUv).r > 0.5) {
      gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);
      return;
    }
    float L = texture2D(uCurl, vL).x;
    float R = texture2D(uCurl, vR).x;
    float T = texture2D(uCurl, vT).x;
    float B = texture2D(uCurl, vB).x;
    float C = texture2D(uCurl, vUv).x;

    vec2 force = 0.5 * vec2(abs(T) - abs(B), abs(R) - abs(L));
    force /= length(force) + 0.0001;
    force *= curl * C;
    force.y *= -1.0;

    vec2 velocity = texture2D(uVelocity, vUv).xy;
    velocity += force * dt;
    velocity = min(max(velocity, -1000.0), 1000.0);
    gl_FragColor = vec4(velocity, 0.0, 1.0);
  }
`;

const DIVERGENCE_FRAG = /* glsl */ `
  precision mediump float;
  precision mediump sampler2D;
  varying highp vec2 vUv;
  varying highp vec2 vL;
  varying highp vec2 vR;
  varying highp vec2 vT;
  varying highp vec2 vB;
  uniform sampler2D uVelocity;
  uniform sampler2D uObstacles;
  void main () {
    if (texture2D(uObstacles, vUv).r > 0.5) {
      gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);
      return;
    }
    float L = texture2D(uVelocity, vL).x;
    float R = texture2D(uVelocity, vR).x;
    float T = texture2D(uVelocity, vT).y;
    float B = texture2D(uVelocity, vB).y;

    vec2 C = texture2D(uVelocity, vUv).xy;

    // Sin rebote en los bordes de pantalla (flujo abierto de salida).
    // Sí reflejamos velocidad contra obstáculos sólidos (silueta de El Beso y letras de "Tuyo").
    if (texture2D(uObstacles, vL).r > 0.5) { L = -C.x; }
    if (texture2D(uObstacles, vR).r > 0.5) { R = -C.x; }
    if (texture2D(uObstacles, vT).r > 0.5) { T = -C.y; }
    if (texture2D(uObstacles, vB).r > 0.5) { B = -C.y; }

    float div = 0.5 * (R - L + T - B);
    gl_FragColor = vec4(div, 0.0, 0.0, 1.0);
  }
`;

const PRESSURE_FRAG = /* glsl */ `
  precision mediump float;
  precision mediump sampler2D;
  varying highp vec2 vUv;
  varying highp vec2 vL;
  varying highp vec2 vR;
  varying highp vec2 vT;
  varying highp vec2 vB;
  uniform sampler2D uPressure;
  uniform sampler2D uDivergence;
  uniform sampler2D uObstacles;
  void main () {
    if (texture2D(uObstacles, vUv).r > 0.5) {
      gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);
      return;
    }
    float C = texture2D(uPressure, vUv).x;
    // Presión 0 en los bordes de pantalla -> el gas escapa libremente
    float L = vL.x < 0.0 ? 0.0 : (texture2D(uObstacles, vL).r > 0.5 ? C : texture2D(uPressure, vL).x);
    float R = vR.x > 1.0 ? 0.0 : (texture2D(uObstacles, vR).r > 0.5 ? C : texture2D(uPressure, vR).x);
    float T = vT.y > 1.0 ? 0.0 : (texture2D(uObstacles, vT).r > 0.5 ? C : texture2D(uPressure, vT).x);
    float B = vB.y < 0.0 ? 0.0 : (texture2D(uObstacles, vB).r > 0.5 ? C : texture2D(uPressure, vB).x);

    float divergence = texture2D(uDivergence, vUv).x;
    float pressure = (L + R + B + T - divergence) * 0.25;
    gl_FragColor = vec4(pressure, 0.0, 0.0, 1.0);
  }
`;

const GRADIENT_SUBTRACT_FRAG = /* glsl */ `
  precision mediump float;
  precision mediump sampler2D;
  varying highp vec2 vUv;
  varying highp vec2 vL;
  varying highp vec2 vR;
  varying highp vec2 vT;
  varying highp vec2 vB;
  uniform sampler2D uPressure;
  uniform sampler2D uVelocity;
  uniform sampler2D uObstacles;
  void main () {
    if (texture2D(uObstacles, vUv).r > 0.5) {
      gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);
      return;
    }
    float C = texture2D(uPressure, vUv).x;
    float L = vL.x < 0.0 ? 0.0 : (texture2D(uObstacles, vL).r > 0.5 ? C : texture2D(uPressure, vL).x);
    float R = vR.x > 1.0 ? 0.0 : (texture2D(uObstacles, vR).r > 0.5 ? C : texture2D(uPressure, vR).x);
    float T = vT.y > 1.0 ? 0.0 : (texture2D(uObstacles, vT).r > 0.5 ? C : texture2D(uPressure, vT).x);
    float B = vB.y < 0.0 ? 0.0 : (texture2D(uObstacles, vB).r > 0.5 ? C : texture2D(uPressure, vB).x);

    vec2 velocity = texture2D(uVelocity, vUv).xy;
    velocity.xy -= vec2(R - L, T - B);
    gl_FragColor = vec4(velocity, 0.0, 1.0);
  }
`;

const DISPLAY_FRAG = /* glsl */ `
  precision highp float;
  precision highp sampler2D;
  varying vec2 vUv;
  varying vec2 vL;
  varying vec2 vR;
  varying vec2 vT;
  varying vec2 vB;
  uniform sampler2D uTexture;
  uniform sampler2D uObstacles;
  uniform vec2 texelSize;
  uniform float uShading;
  uniform float uShowObstacles;
  void main () {
    vec3 c = texture2D(uTexture, vUv).rgb;
    float obs = texture2D(uObstacles, vUv).r;

    if (uShading > 0.5) {
      vec3 lc = texture2D(uTexture, vL).rgb;
      vec3 rc = texture2D(uTexture, vR).rgb;
      vec3 tc = texture2D(uTexture, vT).rgb;
      vec3 bc = texture2D(uTexture, vB).rgb;

      float dx = length(rc) - length(lc);
      float dy = length(tc) - length(bc);

      vec3 n = normalize(vec3(dx, dy, length(texelSize)));
      vec3 l = vec3(0.0, 0.0, 1.0);
      float diffuse = clamp(dot(n, l) + 0.7, 0.7, 1.0);
      c *= diffuse;
    }

    // Ocultar restos residuales dentro del sólido
    c *= (1.0 - step(0.5, obs));

    float a = max(c.r, max(c.g, c.b));

    if (uShowObstacles > 0.5 && obs > 0.5) {
      gl_FragColor = vec4(1.0, 0.25, 0.15, 0.45);
      return;
    }

    gl_FragColor = vec4(c, a);
  }
`;

function supportRenderTextureFormat(
  gl: WebGLRenderingContext | WebGL2RenderingContext,
  internalFormat: number,
  format: number,
  type: number,
): boolean {
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, internalFormat, 4, 4, 0, format, type, null);
  const fbo = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
  const status = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
  gl.deleteFramebuffer(fbo);
  gl.deleteTexture(texture);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  return status === gl.FRAMEBUFFER_COMPLETE;
}

/**
 * Solver Navier-Stokes WebGL2/WebGL1 (inspirado en Pavel Dobryakov)
 * con soporte para máscara de obstáculos sólidos (uObstacles) y bordes abiertos.
 */
export class FluidObstacleSolver {
  private canvas: HTMLCanvasElement;
  private gl: WebGLRenderingContext | WebGL2RenderingContext;
  private halfFloatTexType: number;
  private formatRGBA: { internalFormat: number; format: number };
  private formatRG: { internalFormat: number; format: number };
  private formatR: { internalFormat: number; format: number };
  private filtering: number;

  private config: FluidSolverConfig;
  private obstacleTexture: WebGLTexture;
  private vertexBuffer: WebGLBuffer | null = null;
  private indexBuffer: WebGLBuffer | null = null;

  private clearProgram: GLProgram;
  private splatProgram: GLProgram;
  private advectionProgram: GLProgram;
  private curlProgram: GLProgram;
  private vorticityProgram: GLProgram;
  private divergenceProgram: GLProgram;
  private pressureProgram: GLProgram;
  private gradientSubtractProgram: GLProgram;
  private displayProgram: GLProgram;

  private dye!: DoubleFBO;
  private velocity!: DoubleFBO;
  private divergence!: FBO;
  private curlFBO!: FBO;
  private pressure!: DoubleFBO;

  private rafId = 0;
  private lastTime = 0;
  private paused = false;
  private running = false;

  constructor(canvas: HTMLCanvasElement, initialConfig: FluidSolverConfig) {
    this.canvas = canvas;
    this.config = { ...initialConfig };

    const params: WebGLContextAttributes = {
      alpha: true,
      depth: false,
      stencil: false,
      antialias: false,
      preserveDrawingBuffer: false,
    };

    let gl = canvas.getContext('webgl2', params) as WebGL2RenderingContext | null;
    const isWebGL2 = Boolean(gl);
    if (!gl) {
      gl = (canvas.getContext('webgl', params) ||
        canvas.getContext('experimental-webgl', params)) as WebGL2RenderingContext | null;
    }
    if (!gl) {
      throw new Error('WebGL no está disponible en este navegador.');
    }
    this.gl = gl;

    let halfFloat: { HALF_FLOAT_OES: number } | null = null;
    let supportLinearFiltering = false;
    if (isWebGL2) {
      gl.getExtension('EXT_color_buffer_float');
      supportLinearFiltering = Boolean(gl.getExtension('OES_texture_float_linear'));
      this.halfFloatTexType = (gl as WebGL2RenderingContext).HALF_FLOAT;
    } else {
      halfFloat = gl.getExtension('OES_texture_half_float');
      supportLinearFiltering = Boolean(gl.getExtension('OES_texture_half_float_linear'));
      this.halfFloatTexType = halfFloat ? halfFloat.HALF_FLOAT_OES : gl.UNSIGNED_BYTE;
    }

    this.filtering = supportLinearFiltering ? gl.LINEAR : gl.NEAREST;

    const getSupported = (internalFormat: number, format: number) => {
      if (supportRenderTextureFormat(gl, internalFormat, format, this.halfFloatTexType)) {
        return { internalFormat, format };
      }
      return { internalFormat: gl.RGBA, format: gl.RGBA };
    };

    if (isWebGL2) {
      const gl2 = gl as WebGL2RenderingContext;
      this.formatRGBA = getSupported(gl2.RGBA16F, gl2.RGBA);
      this.formatRG = supportRenderTextureFormat(gl2, gl2.RG16F, gl2.RG, this.halfFloatTexType)
        ? { internalFormat: gl2.RG16F, format: gl2.RG }
        : this.formatRGBA;
      this.formatR = supportRenderTextureFormat(gl2, gl2.R16F, gl2.RED, this.halfFloatTexType)
        ? { internalFormat: gl2.R16F, format: gl2.RED }
        : this.formatRG;
    } else {
      this.formatRGBA = { internalFormat: gl.RGBA, format: gl.RGBA };
      this.formatRG = { internalFormat: gl.RGBA, format: gl.RGBA };
      this.formatR = { internalFormat: gl.RGBA, format: gl.RGBA };
    }

    this.clearProgram = this.createProgram(BASE_VERT, CLEAR_FRAG);
    this.splatProgram = this.createProgram(BASE_VERT, SPLAT_FRAG);
    this.advectionProgram = this.createProgram(BASE_VERT, ADVECTION_FRAG);
    this.curlProgram = this.createProgram(BASE_VERT, CURL_FRAG);
    this.vorticityProgram = this.createProgram(BASE_VERT, VORTICITY_FRAG);
    this.divergenceProgram = this.createProgram(BASE_VERT, DIVERGENCE_FRAG);
    this.pressureProgram = this.createProgram(BASE_VERT, PRESSURE_FRAG);
    this.gradientSubtractProgram = this.createProgram(BASE_VERT, GRADIENT_SUBTRACT_FRAG);
    this.displayProgram = this.createProgram(BASE_VERT, DISPLAY_FRAG);

    this.initQuad();

    // Textura inicial vacía de obstáculos (todo 0 = sin obstáculos)
    const obsTex = gl.createTexture();
    if (!obsTex) throw new Error('No se pudo crear textura de obstáculos.');
    this.obstacleTexture = obsTex;
    gl.bindTexture(gl.TEXTURE_2D, this.obstacleTexture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      1,
      1,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      new Uint8Array([0, 0, 0, 255]),
    );

    this.resizeCanvas();
    this.initFramebuffers();
  }

  private compileShader(type: number, source: string): WebGLShader {
    const shader = this.gl.createShader(type);
    if (!shader) throw new Error('No se pudo crear shader.');
    this.gl.shaderSource(shader, source);
    this.gl.compileShader(shader);
    if (!this.gl.getShaderParameter(shader, this.gl.COMPILE_STATUS)) {
      const info = this.gl.getShaderInfoLog(shader);
      this.gl.deleteShader(shader);
      throw new Error(`Error compilando shader: ${info}`);
    }
    return shader;
  }

  private createProgram(vertSrc: string, fragSrc: string): GLProgram {
    const program = this.gl.createProgram();
    if (!program) throw new Error('No se pudo crear programa WebGL.');
    const vs = this.compileShader(this.gl.VERTEX_SHADER, vertSrc);
    const fs = this.compileShader(this.gl.FRAGMENT_SHADER, fragSrc);
    this.gl.attachShader(program, vs);
    this.gl.attachShader(program, fs);
    this.gl.bindAttribLocation(program, 0, 'aPosition');
    this.gl.linkProgram(program);
    if (!this.gl.getProgramParameter(program, this.gl.LINK_STATUS)) {
      const info = this.gl.getProgramInfoLog(program);
      throw new Error(`Error enlazando programa WebGL: ${info}`);
    }
    this.gl.deleteShader(vs);
    this.gl.deleteShader(fs);

    const uniforms: Record<string, WebGLUniformLocation | null> = {};
    const count = this.gl.getProgramParameter(program, this.gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < count; i++) {
      const info = this.gl.getActiveUniform(program, i);
      if (info) {
        uniforms[info.name] = this.gl.getUniformLocation(program, info.name);
      }
    }

    return {
      program,
      uniforms,
      bind: () => this.gl.useProgram(program),
    };
  }

  private initQuad() {
    const gl = this.gl;
    this.vertexBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vertexBuffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, -1, 1, 1, 1, 1, -1]),
      gl.STATIC_DRAW,
    );
    this.indexBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.indexBuffer);
    gl.bufferData(
      gl.ELEMENT_ARRAY_BUFFER,
      new Uint16Array([0, 1, 2, 0, 2, 3]),
      gl.STATIC_DRAW,
    );
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(0);
  }

  private createFBO(
    w: number,
    h: number,
    internalFormat: number,
    format: number,
    type: number,
    param: number,
  ): FBO {
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0);
    const texture = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, param);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, param);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, internalFormat, w, h, 0, format, type, null);

    const fbo = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);

    return {
      texture,
      fbo,
      width: w,
      height: h,
      texelSizeX: 1 / w,
      texelSizeY: 1 / h,
      attach(id: number) {
        gl.activeTexture(gl.TEXTURE0 + id);
        gl.bindTexture(gl.TEXTURE_2D, texture);
        return id;
      },
    };
  }

  private createDoubleFBO(
    w: number,
    h: number,
    internalFormat: number,
    format: number,
    type: number,
    param: number,
  ): DoubleFBO {
    let fbo1 = this.createFBO(w, h, internalFormat, format, type, param);
    let fbo2 = this.createFBO(w, h, internalFormat, format, type, param);
    return {
      width: w,
      height: h,
      texelSizeX: fbo1.texelSizeX,
      texelSizeY: fbo1.texelSizeY,
      get read() {
        return fbo1;
      },
      set read(v) {
        fbo1 = v;
      },
      get write() {
        return fbo2;
      },
      set write(v) {
        fbo2 = v;
      },
      swap() {
        const temp = fbo1;
        fbo1 = fbo2;
        fbo2 = temp;
      },
    };
  }

  private getResolution(resolution: number) {
    let aspectRatio = this.gl.drawingBufferWidth / Math.max(this.gl.drawingBufferHeight, 1);
    if (aspectRatio < 1) aspectRatio = 1 / aspectRatio;
    const min = Math.round(resolution);
    const max = Math.round(resolution * aspectRatio);
    return this.gl.drawingBufferWidth > this.gl.drawingBufferHeight
      ? { width: max, height: min }
      : { width: min, height: max };
  }

  private deleteFBO(fbo?: FBO) {
    if (!fbo) return;
    this.gl.deleteFramebuffer(fbo.fbo);
    this.gl.deleteTexture(fbo.texture);
  }

  private initFramebuffers() {
    this.deleteFBO(this.dye?.read);
    this.deleteFBO(this.dye?.write);
    this.deleteFBO(this.velocity?.read);
    this.deleteFBO(this.velocity?.write);
    this.deleteFBO(this.divergence);
    this.deleteFBO(this.curlFBO);
    this.deleteFBO(this.pressure?.read);
    this.deleteFBO(this.pressure?.write);

    const simRes = this.getResolution(this.config.simResolution);
    const dyeRes = this.getResolution(this.config.dyeResolution);
    const gl = this.gl;

    gl.disable(gl.BLEND);
    this.dye = this.createDoubleFBO(
      dyeRes.width,
      dyeRes.height,
      this.formatRGBA.internalFormat,
      this.formatRGBA.format,
      this.halfFloatTexType,
      this.filtering,
    );
    this.velocity = this.createDoubleFBO(
      simRes.width,
      simRes.height,
      this.formatRG.internalFormat,
      this.formatRG.format,
      this.halfFloatTexType,
      this.filtering,
    );
    this.divergence = this.createFBO(
      simRes.width,
      simRes.height,
      this.formatR.internalFormat,
      this.formatR.format,
      this.halfFloatTexType,
      gl.NEAREST,
    );
    this.curlFBO = this.createFBO(
      simRes.width,
      simRes.height,
      this.formatR.internalFormat,
      this.formatR.format,
      this.halfFloatTexType,
      gl.NEAREST,
    );
    this.pressure = this.createDoubleFBO(
      simRes.width,
      simRes.height,
      this.formatR.internalFormat,
      this.formatR.format,
      this.halfFloatTexType,
      gl.NEAREST,
    );
  }

  private attachObstacles(unit: number): number {
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, this.obstacleTexture);
    return unit;
  }

  private blit(target: FBO | null, clear = false) {
    const gl = this.gl;
    if (target === null) {
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    } else {
      gl.viewport(0, 0, target.width, target.height);
      gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo);
    }
    if (clear) {
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
    }
    gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0);
  }

  private resizeCanvas(): boolean {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(1, Math.floor(this.canvas.clientWidth * dpr));
    const height = Math.max(1, Math.floor(this.canvas.clientHeight * dpr));
    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width;
      this.canvas.height = height;
      return true;
    }
    return false;
  }

  public setConfig(partial: Partial<FluidSolverConfig>) {
    this.config = { ...this.config, ...partial };
  }

  public setPaused(paused: boolean) {
    this.paused = paused;
    if (!paused) {
      this.lastTime = performance.now();
    }
  }

  public setObstacles(sourceCanvas: HTMLCanvasElement) {
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, this.obstacleTexture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sourceCanvas);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);
  }

  public splat(normX: number, normY: number, dx: number, dy: number, intensity = 1) {
    const gl = this.gl;
    const aspectRatio = this.canvas.width / Math.max(this.canvas.height, 1);
    let radius = this.config.splatRadius / 100;
    if (aspectRatio > 1) radius *= aspectRatio;

    const uvY = 1 - normY;

    gl.disable(gl.BLEND);
    this.splatProgram.bind();
    gl.uniform1i(this.splatProgram.uniforms.uTarget, this.velocity.read.attach(0));
    gl.uniform1i(this.splatProgram.uniforms.uObstacles, this.attachObstacles(2));
    gl.uniform1f(this.splatProgram.uniforms.aspectRatio, aspectRatio);
    gl.uniform2f(this.splatProgram.uniforms.point, normX, uvY);
    gl.uniform3f(this.splatProgram.uniforms.color, dx, dy, 0);
    gl.uniform1f(this.splatProgram.uniforms.radius, radius);
    this.blit(this.velocity.write);
    this.velocity.swap();

    // Tinte blanco suave (escala compatible con brightness de webgl-fluid-enhanced)
    const lum = this.config.brightness * 1.65 * intensity;
    gl.uniform1i(this.splatProgram.uniforms.uTarget, this.dye.read.attach(0));
    gl.uniform3f(this.splatProgram.uniforms.color, lum, lum * 1.01, lum * 1.03);
    this.blit(this.dye.write);
    this.dye.swap();
  }

  private step(dt: number) {
    const gl = this.gl;
    gl.disable(gl.BLEND);

    // 1. Curl
    this.curlProgram.bind();
    gl.uniform2f(this.curlProgram.uniforms.texelSize, this.velocity.texelSizeX, this.velocity.texelSizeY);
    gl.uniform1i(this.curlProgram.uniforms.uVelocity, this.velocity.read.attach(0));
    gl.uniform1i(this.curlProgram.uniforms.uObstacles, this.attachObstacles(2));
    this.blit(this.curlFBO);

    // 2. Vorticity confinement
    this.vorticityProgram.bind();
    gl.uniform2f(this.vorticityProgram.uniforms.texelSize, this.velocity.texelSizeX, this.velocity.texelSizeY);
    gl.uniform1i(this.vorticityProgram.uniforms.uVelocity, this.velocity.read.attach(0));
    gl.uniform1i(this.vorticityProgram.uniforms.uCurl, this.curlFBO.attach(1));
    gl.uniform1i(this.vorticityProgram.uniforms.uObstacles, this.attachObstacles(2));
    gl.uniform1f(this.vorticityProgram.uniforms.curl, this.config.curl);
    gl.uniform1f(this.vorticityProgram.uniforms.dt, dt);
    this.blit(this.velocity.write);
    this.velocity.swap();

    // 3. Divergence (con obstáculos sólidos y bordes abiertos)
    this.divergenceProgram.bind();
    gl.uniform2f(this.divergenceProgram.uniforms.texelSize, this.velocity.texelSizeX, this.velocity.texelSizeY);
    gl.uniform1i(this.divergenceProgram.uniforms.uVelocity, this.velocity.read.attach(0));
    gl.uniform1i(this.divergenceProgram.uniforms.uObstacles, this.attachObstacles(2));
    this.blit(this.divergence);

    // 4. Pressure clear
    this.clearProgram.bind();
    gl.uniform1i(this.clearProgram.uniforms.uTexture, this.pressure.read.attach(0));
    gl.uniform1f(this.clearProgram.uniforms.value, this.config.pressure);
    this.blit(this.pressure.write);
    this.pressure.swap();

    // 5. Pressure Jacobi iterations
    this.pressureProgram.bind();
    gl.uniform2f(this.pressureProgram.uniforms.texelSize, this.velocity.texelSizeX, this.velocity.texelSizeY);
    gl.uniform1i(this.pressureProgram.uniforms.uDivergence, this.divergence.attach(0));
    gl.uniform1i(this.pressureProgram.uniforms.uObstacles, this.attachObstacles(2));
    for (let i = 0; i < this.config.pressureIterations; i++) {
      gl.uniform1i(this.pressureProgram.uniforms.uPressure, this.pressure.read.attach(1));
      this.blit(this.pressure.write);
      this.pressure.swap();
    }

    // 6. Gradient subtract
    this.gradientSubtractProgram.bind();
    gl.uniform2f(this.gradientSubtractProgram.uniforms.texelSize, this.velocity.texelSizeX, this.velocity.texelSizeY);
    gl.uniform1i(this.gradientSubtractProgram.uniforms.uPressure, this.pressure.read.attach(0));
    gl.uniform1i(this.gradientSubtractProgram.uniforms.uVelocity, this.velocity.read.attach(1));
    gl.uniform1i(this.gradientSubtractProgram.uniforms.uObstacles, this.attachObstacles(2));
    this.blit(this.velocity.write);
    this.velocity.swap();

    // 7. Advection velocity
    this.advectionProgram.bind();
    gl.uniform2f(this.advectionProgram.uniforms.texelSize, this.velocity.texelSizeX, this.velocity.texelSizeY);
    const velId = this.velocity.read.attach(0);
    gl.uniform1i(this.advectionProgram.uniforms.uVelocity, velId);
    gl.uniform1i(this.advectionProgram.uniforms.uSource, velId);
    gl.uniform1i(this.advectionProgram.uniforms.uObstacles, this.attachObstacles(2));
    gl.uniform1f(this.advectionProgram.uniforms.dt, dt);
    gl.uniform1f(this.advectionProgram.uniforms.dissipation, this.config.velocityDissipation);
    this.blit(this.velocity.write);
    this.velocity.swap();

    // 8. Advection dye
    gl.uniform1i(this.advectionProgram.uniforms.uVelocity, this.velocity.read.attach(0));
    gl.uniform1i(this.advectionProgram.uniforms.uSource, this.dye.read.attach(1));
    gl.uniform1i(this.advectionProgram.uniforms.uObstacles, this.attachObstacles(2));
    gl.uniform1f(this.advectionProgram.uniforms.dissipation, this.config.densityDissipation);
    this.blit(this.dye.write);
    this.dye.swap();
  }

  private render() {
    const gl = this.gl;
    gl.disable(gl.BLEND);
    this.displayProgram.bind();
    gl.uniform2f(
      this.displayProgram.uniforms.texelSize,
      1 / Math.max(gl.drawingBufferWidth, 1),
      1 / Math.max(gl.drawingBufferHeight, 1),
    );
    gl.uniform1i(this.displayProgram.uniforms.uTexture, this.dye.read.attach(0));
    gl.uniform1i(this.displayProgram.uniforms.uObstacles, this.attachObstacles(2));
    gl.uniform1f(this.displayProgram.uniforms.uShading, this.config.shading ? 1 : 0);
    gl.uniform1f(this.displayProgram.uniforms.uShowObstacles, this.config.showObstacles ? 1 : 0);
    this.blit(null, true);
  }

  private loop = () => {
    if (!this.running) return;
    const now = performance.now();
    const dt = Math.min((now - this.lastTime) / 1000, 0.016666);
    this.lastTime = now;

    if (this.resizeCanvas()) {
      this.initFramebuffers();
    }

    if (!this.paused) {
      this.step(dt);
      this.render();
    }

    this.rafId = window.requestAnimationFrame(this.loop);
  };

  public start() {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    this.rafId = window.requestAnimationFrame(this.loop);
  }

  public stop() {
    this.running = false;
    window.cancelAnimationFrame(this.rafId);
  }

  public destroy() {
    this.stop();
    const gl = this.gl;
    this.deleteFBO(this.dye?.read);
    this.deleteFBO(this.dye?.write);
    this.deleteFBO(this.velocity?.read);
    this.deleteFBO(this.velocity?.write);
    this.deleteFBO(this.divergence);
    this.deleteFBO(this.curlFBO);
    this.deleteFBO(this.pressure?.read);
    this.deleteFBO(this.pressure?.write);
    gl.deleteTexture(this.obstacleTexture);
    if (this.vertexBuffer) gl.deleteBuffer(this.vertexBuffer);
    if (this.indexBuffer) gl.deleteBuffer(this.indexBuffer);
    gl.deleteProgram(this.clearProgram.program);
    gl.deleteProgram(this.splatProgram.program);
    gl.deleteProgram(this.advectionProgram.program);
    gl.deleteProgram(this.curlProgram.program);
    gl.deleteProgram(this.vorticityProgram.program);
    gl.deleteProgram(this.divergenceProgram.program);
    gl.deleteProgram(this.pressureProgram.program);
    gl.deleteProgram(this.gradientSubtractProgram.program);
    gl.deleteProgram(this.displayProgram.program);
  }
}
