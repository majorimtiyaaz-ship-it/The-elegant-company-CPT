// Draws one photo of the finished table with the worn table top laid over it, and swaps
// worn for finished board by board as progress goes from 0 to 1. Plain WebGL, no three.js.

/** View boxes are in photo pixels. A row-major homography maps photo 0..1 to table-top 0..1. */
export interface RestoreShot {
  after: string;
  size: [number, number];
  toTop: number[];
  /** When each of the four boards starts, in board-lengths of scroll, nearest board first. */
  delay: [number, number, number, number];
  start: { cx: number; cy: number; w: number; h: number };
  end: { cx: number; cy: number; w: number; h: number };
}

export const BEFORE = '/images/restore-before.webp';

export const LANDSCAPE: RestoreShot = {
  after: '/images/restore-after.webp',
  size: [1200, 896],
  toTop: [1.868079, 0.567058, -0.405674, -0.006971, 4.148466, -0.985176, -0.10716, 1.373555, 1],
  delay: [0, 1.2, 2.4, 3.6],
  start: { cx: 582, cy: 418, w: 690, h: 384 },
  end: { cx: 597, cy: 560, w: 1240, h: 860 },
};

export const PORTRAIT: RestoreShot = {
  after: '/images/restore-after-m.webp',
  size: [1200, 896],
  toTop: [0.030987, -1.929648, 1.481327, 3.711858, 1.116241, -1.419477, 0.043762, 1.990636, 1],
  // Only the two middle boards fill a phone screen, so the outer ones finish alongside them
  delay: [0, 0, 1.15, 1.15],
  start: { cx: 612, cy: 378, w: 380, h: 500 },
  end: { cx: 600, cy: 700, w: 880, h: 1300 },
};

const VERT = 'attribute vec2 p;varying vec2 s;void main(){s=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';

const FRAG = `
precision highp float;
varying vec2 s;
uniform sampler2D uAfter, uBefore;
uniform vec4 uView;   // left, top, width, height in photo 0..1
uniform mat3 uTop;
uniform float uP;     // 0 worn, 1 finished
uniform vec4 uDelay;  // when each board starts, near edge first
uniform float uSpan;
uniform float uOut;   // 0 close up, 1 pulled back

float hash(vec2 v){return fract(sin(dot(v,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 v){vec2 i=floor(v),f=fract(v);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}

void main(){
  vec2 q = uView.xy + s*uView.zw;
  vec3 base = vec3(.051,.047,.043);
  vec3 done = texture2D(uAfter, clamp(q,0.,1.)).rgb;

  vec3 h = uTop*vec3(q,1.);
  vec2 t = h.xy/h.z;
  float inside = step(0.,t.x)*step(t.x,1.)*step(0.,t.y)*step(t.y,1.);

  // Settle the phone photo's blue cast into a warm, deep black. Pale floor keeps its tone.
  float grey = dot(done,vec3(.3,.59,.11));
  float floorish = smoothstep(.42,.62,grey)*(1.-inside);
  vec3 ebony = mix(vec3(grey), done, .25)*vec3(1.05,1.,.94);
  ebony *= .34+grey*.62;
  done = mix(ebony, mix(vec3(grey),done,.6)*vec3(.86,.82,.76), floorish);

  // As the camera pulls back, melt the photo's edges into the page
  vec2 e = smoothstep(vec2(0.),vec2(.2,.16),q)*smoothstep(vec2(0.),vec2(.2,.3),1.-q);
  done = mix(base, done, mix(1., e.x*e.y, smoothstep(.08,.5,uOut)));
  if(q.x<0.||q.x>1.||q.y<0.||q.y>1.) done = base;

  vec3 col = done;

  if(inside > .5 && uP < 1.){
    vec3 worn = texture2D(uBefore,t).rgb;
    // The table's real board joints
    float b = t.y<.25?3.:t.y<.505?2.:t.y<.75?1.:0.;
    float delay = b>2.5?uDelay.w:b>1.5?uDelay.z:b>.5?uDelay.y:uDelay.x;
    float local = clamp(uP*uSpan - delay, 0., 1.);
    // Strokes follow the grain, back and forth
    float u = mod(b,2.)<.5 ? t.x : 1.-t.x;
    float lum = dot(worn,vec3(.3,.59,.11));
    float streak = noise(vec2(t.x*5.,t.y*150.))*.6 + noise(vec2(t.x*14.,t.y*420.))*.4;
    float d = local*1.5 - .25 - u + (streak-.5)*.17 + (.5-lum)*.08;
    // Just ahead of the finish the oak is sanded clean
    vec3 clean = mix(vec3(.83,.69,.5), worn, .28)*(.72+lum*.5);
    vec3 prep = mix(worn, clean, smoothstep(-.17,-.05,d));
    // Fresh finish catches the light, then settles
    float wet = smoothstep(0.,.03,d)*(1.-smoothstep(.03,.24,d));
    vec3 fin = done + vec3(.34,.27,.17)*wet*(.35+streak*.65);
    float on = local>=1. ? 1. : local<=0. ? 0. : smoothstep(-.012,.018,d);
    col = mix(local<=0.?worn:prep, fin, on);
  }
  gl_FragColor = vec4(col,1.);
}`;

