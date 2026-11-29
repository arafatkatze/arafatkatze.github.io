/* ============================================================
   The Reading Map: an orbiting 3-D galaxy of highlights
   ------------------------------------------------------------
   Every highlight is a point placed by meaning (sentence embeddings ->
   3-D UMAP, see build_map_data.py). The page draws them on a plain 2-D
   canvas with its own tiny camera: rotate (yaw/pitch), perspective
   projection, depth sort, depth fog. No WebGL or 3-D library needed for
   ~11k points.
   ============================================================ */
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);

  // Three stacked canvases: far stars (2-D), the points (WebGL, one draw call
  // with a depth buffer), then labels / rings on top (2-D, takes the input).
  const canvas = $("map");
  const ctx = canvas.getContext("2d");
  const bgCanvas = $("bg");
  const bgx = bgCanvas.getContext("2d");
  const glCanvas = $("gl");
  let GL = null; // WebGL renderer, or null to fall back to 2-D sprites
  const tip = $("tip");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  let MAP = null; // {clusters, x[], y[], z[], c[], n}
  let HL = null; // highlights payload (for tooltip text)
  let colorOf = []; // cluster id -> color
  let labelOf = []; // cluster id -> display label

  // ---- world (points re-centred on the origin) ----
  let N = 0;
  let PX, PY, PZ; // Float32Array world coords
  let R = 500; // radius that holds ~all points
  let clusterPos = []; // [{x,y,z}] centroids in world coords
  let dust = null; // faint background stars on a far sphere

  // ---- camera ----
  const DEFAULT_YAW = -0.55,
    DEFAULT_PITCH = -0.32;
  const cam = { yaw: DEFAULT_YAW, pitch: DEFAULT_PITCH, dist: 1, tx: 0, ty: 0, tz: 0, panX: 0, panY: 0 };
  let D0 = 1500; // resting camera distance (set from R)
  let fitK = 1; // world -> CSS px at the target plane
  let anim = null; // camera tween
  let spinning = !reduceMotion.matches; // slow auto-orbit
  let spinPaused = false; // user toggle
  let lastInput = 0; // time of last user interaction
  const SPIN_IDLE_MS = 6000;

  // ---- projected (per frame) ----
  let SX, SY, SD, SF; // screen x, y, depth, perspective factor
  let order = null; // draw order (back to front)
  let visible = null; // 1 if in front of the camera

  let dpr = Math.max(1, Math.min(3, window.devicePixelRatio || 1));
  let W = 0,
    H = 0,
    OX = 0, // screen origin of the galaxy (CSS px)
    OY = 0;
  let hoverI = -1,
    selI = -1,
    focusCluster = -1,
    focusPreview = -1;
  let needsDraw = false;
  let lastFrame = 0;
  let sprites = null; // per-cluster shaded-sphere sprites
  let dragging = false;
  let spinTimer = 0;

  // ---------- load ----------
  Promise.resolve()
    .then(() => loadGz("map.json.gz?v=3d1", "map.json?v=3d1"))
    .then((m) => {
      MAP = m;
      colorOf = MAP.clusters.map((c) => c.color);
      labelOf = MAP.clusters.map((c) => titleize(c.label));
      $("countLabel").textContent = MAP.n.toLocaleString();
      setup();
      $("loading").classList.add("done");
    })
    .catch((e) => {
      $("loading").innerHTML = "<p>could not load the map</p>";
      console.error(e);
    });

  // tooltip text loads in parallel; map is interactive before it arrives
  loadGz("../reading-quotes/highlights.json.gz", "../reading-quotes/highlights.json")
    .then((d) => {
      HL = d;
    })
    .catch((e) => console.warn("tooltip text unavailable", e));

  async function loadGz(gzUrl, plainUrl) {
    if (typeof DecompressionStream !== "undefined") {
      try {
        const r = await fetch(gzUrl);
        if (r.ok && r.body) {
          const s = r.body.pipeThrough(new DecompressionStream("gzip"));
          return JSON.parse(await new Response(s).text());
        }
      } catch (e) {
        /* fall through */
      }
    }
    return (await fetch(plainUrl)).json();
  }

  // ---------- setup ----------
  function setup() {
    buildWorld();
    GL = initGL();
    // the legend first: on phones resize() fits the galaxy above it
    buildLegend();
    resize();
    buildSprites();
    // web fonts can change the legend's height once they arrive
    if (document.fonts && document.fonts.ready)
      document.fonts.ready.then(() => {
        resize();
        requestDraw();
      });
    bind();
    cam.dist = D0;
    lastInput = performance.now() - SPIN_IDLE_MS; // start orbiting right away
    syncSpinButton();
    requestDraw();
    setTimeout(() => $("stageHint") && $("stageHint").classList.add("hide"), 6200);
  }

  function buildWorld() {
    N = MAP.n;
    const hasZ = Array.isArray(MAP.z) && MAP.z.length === N;
    let mx = 0,
      my = 0,
      mz = 0;
    for (let i = 0; i < N; i++) {
      mx += MAP.x[i];
      my += MAP.y[i];
      mz += hasZ ? MAP.z[i] : 0;
    }
    mx /= N;
    my /= N;
    mz /= N;
    PX = new Float32Array(N);
    PY = new Float32Array(N);
    PZ = new Float32Array(N);
    const d2 = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      PX[i] = MAP.x[i] - mx;
      PY[i] = MAP.y[i] - my;
      PZ[i] = hasZ ? MAP.z[i] - mz : 0;
      d2[i] = PX[i] * PX[i] + PY[i] * PY[i] + PZ[i] * PZ[i];
    }
    // radius from the 98th percentile so a few outliers don't shrink the view
    const sorted = Float32Array.from(d2).sort();
    R = Math.max(50, Math.sqrt(sorted[Math.floor(N * 0.98)]) * 1.04);
    D0 = R * 3.1;
    clusterPos = MAP.clusters.map((c) => ({ x: c.cx - mx, y: c.cy - my, z: (c.cz != null ? c.cz : mz) - mz }));

    SX = new Float32Array(N);
    SY = new Float32Array(N);
    SD = new Float32Array(N);
    SF = new Float32Array(N);
    visible = new Uint8Array(N);
    order = new Uint32Array(N);
    for (let i = 0; i < N; i++) order[i] = i;

    // background dust: fixed random points on a far shell, rotating with the scene
    const DN = 420;
    dust = { x: new Float32Array(DN), y: new Float32Array(DN), z: new Float32Array(DN), n: DN };
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < DN; i++) {
      const u = rnd() * 2 - 1,
        t = rnd() * Math.PI * 2,
        s = Math.sqrt(1 - u * u),
        rr = R * (2.2 + rnd() * 1.6);
      dust.x[i] = rr * s * Math.cos(t);
      dust.y[i] = rr * u;
      dust.z[i] = rr * s * Math.sin(t);
    }
  }

  function resize() {
    dpr = Math.max(1, Math.min(3, window.devicePixelRatio || 1));
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    for (const cv of [canvas, bgCanvas, glCanvas]) {
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
    }
    if (GL) GL.gl.viewport(0, 0, glCanvas.width, glCanvas.height);
    // fit the sphere of radius R into the stage, leaving room for the banner
    // centre the galaxy in the free space: below the banner and, on phones,
    // above the legend sheet (which spans the bottom of the screen there)
    const mobile = W <= 720;
    const top = Math.min(H * 0.4, $("banner").getBoundingClientRect().bottom);
    let bottom = H;
    if (mobile) {
      const lg = $("legend").getBoundingClientRect();
      if (lg.height) bottom = Math.max(top + 160, lg.top - 8);
    }
    const usableH = bottom - top;
    OX = W / 2;
    OY = top + usableH / 2;
    fitK = (Math.min(W * (mobile ? 1.2 : 0.86), usableH * 1.08) / (2 * R)) * (mobile ? 1.05 : 0.86);
  }

  // Shaded "bead" sprites: a lit highlight top-left, the theme colour, a
  // darker rim. Night sprites add a soft halo so the field glows.
  function buildSprites() {
    const night = document.body.dataset.theme !== "day";
    const S = 64;
    sprites = colorOf.map((col) => {
      const cv = document.createElement("canvas");
      cv.width = cv.height = S;
      const g = cv.getContext("2d");
      const c = S / 2;
      if (night) {
        const halo = g.createRadialGradient(c, c, S * 0.12, c, c, S * 0.5);
        halo.addColorStop(0, hexA(col, 0.45));
        halo.addColorStop(1, hexA(col, 0));
        g.fillStyle = halo;
        g.fillRect(0, 0, S, S);
      }
      const r = S * (night ? 0.2 : 0.36);
      const body = g.createRadialGradient(c - r * 0.4, c - r * 0.45, r * 0.08, c, c, r);
      body.addColorStop(0, mix(col, "#ffffff", 0.7));
      body.addColorStop(0.45, col);
      body.addColorStop(1, mix(col, "#000000", night ? 0.35 : 0.42));
      g.fillStyle = body;
      g.beginPath();
      g.arc(c, c, r, 0, Math.PI * 2);
      g.fill();
      return { cv, r: r / S }; // r: body radius as a fraction of sprite size
    });
  }

  // ---------- camera math ----------
  // world -> camera space: translate by target, yaw about Y, pitch about X.
  function project(x, y, z, out) {
    const cy = Math.cos(cam.yaw),
      sy = Math.sin(cam.yaw),
      cp = Math.cos(cam.pitch),
      sp = Math.sin(cam.pitch);
    x -= cam.tx;
    y -= cam.ty;
    z -= cam.tz;
    const x1 = x * cy + z * sy;
    const z1 = -x * sy + z * cy;
    const y2 = y * cp - z1 * sp;
    const z2 = y * sp + z1 * cp;
    const depth = cam.dist + z2;
    const f = D0 / depth;
    out.x = OX + cam.panX + x1 * f * fitK;
    out.y = OY + cam.panY + y2 * f * fitK;
    out.d = depth;
    out.f = f;
    return out;
  }

  function projectAll(sort) {
    const cy = Math.cos(cam.yaw),
      sy = Math.sin(cam.yaw),
      cp = Math.cos(cam.pitch),
      sp = Math.sin(cam.pitch);
    const ox = OX + cam.panX,
      oy = OY + cam.panY;
    const near = Math.max(8, R * 0.04);
    for (let i = 0; i < N; i++) {
      const x = PX[i] - cam.tx,
        y = PY[i] - cam.ty,
        z = PZ[i] - cam.tz;
      const x1 = x * cy + z * sy;
      const z1 = -x * sy + z * cy;
      const y2 = y * cp - z1 * sp;
      const depth = cam.dist + y * sp + z1 * cp;
      SD[i] = depth;
      if (depth < near) {
        visible[i] = 0;
        continue;
      }
      const f = D0 / depth;
      SF[i] = f;
      SX[i] = ox + x1 * f * fitK;
      SY[i] = oy + y2 * f * fitK;
      visible[i] = SX[i] > -30 && SX[i] < W + 30 && SY[i] > -30 && SY[i] < H + 30 ? 1 : 0;
    }
    // back to front, so nearer beads overlap farther ones (2-D path only;
    // WebGL uses its depth buffer instead)
    if (sort) order.sort((a, b) => SD[b] - SD[a]);
  }

  // ---------- draw loop ----------
  function requestDraw() {
    if (!needsDraw) {
      needsDraw = true;
      requestAnimationFrame(frame);
    }
  }

  function frame(now) {
    needsDraw = false;
    const dt = lastFrame ? Math.min(64, now - lastFrame) : 16;
    lastFrame = now;
    let keepGoing = false;

    if (anim) {
      const t = Math.min(1, (now - anim.start) / anim.dur);
      const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      for (const k in anim.to) cam[k] = anim.from[k] + (anim.to[k] - anim.from[k]) * e;
      if (t >= 1) anim = null;
      keepGoing = true;
    }
    const canSpin = spinning && !spinPaused && !reduceMotion.matches;
    const idleFor = now - lastInput;
    if (canSpin && idleFor > SPIN_IDLE_MS && !dragging && selI < 0 && hoverI < 0) {
      cam.yaw += dt * 0.00009;
      keepGoing = true;
    } else if (canSpin && idleFor <= SPIN_IDLE_MS && !anim) {
      // no busy loop while waiting: check back when the idle window ends
      clearTimeout(spinTimer);
      spinTimer = setTimeout(requestDraw, SPIN_IDLE_MS - idleFor + 20);
    }

    draw();
    if (keepGoing) requestDraw();
    else lastFrame = 0;
  }

  function draw() {
    projectAll(!GL); // screen positions are still needed for picking and rings
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const night = document.body.dataset.theme !== "day";

    drawDust(night);

    const eff = focusCluster >= 0 ? focusCluster : focusPreview;
    // depth range for fog: nearest and farthest a point can be right now
    // fog by distance from the camera: brightest at the nearest point of the
    // cloud (or right in front of the camera once it flies inside)
    const fogStart = Math.max(R * 0.04, cam.dist - R),
      fogEnd = cam.dist + R;
    const baseR = 1.9 * Math.max(0.85, Math.min(2.2, fitK * 1.6));
    const fade = night ? 0.28 : 0.38;
    const C = MAP.c;
    if (GL) {
      drawGL({ night, eff, fogStart, fogEnd, baseR, fade });
    } else
      for (let j = 0; j < N; j++) {
        const i = order[j];
        if (!visible[i]) continue;
        const k = C[i];
        const f = SF[i];
        let a = fade + (1 - fade) * (1 - clamp01((SD[i] - fogStart) / (fogEnd - fogStart)));
        if (eff >= 0 && eff !== k) a *= 0.07;
        const r = pointR(baseR, f);
        const sp = sprites[k];
        const size = (r / sp.r) * 1; // sprite drawn so its body radius equals r
        ctx.globalAlpha = a;
        ctx.drawImage(sp.cv, SX[i] - size / 2, SY[i] - size / 2, size, size);
      }
    ctx.globalAlpha = 1;

    drawLabels(eff, night);
    if (selI >= 0) drawRing(selI, true, baseR);
    if (hoverI >= 0 && hoverI !== selI) drawRing(hoverI, false, baseR);
    ctx.restore();
  }

  const tmp = { x: 0, y: 0, d: 0, f: 0 };
  function drawDust(night) {
    // on its own canvas behind the points, so stars never sit on top of them
    bgx.setTransform(dpr, 0, 0, dpr, 0, 0);
    bgx.clearRect(0, 0, W, H);
    bgx.fillStyle = night ? "#cfd6ff" : "#8a7550";
    for (let i = 0; i < dust.n; i++) {
      project(dust.x[i], dust.y[i], dust.z[i], tmp);
      if (tmp.d < 10 || tmp.x < 0 || tmp.x > W || tmp.y < 0 || tmp.y > H) continue;
      const s = Math.min(2.2, 0.6 + tmp.f * 0.9);
      bgx.globalAlpha = (night ? 0.5 : 0.22) * Math.min(1, tmp.f * 1.4);
      bgx.fillRect(tmp.x, tmp.y, s, s);
    }
    bgx.globalAlpha = 1;
  }

  // ---------- WebGL points ----------
  // The vertex shader repeats the camera maths from project(); the fragment
  // shader draws each point as a lit sphere (lambert + a small specular) and
  // fades it toward the background with distance. Points are opaque and the
  // depth buffer handles overlap, so there is no per-frame sort.
  const VS = `
    attribute vec3 a_pos;
    attribute vec3 a_col;
    attribute float a_cl;
    uniform vec4 u_rot;      // cos yaw, sin yaw, cos pitch, sin pitch
    uniform vec3 u_target;
    uniform vec4 u_cam;      // dist, D0, fitK, near
    uniform vec4 u_view;     // W, H, originX, originY
    uniform vec4 u_size;     // baseR, dpr, fogStart, fogEnd
    uniform vec2 u_fog;      // fade floor, focus cluster (-1 = none)
    varying vec3 v_col;
    varying float v_fog;
    varying float v_dim;
    void main() {
      vec3 p = a_pos - u_target;
      float x1 = p.x * u_rot.x + p.z * u_rot.y;
      float z1 = -p.x * u_rot.y + p.z * u_rot.x;
      float y2 = p.y * u_rot.z - z1 * u_rot.w;
      float depth = u_cam.x + p.y * u_rot.w + z1 * u_rot.z;
      if (depth < u_cam.w) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; return; }
      float f = u_cam.y / depth;
      float sx = u_view.z + x1 * f * u_cam.z;
      float sy = u_view.w + y2 * f * u_cam.z;
      float zn = clamp(depth / (u_cam.x + u_cam.y * 2.0), 0.0, 1.0);
      gl_Position = vec4(sx / u_view.x * 2.0 - 1.0, 1.0 - sy / u_view.y * 2.0, zn * 2.0 - 1.0, 1.0);
      gl_PointSize = min(11.0, u_size.x * pow(f, 0.7)) * 2.0 * u_size.y;
      v_col = a_col;
      v_fog = u_fog.x + (1.0 - u_fog.x) * (1.0 - clamp((depth - u_size.z) / (u_size.w - u_size.z), 0.0, 1.0));
      v_dim = (u_fog.y >= 0.0 && abs(a_cl - u_fog.y) > 0.5) ? 1.0 : 0.0;
    }`;
  const FS = `
    precision mediump float;
    uniform vec3 u_bg;
    varying vec3 v_col;
    varying float v_fog;
    varying float v_dim;
    void main() {
      vec2 q = gl_PointCoord * 2.0 - 1.0;
      float r2 = dot(q, q);
      if (r2 > 1.0) discard;
      vec3 n = vec3(q.x, -q.y, sqrt(1.0 - r2));
      vec3 L = normalize(vec3(-0.45, 0.55, 0.75));
      float lam = max(dot(n, L), 0.0);
      float spec = pow(max(dot(reflect(-L, n), vec3(0.0, 0.0, 1.0)), 0.0), 18.0);
      vec3 c = v_col * (0.38 + 0.72 * lam) + vec3(spec * 0.55);
      float vis = v_fog * (1.0 - 0.93 * v_dim);
      gl_FragColor = vec4(mix(u_bg, c, vis), 1.0);
    }`;

  function initGL() {
    let gl = null;
    try {
      gl = glCanvas.getContext("webgl", { antialias: true, alpha: true, premultipliedAlpha: false });
    } catch (e) {
      gl = null;
    }
    if (!gl) return null;
    const sh = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    };
    try {
      const prog = gl.createProgram();
      gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS));
      gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
      gl.useProgram(prog);
      // interleaved: x y z r g b cluster
      const buf = new Float32Array(N * 7);
      const rgb = colorOf.map((h) => hexRgb(h).map((v) => v / 255));
      for (let i = 0; i < N; i++) {
        const o = i * 7,
          col = rgb[MAP.c[i]];
        buf[o] = PX[i];
        buf[o + 1] = PY[i];
        buf[o + 2] = PZ[i];
        buf[o + 3] = col[0];
        buf[o + 4] = col[1];
        buf[o + 5] = col[2];
        buf[o + 6] = MAP.c[i];
      }
      const vbo = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
      gl.bufferData(gl.ARRAY_BUFFER, buf, gl.STATIC_DRAW);
      const attr = (name, size, off) => {
        const loc = gl.getAttribLocation(prog, name);
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 28, off * 4);
      };
      attr("a_pos", 3, 0);
      attr("a_col", 3, 3);
      attr("a_cl", 1, 6);
      const u = {};
      for (const n of ["u_rot", "u_target", "u_cam", "u_view", "u_size", "u_fog", "u_bg"]) u[n] = gl.getUniformLocation(prog, n);
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
      glCanvas.addEventListener("webglcontextlost", (e) => {
        e.preventDefault();
        GL = null; // fall back to the 2-D sprites
        requestDraw();
      });
      return { gl, u };
    } catch (e) {
      console.warn("WebGL unavailable, drawing in 2-D", e);
      return null;
    }
  }

  function drawGL(o) {
    const { gl, u } = GL;
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform4f(u.u_rot, Math.cos(cam.yaw), Math.sin(cam.yaw), Math.cos(cam.pitch), Math.sin(cam.pitch));
    gl.uniform3f(u.u_target, cam.tx, cam.ty, cam.tz);
    gl.uniform4f(u.u_cam, cam.dist, D0, fitK, Math.max(8, R * 0.04));
    gl.uniform4f(u.u_view, W, H, OX + cam.panX, OY + cam.panY);
    gl.uniform4f(u.u_size, o.baseR, dpr, o.fogStart, o.fogEnd);
    gl.uniform2f(u.u_fog, o.fade, o.eff);
    const bg = hexRgb(o.night ? "#0c0d18" : "#f1e8d6").map((v) => v / 255);
    gl.uniform3f(u.u_bg, bg[0], bg[1], bg[2]);
    gl.drawArrays(gl.POINTS, 0, N);
  }

  function drawLabels(eff, night) {
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const items = MAP.clusters.map((cl, k) => {
      const p = clusterPos[k];
      const o = project(p.x, p.y, p.z, { x: 0, y: 0, d: 0, f: 0 });
      return { k, cl, x: o.x, y: o.y, d: o.d, f: o.f };
    });
    // nearest first, so labels in front win collisions
    items.sort((a, b) => a.d - b.d);
    const placed = [];
    for (const it of items) {
      const { k, cl } = it;
      if (eff >= 0 && eff !== k) continue;
      if (it.d < R * 0.1 || it.x < -60 || it.x > W + 60 || it.y < -30 || it.y > H + 30) continue;
      const size = Math.max(12, Math.min(30, (11 + Math.log2(cl.count) - 6) * Math.pow(it.f, 0.8)));
      ctx.font = `600 ${size}px "Fraunces", Georgia, serif`;
      const txt = labelOf[k];
      const w = ctx.measureText(txt).width + 12,
        h = size + 8;
      const box = { x: it.x - w / 2, y: it.y - h / 2, w, h };
      let clash = false;
      if (eff < 0) {
        for (const p of placed) {
          if (box.x < p.x + p.w && box.x + box.w > p.x && box.y < p.y + p.h && box.y + box.h > p.y) {
            clash = true;
            break;
          }
        }
      }
      if (clash) continue;
      placed.push(box);
      ctx.globalAlpha = Math.max(0.55, Math.min(1, it.f));
      ctx.lineWidth = 4;
      ctx.lineJoin = "round";
      ctx.strokeStyle = night ? "rgba(8,10,18,0.92)" : "rgba(246,240,226,0.94)";
      ctx.strokeText(txt, it.x, it.y);
      ctx.fillStyle = night ? colorOf[k] : mix(colorOf[k], "#000000", 0.52);
      ctx.fillText(txt, it.x, it.y);
    }
    ctx.globalAlpha = 1;
  }

  function drawRing(i, selected, baseR) {
    if (!visible[i] && SD[i] < 8) return;
    const sx = SX[i],
      sy = SY[i];
    const r = pointR(baseR, SF[i]);
    ctx.beginPath();
    ctx.arc(sx, sy, r + (selected ? 6 : 4), 0, 6.2832);
    ctx.lineWidth = selected ? 2.5 : 1.8;
    ctx.strokeStyle = document.body.dataset.theme === "day" ? mix(colorOf[MAP.c[i]], "#000000", 0.3) : colorOf[MAP.c[i]];
    ctx.globalAlpha = 1;
    ctx.stroke();
    const sp = sprites[MAP.c[i]];
    const size = (r * 1.25) / sp.r;
    ctx.drawImage(sp.cv, sx - size / 2, sy - size / 2, size, size);
  }

  // points grow with nearness, but gently (real 1/d growth swamps the view
  // once the camera is inside the cloud); keep in step with the vertex shader
  function pointR(baseR, f) {
    return Math.min(11, baseR * Math.pow(f, 0.7));
  }

  // ---------- picking ----------
  function pointAt(sx, sy) {
    // nearest projected point within a radius; ties go to the nearer one
    let best = -1,
      bestScore = Infinity;
    const lim = 13 * 13;
    const eff = focusCluster;
    for (let i = 0; i < N; i++) {
      if (!visible[i]) continue;
      if (eff >= 0 && MAP.c[i] !== eff) continue;
      const dx = SX[i] - sx,
        dy = SY[i] - sy;
      const d = dx * dx + dy * dy;
      if (d > lim) continue;
      const score = d + SD[i] * 0.002;
      if (score < bestScore) {
        bestScore = score;
        best = i;
      }
    }
    return best;
  }

  // ---------- tooltip ----------
  function showTip(i, clientX, clientY) {
    if (i < 0) {
      tip.hidden = true;
      return;
    }
    if (!HL) return; // text not loaded yet
    const h = HL.highlights[i];
    const b = HL.books[h[1]];
    const author = HL.authors[b[1]] || "";
    $("tipQuote").textContent = truncate(h[0], 320);
    $("tipBook").textContent = b[0];
    $("tipAuthor").textContent = author;
    $("tipTheme").textContent = labelOf[MAP.c[i]];
    tip.style.setProperty("--tip-color", colorOf[MAP.c[i]]);
    tip.hidden = false;
    positionTip(clientX, clientY);
  }
  function positionTip(clientX, clientY) {
    if (tip.hidden) return;
    if (window.innerWidth <= 720) return; // bottom sheet on mobile
    const rect = tip.getBoundingClientRect();
    let x = clientX + 16,
      y = clientY + 16;
    if (x + rect.width > window.innerWidth - 8) x = clientX - rect.width - 16;
    if (y + rect.height > window.innerHeight - 8) y = clientY - rect.height - 16;
    tip.style.left = Math.max(8, x) + "px";
    tip.style.top = Math.max(8, y) + "px";
  }

  // ---------- camera moves ----------
  function touch() {
    lastInput = performance.now();
    anim = null;
    requestDraw();
  }
  function flyTo(to, dur) {
    if (reduceMotion.matches) {
      Object.assign(cam, to);
      requestDraw();
      return;
    }
    const from = {};
    for (const k in to) from[k] = cam[k];
    anim = { from, to, start: performance.now(), dur: dur || 900 };
    requestDraw();
  }
  function resetView() {
    focusCluster = -1;
    selI = -1;
    hoverI = -1;
    tip.hidden = true;
    syncLegend();
    lastInput = performance.now();
    flyTo({ yaw: nearestAngle(cam.yaw, DEFAULT_YAW), pitch: DEFAULT_PITCH, dist: D0, tx: 0, ty: 0, tz: 0, panX: 0, panY: 0 }, 1000);
  }
  function flyToCluster(k) {
    const p = clusterPos[k];
    lastInput = performance.now();
    flyTo({ tx: p.x, ty: p.y, tz: p.z, dist: D0 * 0.62, panX: 0, panY: 0 }, 1000);
  }
  function zoomBy(factor) {
    lastInput = performance.now();
    const to = clampDist(cam.dist / factor);
    if (reduceMotion.matches) {
      cam.dist = to;
      requestDraw();
    } else flyTo({ dist: to }, 260);
  }
  function clampDist(d) {
    return Math.max(R * 0.35, Math.min(D0 * 2.6, d));
  }
  function nearestAngle(from, target) {
    const tau = Math.PI * 2;
    return target + Math.round((from - target) / tau) * tau;
  }

  // ---------- interaction ----------
  function bind() {
    window.addEventListener("resize", () => {
      resize();
      requestDraw();
    });
    reduceMotion.addEventListener &&
      reduceMotion.addEventListener("change", () => {
        syncSpinButton();
        requestDraw();
      });

    // hover (mouse only)
    canvas.addEventListener("mousemove", (e) => {
      if (dragging) return;
      const i = pointAt(e.clientX, e.clientY - canvas.getBoundingClientRect().top);
      if (i !== hoverI) {
        hoverI = i;
        requestDraw();
      }
      if (i >= 0) {
        showTip(i, e.clientX, e.clientY);
        canvas.style.cursor = "pointer";
      } else {
        if (selI < 0) tip.hidden = true;
        canvas.style.cursor = "grab";
      }
    });
    canvas.addEventListener("mouseleave", () => {
      if (selI < 0) {
        hoverI = -1;
        tip.hidden = true;
        requestDraw();
      }
    });

    // wheel: dolly the camera toward the target
    canvas.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        touch();
        cam.dist = clampDist(cam.dist * Math.pow(1.0015, e.deltaY));
      },
      { passive: false }
    );
    canvas.addEventListener("contextmenu", (e) => e.preventDefault());

    // pointer: one finger / left drag rotates; shift or right drag pans;
    // two fingers pinch to dolly and drag to pan; a tap selects.
    const pts = new Map();
    let last = null,
      pinchDist = 0,
      lastMid = null,
      moved = 0,
      panMode = false;
    canvas.addEventListener("pointerdown", (e) => {
      canvas.setPointerCapture(e.pointerId);
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      last = { x: e.clientX, y: e.clientY };
      moved = 0;
      panMode = e.shiftKey || e.button === 2;
      dragging = true;
      canvas.classList.add("grabbing");
      if (pts.size === 2) {
        pinchDist = twoDist(pts);
        lastMid = twoMid(pts);
      }
      touch();
    });
    canvas.addEventListener("pointermove", (e) => {
      if (!pts.has(e.pointerId)) return;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 2) {
        const d = twoDist(pts),
          mid = twoMid(pts);
        if (pinchDist > 0) cam.dist = clampDist(cam.dist * (pinchDist / d));
        if (lastMid) {
          cam.panX += mid.x - lastMid.x;
          cam.panY += mid.y - lastMid.y;
        }
        pinchDist = d;
        lastMid = mid;
        moved += 10;
      } else if (last) {
        const dx = e.clientX - last.x,
          dy = e.clientY - last.y;
        moved += Math.abs(dx) + Math.abs(dy);
        if (panMode) {
          cam.panX += dx;
          cam.panY += dy;
        } else {
          cam.yaw += dx * 0.0062;
          cam.pitch = Math.max(-1.45, Math.min(1.45, cam.pitch + dy * 0.0062));
        }
        if (moved > 6 && !tip.hidden && selI < 0) tip.hidden = true;
      }
      last = { x: e.clientX, y: e.clientY };
      touch();
    });
    const up = (e) => {
      if (pts.size === 1 && moved < 6) {
        const top = canvas.getBoundingClientRect().top;
        const i = pointAt(e.clientX, e.clientY - top);
        selI = i;
        hoverI = i;
        if (i >= 0) showTip(i, e.clientX, e.clientY);
        else tip.hidden = true;
      }
      pts.delete(e.pointerId);
      if (pts.size < 2) {
        pinchDist = 0;
        lastMid = null;
      }
      if (pts.size === 1) last = [...pts.values()][0];
      if (pts.size === 0) {
        dragging = false;
        last = null;
        canvas.classList.remove("grabbing");
      }
      touch();
    };
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", up);

    // keyboard: arrows orbit, +/- dolly, 0 resets, space toggles the spin
    canvas.addEventListener("keydown", (e) => {
      const step = 0.12;
      if (e.key === "ArrowLeft") cam.yaw -= step;
      else if (e.key === "ArrowRight") cam.yaw += step;
      else if (e.key === "ArrowUp") cam.pitch = Math.max(-1.45, cam.pitch - step);
      else if (e.key === "ArrowDown") cam.pitch = Math.min(1.45, cam.pitch + step);
      else if (e.key === "+" || e.key === "=") return zoomBy(1.3), e.preventDefault();
      else if (e.key === "-" || e.key === "_") return zoomBy(1 / 1.3), e.preventDefault();
      else if (e.key === "0") return resetView(), e.preventDefault();
      else if (e.key === " ") return toggleSpin(), e.preventDefault();
      else if (e.key === "Escape") {
        selI = hoverI = -1;
        tip.hidden = true;
      } else return;
      e.preventDefault();
      touch();
    });

    $("zoomIn").addEventListener("click", () => zoomBy(1.4));
    $("zoomOut").addEventListener("click", () => zoomBy(1 / 1.4));
    $("reset").addEventListener("click", resetView);
    $("spin").addEventListener("click", toggleSpin);
    $("themeToggle").addEventListener("click", toggleTheme);
    $("legendToggle").addEventListener("click", () => {
      const l = $("legend");
      l.classList.toggle("collapsed");
      $("legendToggle").textContent = l.classList.contains("collapsed") ? "+" : "–";
      resize(); // the free space changed (phones)
      requestDraw();
    });
    restoreTheme();
  }

  function toggleSpin() {
    spinPaused = !spinPaused;
    lastInput = performance.now() - SPIN_IDLE_MS; // resume (or stop) immediately
    syncSpinButton();
    requestDraw();
  }
  function syncSpinButton() {
    const b = $("spin");
    if (!b) return;
    const on = !spinPaused && !reduceMotion.matches;
    b.setAttribute("aria-pressed", on ? "true" : "false");
    b.title = on ? "Pause the slow orbit" : "Resume the slow orbit";
    b.textContent = on ? "‖" : "⟳";
  }

  function twoDist(pts) {
    const a = [...pts.values()];
    return Math.max(1, Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y));
  }
  function twoMid(pts) {
    const a = [...pts.values()];
    return { x: (a[0].x + a[1].x) / 2, y: (a[0].y + a[1].y) / 2 };
  }

  // ---------- legend ----------
  function buildLegend() {
    const body = $("legendBody");
    body.innerHTML = "";
    MAP.clusters
      .slice()
      .sort((a, b) => b.count - a.count)
      .forEach((cl) => {
        const item = document.createElement("button");
        item.type = "button";
        item.className = "legend-item";
        item.dataset.cluster = cl.id;
        item.innerHTML =
          `<span class="legend-dot" style="background:${cl.color};color:${cl.color}"></span>` +
          `<span class="legend-label">${escapeHTML(titleize(cl.label))}</span>` +
          `<span class="legend-count">${cl.count}</span>`;
        item.addEventListener("mouseenter", () => {
          if (focusCluster < 0) {
            focusPreview = cl.id;
            requestDraw();
          }
        });
        item.addEventListener("mouseleave", () => {
          if (focusCluster < 0) {
            focusPreview = -1;
            requestDraw();
          }
        });
        item.addEventListener("click", () => {
          const on = focusCluster !== cl.id;
          focusCluster = on ? cl.id : -1;
          focusPreview = -1;
          selI = -1;
          hoverI = -1;
          tip.hidden = true;
          syncLegend();
          if (on) flyToCluster(cl.id);
          else flyTo({ tx: 0, ty: 0, tz: 0, dist: D0 }, 900);
        });
        body.appendChild(item);
      });
  }
  function syncLegend() {
    $("legendBody")
      .querySelectorAll(".legend-item")
      .forEach((el) => {
        const id = +el.dataset.cluster;
        el.classList.toggle("active", focusCluster === id);
        el.classList.toggle("dim", focusCluster >= 0 && focusCluster !== id);
        el.setAttribute("aria-pressed", focusCluster === id ? "true" : "false");
      });
  }

  // ---------- theme ----------
  function toggleTheme() {
    const day = document.body.dataset.theme === "day";
    document.body.dataset.theme = day ? "night" : "day";
    $("themeToggle").textContent = day ? "☀" : "☾";
    try {
      localStorage.setItem("rm-theme", document.body.dataset.theme);
    } catch (e) {}
    buildSprites();
    requestDraw();
  }
  function restoreTheme() {
    try {
      const t = localStorage.getItem("rm-theme");
      if (t && t !== document.body.dataset.theme) {
        document.body.dataset.theme = t;
        buildSprites();
      }
    } catch (e) {}
    $("themeToggle").textContent = document.body.dataset.theme === "day" ? "☾" : "☀";
  }

  // ---------- utils ----------
  function clamp01(v) {
    return v < 0 ? 0 : v > 1 ? 1 : v;
  }
  function hexRgb(h) {
    const n = parseInt(h.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function hexA(h, a) {
    const [r, g, b] = hexRgb(h);
    return `rgba(${r},${g},${b},${a})`;
  }
  function mix(h1, h2, t) {
    const a = hexRgb(h1),
      b = hexRgb(h2);
    const c = a.map((v, i) => Math.round(v + (b[i] - v) * t));
    return "#" + c.map((v) => v.toString(16).padStart(2, "0")).join("");
  }
  function titleize(s) {
    return String(s || "")
      .split(" · ")
      .map((w) => w.replace(/\b([a-z])/g, (m, c) => c.toUpperCase()))
      .join(" · ");
  }
  function truncate(s, n) {
    return s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s;
  }
  function escapeHTML(s) {
    return String(s).replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[m]);
  }
})();