export interface RestoreScene {
  draw: (progress: number, pull: number) => void;
  resize: (w: number, h: number) => void;
  dispose: () => void;
}

const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Could not load ${src}`));
    img.src = src;
  });

export async function createRestoreScene(canvas: HTMLCanvasElement, shot: RestoreShot): Promise<RestoreScene> {
  const [after, before] = await Promise.all([loadImage(shot.after), loadImage(BEFORE)]);
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false });
  if (!gl) throw new Error('WebGL unavailable');

  const compile = (type: number, src: string) => {
    const sh = gl.createShader(type)!;
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh) || 'shader');
    return sh;
  };
  const vs = compile(gl.VERTEX_SHADER, VERT);
  const fs = compile(gl.FRAGMENT_SHADER, FRAG);
  const prog = gl.createProgram()!;
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('program');
  gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

  const textures = [after, before].map((img, unit) => {
    const tex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    return tex;
  });

  const U = (n: string) => gl.getUniformLocation(prog, n);
  const uView = U('uView');
  const uP = U('uP');
  const uOut = U('uOut');
  gl.uniform1i(U('uAfter'), 0);
  gl.uniform1i(U('uBefore'), 1);
  gl.uniform4f(U('uDelay'), ...shot.delay);
  gl.uniform1f(U('uSpan'), Math.max(...shot.delay) + 1);
  const m = shot.toTop;
  gl.uniformMatrix3fv(U('uTop'), false, [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]]);

  let aspect = 1;
  const [pw, ph] = shot.size;

  return {
    draw(progress, pull) {
      const { start: a, end: z } = shot;
      // Close up: stay inside the wood. Pulled back: show the whole table, whatever the screen shape.
      const w0 = Math.min(a.w, a.h * aspect);
      const w1 = Math.max(z.w, z.h * aspect);
      const w = w0 * Math.pow(w1 / w0, pull);
      const h = w / aspect;
      // Tie the move to the zoom so the table does not slide sideways or bob
      const k = w1 === w0 ? pull : (w - w0) / (w1 - w0);
      const cx = a.cx + (z.cx - a.cx) * k;
      const cy = a.cy + (z.cy - a.cy) * k;
      gl.uniform4f(uView, (cx - w / 2) / pw, (cy - h / 2) / ph, w / pw, h / ph);
      gl.uniform1f(uP, progress);
      gl.uniform1f(uOut, pull);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    resize(w, h) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(w * dpr));
      canvas.height = Math.max(1, Math.round(h * dpr));
      aspect = canvas.width / canvas.height;
      gl.viewport(0, 0, canvas.width, canvas.height);
    },
    dispose() {
      textures.forEach((t) => gl.deleteTexture(t));
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    },
  };
}
