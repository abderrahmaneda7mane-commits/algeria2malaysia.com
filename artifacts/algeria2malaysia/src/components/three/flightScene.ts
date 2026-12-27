import {
  AdditiveBlending, AmbientLight, BackSide, BoxGeometry, BufferAttribute, BufferGeometry, CapsuleGeometry, CatmullRomCurve3,
  Color, CylinderGeometry, DirectionalLight, ExtrudeGeometry, Group, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  PerspectiveCamera, PlaneGeometry, Points, RingGeometry, Scene, ShaderMaterial, Shape, SphereGeometry,
  SRGBColorSpace, TextureLoader, TorusGeometry, TubeGeometry, Vector3, WebGLRenderer,
} from "three";
import landDots from "./landDots.json";

/**
 * The home page's 3D journey. It opens on the agency's logo: its ring circles the globe, its drawing is printed on
 * the globe and a graduation cap sits on top. Scrolling fades the logo into the Algiers → Kuala Lumpur route, and
 * caps are thrown in the air on arrival. Plain three.js, one canvas; the logo drawing is the only file it loads.
 */

const ALGIERS = { lat: 36.75, lon: 3.06 };
const KUALA_LUMPUR = { lat: 3.14, lon: 101.69 };
const LIME = new Color("#a3e043");

function onGlobe(lat: number, lon: number, r = 1): Vector3 {
  const phi = (lat * Math.PI) / 180, th = (lon * Math.PI) / 180;
  return new Vector3(Math.cos(phi) * Math.sin(th) * r, Math.sin(phi) * r, Math.cos(phi) * Math.cos(th) * r);
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (a: number, b: number, v: number) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };

function buildRoute() {
  const a = onGlobe(ALGIERS.lat, ALGIERS.lon), b = onGlobe(KUALA_LUMPUR.lat, KUALA_LUMPUR.lon);
  const angle = a.angleTo(b), pts: Vector3[] = [];
  for (let i = 0; i <= 80; i++) {
    const t = i / 80;
    const p = a.clone().multiplyScalar(Math.sin((1 - t) * angle)).addScaledVector(b, Math.sin(t * angle)).divideScalar(Math.sin(angle));
    pts.push(p.normalize().multiplyScalar(1.004 + 0.13 * Math.sin(Math.PI * t) ** 0.8));
  }
  return new CatmullRomCurve3(pts);
}

/** Small airliner built from primitives: nose toward +Z, up +Y. */
function buildPlane() {
  const plane = new Group();
  const white = new MeshStandardMaterial({ color: "#f4f8f2", roughness: 0.35, metalness: 0.15 });
  const green = new MeshStandardMaterial({ color: "#1f8a48", roughness: 0.4, metalness: 0.1 });
  const grey = new MeshStandardMaterial({ color: "#b9c6bd", roughness: 0.4, metalness: 0.4 });

  const body = new Mesh(new CapsuleGeometry(0.15, 1.75, 6, 20), white);
  body.rotation.x = Math.PI / 2;
  plane.add(body);

  // Flat shape drawn as (x = span, y = toward the nose), then laid down
  const slab = (pts: [number, number][], depth: number, mat: MeshStandardMaterial) => {
    const s = new Shape();
    pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
    s.closePath();
    return new Mesh(new ExtrudeGeometry(s, { depth, bevelEnabled: false }), mat);
  };
  for (const side of [1, -1]) {
    const wing = slab([[0.08 * side, 0.34], [1.15 * side, -0.3], [1.15 * side, -0.46], [0.08 * side, -0.16]], 0.03, white);
    wing.rotation.x = Math.PI / 2;
    wing.position.y = -0.03;
    const tip = slab([[1.1 * side, -0.29], [1.2 * side, -0.35], [1.2 * side, -0.49], [1.1 * side, -0.45]], 0.034, green);
    tip.rotation.x = Math.PI / 2;
    tip.position.y = -0.028;
    const tail = slab([[0.04 * side, -0.72], [0.44 * side, -0.98], [0.44 * side, -1.08], [0.04 * side, -0.96]], 0.025, white);
    tail.rotation.x = Math.PI / 2;
    tail.position.y = 0.05;
    const engine = new Mesh(new CapsuleGeometry(0.06, 0.18, 4, 12), grey);
    engine.rotation.x = Math.PI / 2;
    engine.position.set(0.44 * side, -0.12, 0.1);
    plane.add(wing, tip, tail, engine);
  }
  const fin = slab([[0, -0.62], [0.46, -1.0], [0.46, -1.14], [0, -0.98]], 0.03, green);
  fin.rotation.set(Math.PI / 2, 0, 0);
  const finHolder = new Group();
  finHolder.add(fin);
  finHolder.rotation.z = Math.PI / 2;
  finHolder.position.set(0.015, 0.08, 0);
  plane.add(finHolder);
  return plane;
}

/** Graduation cap, 1 unit wide: the emblem of the logo. `tassel` swings. */
function buildCap() {
  const cap = new Group();
  const cloth = new MeshStandardMaterial({ color: "#f4f8f2", roughness: 0.6, metalness: 0 });
  const under = new MeshStandardMaterial({ color: "#cfe0d3", roughness: 0.7, metalness: 0 });
  const lime = new MeshStandardMaterial({ color: LIME, roughness: 0.5, metalness: 0 });
  const board = new Mesh(new BoxGeometry(0.74, 0.035, 0.74), cloth);
  board.position.y = 0.2;
  const crown = new Mesh(new CylinderGeometry(0.25, 0.27, 0.22, 32), under);
  crown.position.y = 0.08;
  const button = new Mesh(new CylinderGeometry(0.03, 0.035, 0.025, 16), lime);
  button.position.y = 0.23;
  const edge = new Vector3(0.34, 0.222, 0.34);
  const cord = new Mesh(new TubeGeometry(new CatmullRomCurve3([new Vector3(0, 0.23, 0), new Vector3(0.17, 0.228, 0.17), edge]), 12, 0.009, 6), lime);
  const tassel = new Group();
  tassel.position.copy(edge);
  const string = new Mesh(new CylinderGeometry(0.009, 0.009, 0.2, 6), lime);
  string.position.y = -0.1;
  const brush = new Mesh(new CylinderGeometry(0.014, 0.036, 0.11, 12), lime);
  brush.position.y = -0.24;
  tassel.add(string, brush);
  cap.add(board, crown, button, cord, tassel);
  return { cap, tassel };
}

export interface FlightHandle {
  setProgress(p: number): void;
  setActive(on: boolean): void;
  dispose(): void;
}

export function createFlight(canvas: HTMLCanvasElement, onReady: () => void): FlightHandle {
  const small = Math.min(window.innerWidth, window.innerHeight) < 640;
  const renderer = new WebGLRenderer({ canvas, antialias: !small, powerPreference: "high-performance" });
  renderer.outputColorSpace = SRGBColorSpace;
  let pixelRatio = Math.min(window.devicePixelRatio || 1, small ? 1.75 : 1.5);
  renderer.setPixelRatio(pixelRatio);

  const scene = new Scene();
  const camera = new PerspectiveCamera(38, 1, 0.02, 30);

  /* ── Animated sky (full-screen shader) ── */
  const skyMat = new ShaderMaterial({
    depthTest: false, depthWrite: false,
    uniforms: { uTime: { value: 0 }, uAspect: { value: 1 }, uDawn: { value: 0 } },
    vertexShader: "varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,1.,1.); }",
    fragmentShader: `
      varying vec2 vUv; uniform float uTime,uAspect,uDawn;
      float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
      float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
        return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      float fbm(vec2 p){ return n(p)*.55+n(p*2.03+7.1)*.28+n(p*4.1+3.7)*.17; }
      void main(){
        vec2 p=vec2(vUv.x*uAspect,vUv.y);
        float t=uTime*.035;
        float f=fbm(p*1.5+vec2(t,-t*.6)+fbm(p*2.1-t)*.9);
        vec3 c=mix(vec3(.006,.045,.032),vec3(.016,.115,.07),smoothstep(.0,1.1,1.-vUv.y+f*.3));
        c+=vec3(.05,.32,.15)*pow(smoothstep(.42,.86,f),2.)*.55;
        c+=vec3(.42,.62,.14)*uDawn*pow(1.-vUv.y,3.)*.38;
        vec2 g=p*70.; vec2 id=floor(g); float s=h(id);
        float star=step(.982,s)*smoothstep(.16,.0,length(fract(g)-.5))*(.6+.4*sin(uTime*(.6+s*2.)+s*40.));
        c+=star*.75*smoothstep(.1,.8,vUv.y)*(1.-uDawn*.6);
        c+=(h(vUv*913.+fract(uTime))-.5)*.012;
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`,
  });
  const sky = new Mesh(new PlaneGeometry(2, 2), skyMat);
  sky.frustumCulled = false;
  sky.renderOrder = -1;
  scene.add(sky);

  /* ── Globe ── */
  const globe = new Mesh(new SphereGeometry(0.995, 64, 48), new MeshStandardMaterial({ color: "#063a28", roughness: 1, metalness: 0 }));
  scene.add(globe);

  const glow = new Mesh(new SphereGeometry(1.13, 64, 48), new ShaderMaterial({
    side: BackSide, transparent: true, depthWrite: false, blending: AdditiveBlending,
    vertexShader: "varying vec3 vN,vP; void main(){ vN=normalize(normalMatrix*normal); vec4 m=modelViewMatrix*vec4(position,1.); vP=m.xyz; gl_Position=projectionMatrix*m; }",
    fragmentShader: "varying vec3 vN,vP; void main(){ float d=max(0.,dot(normalize(vN),normalize(vP))); float a=pow(d*2.05,3.2); gl_FragColor=vec4(vec3(.16,.62,.36),min(a*.42,.3)); }",
  }));
  scene.add(glow);

  const total = landDots.length / 2;
  const pos = new Float32Array(total * 3), heat = new Float32Array(total);
  const algiers = onGlobe(ALGIERS.lat, ALGIERS.lon), kl = onGlobe(KUALA_LUMPUR.lat, KUALA_LUMPUR.lon);
  for (let i = 0; i < total; i++) {
    const v = onGlobe(landDots[i * 2 + 1] / 10, landDots[i * 2] / 10);
    v.toArray(pos, i * 3);
    heat[i] = Math.max(1 - v.distanceTo(algiers) / 0.2, 1 - v.distanceTo(kl) / 0.17, 0);
  }
  const dotsGeo = new BufferGeometry();
  dotsGeo.setAttribute("position", new BufferAttribute(pos, 3));
  dotsGeo.setAttribute("heat", new BufferAttribute(heat, 1));
  const dotsMat = new ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uScale: { value: 1 }, uTime: { value: 0 }, uLogo: { value: 1 } },
    vertexShader: `attribute float heat; varying float vHeat,vFace; uniform float uScale,uTime;
      void main(){ vec4 m=modelViewMatrix*vec4(position,1.); vec3 n=normalize(normalMatrix*position);
        vHeat=heat; vFace=dot(n,normalize(-m.xyz));
        gl_PointSize=uScale*(.0098+heat*.005)/-m.z; gl_Position=projectionMatrix*m; }`,
    fragmentShader: `varying float vHeat,vFace; uniform float uLogo;
      void main(){ float d=length(gl_PointCoord-.5); float a=smoothstep(.5,.36,d)*smoothstep(.0,.35,vFace);
        vec3 c=mix(vec3(.30,.62,.42),vec3(.64,.88,.26),smoothstep(0.,.55,vHeat));
        gl_FragColor=vec4(c,a*(.62+vHeat*.38)*(1.-uLogo*.62)); }`,
  });
  scene.add(new Points(dotsGeo, dotsMat));

  /* ── Route ── */
  const route = buildRoute();
  const TUBE = 220, RADIAL = 6;
  const ahead = new Mesh(new TubeGeometry(route, TUBE, 0.0014, RADIAL), new MeshBasicMaterial({ color: "#dff5c8", transparent: true, opacity: 0.28 }));
  const flownGeo = new TubeGeometry(route, TUBE, 0.0034, RADIAL);
  const flown = new Mesh(flownGeo, new MeshBasicMaterial({ color: LIME }));
  scene.add(ahead, flown);

  /* ── City pulses ── */
  const pulses = [algiers, kl].map((c) => {
    const g = new Group();
    g.position.copy(c).multiplyScalar(1.004);
    g.lookAt(c.clone().multiplyScalar(2));
    const core = new Mesh(new RingGeometry(0, 0.011, 24), new MeshBasicMaterial({ color: LIME }));
    const wave = new Mesh(new RingGeometry(0.9, 1, 48), new MeshBasicMaterial({ color: LIME, transparent: true, depthWrite: false }));
    g.add(core, wave);
    scene.add(g);
    return wave;
  });

  /* ── The logo on the globe ── */
  const HERO_LON = 38;
  const facing = onGlobe(20, HERO_LON);
  const emblem = new Group();
  emblem.lookAt(facing); // +Z toward the opening camera
  scene.add(emblem);
  // The drawing, bent to the surface of the globe
  const LOGO_W = 1.56, LOGO_H = LOGO_W * (515 / 730), LOGO_R = 1.012;
  const print = new PlaneGeometry(LOGO_W, LOGO_H, 48, 34);
  const at = print.attributes.position;
  for (let i = 0; i < at.count; i++) at.setZ(i, Math.sqrt(Math.max(0.02, LOGO_R ** 2 - at.getX(i) ** 2 - at.getY(i) ** 2)));
  const printMat = new MeshBasicMaterial({ transparent: true, depthWrite: false, opacity: 0 });
  const logo = new Mesh(print, printMat);
  logo.visible = false;
  emblem.add(logo);
  let logoIn = 0; // fades in once the file is there
  const texture = new TextureLoader().load("/logo-globe.webp", (t) => {
    t.colorSpace = SRGBColorSpace;
    t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    printMat.map = t;
    printMat.needsUpdate = true;
    logo.visible = true;
  });
  // Its ring, around the globe
  const ringMat = new MeshBasicMaterial({ color: "#f4f8f2", transparent: true });
  const ring = new Mesh(new TorusGeometry(1.115, 0.008, 10, 160), ringMat);
  emblem.add(ring);
  // Its cap, on top of the globe
  const crown = buildCap();
  const capHolder = new Group();
  capHolder.position.set(0.3, 0.965, 0.1);
  capHolder.rotation.set(0.34, 0, -0.26);
  capHolder.add(crown.cap);
  emblem.add(capHolder);

  /* ── Caps thrown on arrival ── */
  const klUp = kl.clone().normalize();
  const klSide = new Vector3(0, 1, 0).cross(klUp).normalize(), klNorth = klUp.clone().cross(klSide);
  const thrown = Array.from({ length: 7 }, (_, i) => {
    const { cap } = buildCap();
    cap.visible = false;
    scene.add(cap);
    const a = (i / 7) * Math.PI * 2;
    return { cap, out: klSide.clone().multiplyScalar(Math.cos(a)).addScaledVector(klNorth, Math.sin(a)), lag: (i * 3) % 7 / 7, spin: i % 2 ? 1 : -1 };
  });

  const plane = buildPlane();
  plane.scale.setScalar(0.062);
  scene.add(plane);

  scene.add(new AmbientLight("#bfe8cc", 0.9));
  const sun = new DirectionalLight("#f4fff6", 2.3);
  scene.add(sun);

  /* ── Camera ── */
  let w = 0, h = 0, wide = true;
  function resize() {
    const cw = canvas.clientWidth, ch = canvas.clientHeight;
    if (!cw || !ch || (cw === w && ch === h)) return;
    w = cw; h = ch; wide = w / h > 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = wide ? 38 : 50;
    skyMat.uniforms.uAspect.value = w / h;
    dotsMat.uniforms.uScale.value = (h * pixelRatio) / (2 * Math.tan((camera.fov * Math.PI) / 360));
  }

  const up = new Vector3(), tangent = new Vector3(), side = new Vector3(), here = new Vector3();
  const camFar = new Vector3(), camNear = new Vector3(), camUp = new Vector3(), look = new Vector3();
  const lookFar = new Vector3(), basis = new Matrix4(), north = new Vector3(0, 1, 0);

  function place(p: number, time: number) {
    // 0 → .1 hero, .1 → .92 flight, .92 → 1 arrival
    const fly = 0.012 + 0.976 * smooth(0.06, 0.93, p);
    const close = smooth(0.03, 0.2, p) * (1 - smooth(0.9, 1, p) * 0.45);

    route.getPointAt(fly, here);
    route.getTangentAt(fly, tangent);
    up.copy(here).normalize();
    side.crossVectors(up, tangent).normalize();
    up.crossVectors(tangent, side).normalize();
    basis.makeBasis(side, up, tangent);
    plane.quaternion.setFromRotationMatrix(basis);
    plane.rotateZ(Math.sin(time * 0.7) * 0.07 + Math.sin(fly * 9) * 0.12);
    plane.position.copy(here).addScaledVector(up, 0.012 + Math.sin(time * 1.3) * 0.0018);
    const s = 0.062 * (1 - 0.25 * (1 - close)) * (1 - smooth(0.965, 1, p) * 0.1);
    plane.scale.setScalar(s);

    // Far view: the whole route on the globe. Near view: over the wing, slightly behind.
    const lon = HERO_LON + Math.sin(time * 0.06) * 4;
    camFar.copy(onGlobe(20, lon, wide ? 4.4 : 5.7));
    lookFar.set(0, 0, 0);
    camNear.copy(here).addScaledVector(up, 0.4).addScaledVector(tangent, -0.52).addScaledVector(side, (wide ? 0.34 : 0.2) * Math.cos(fly * 3.4));
    camera.position.lerpVectors(camFar, camNear, close);
    look.copy(here).addScaledVector(tangent, 0.12);
    look.lerpVectors(lookFar, look, smooth(0, 1, close));
    camUp.copy(north).lerp(up, close).normalize();
    camera.up.copy(camUp);

    // Text sits on the right (Arabic) on wide screens and on top on phones: push the picture the other way.
    if (wide) camera.setViewOffset(w, h, w * (0.225 - close * 0.025), h * -0.02, w, h);
    else camera.setViewOffset(w, h, 0, -h * (0.27 - close * 0.17), w, h);
    camera.lookAt(look);

    // Opening: the logo. It gives way to the route as soon as the flight starts.
    const flight = smooth(0.02, 0.09, p);
    const intro = 1 - smooth(0.015, 0.075, p);
    printMat.opacity = intro * logoIn;
    dotsMat.uniforms.uLogo.value = intro;
    ringMat.opacity = intro;
    emblem.visible = intro > 0.001;
    capHolder.scale.setScalar(0.5 * Math.max(0.001, intro));
    capHolder.position.y = 0.965 + Math.sin(time * 1.1) * 0.012;
    crown.cap.rotation.y = 0.5 + Math.sin(time * 0.5) * 0.16;
    crown.tassel.rotation.z = Math.sin(time * 1.7) * 0.22;
    ahead.visible = flight > 0.01; // hidden, or it would cut lines through the logo
    ahead.material.opacity = 0.28 * flight;
    flown.visible = flight > 0.01;
    plane.scale.multiplyScalar(Math.max(0.001, flight));

    const land = smooth(0.9, 0.985, p);
    thrown.forEach(({ cap, out, lag, spin }) => {
      cap.visible = land > 0.01;
      if (!cap.visible) return;
      const t = (time * 0.3 + lag) % 1; // up and down, like caps thrown at a ceremony
      const height = 0.03 + 0.5 * 4 * t * (1 - t) * 0.6;
      cap.position.copy(kl).addScaledVector(klUp, height).addScaledVector(out, 0.05 + 0.13 * t);
      cap.quaternion.setFromUnitVectors(north, klUp);
      cap.rotateY(time * 1.2 * spin + lag * 6);
      cap.rotateX(Math.sin(time * 1.6 + lag * 9) * 0.7);
      cap.scale.setScalar(0.085 * land * smooth(0, 0.12, t) * (1 - smooth(0.88, 1, t)));
    });

    flownGeo.setDrawRange(0, Math.floor(TUBE * fly) * RADIAL * 6);
    pulses.forEach((wave, i) => {
      const t = (time * 0.45 + i * 0.5) % 1;
      wave.scale.setScalar(0.012 + t * 0.055);
      (wave.material as MeshBasicMaterial).opacity = (1 - t) * 0.8 * flight;
      wave.parent!.visible = flight > 0.01;
    });
    sun.position.copy(camera.position).addScaledVector(side, 1.6).addScaledVector(up, 1.8);
    skyMat.uniforms.uDawn.value = smooth(0.7, 1, p);
  }

  /* ── Loop: only while visible, eases toward the scroll position ── */
  let target = 0, current = 0, active = false, raf = 0, last = 0, time = 0, ready = false, disposed = false;
  let slow = 0;
  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    time += dt;
    current += (target - current) * (1 - Math.exp(-dt * 7));
    // Weak GPU: lower the resolution instead of dropping frames
    slow = dt > 0.03 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 40 && pixelRatio > 1) {
      pixelRatio = Math.max(1, pixelRatio * 0.75);
      renderer.setPixelRatio(pixelRatio);
      w = 0; slow = 0;
    }
    resize();
    if (!w) return;
    skyMat.uniforms.uTime.value = time;
    if (logo.visible) logoIn = Math.min(1, logoIn + dt * 1.6);
    place(current, time);
    renderer.render(scene, camera);
    if (!ready) { ready = true; onReady(); }
  }
  function run() {
    const should = active && !document.hidden && !disposed;
    if (should && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
    if (!should && raf) { cancelAnimationFrame(raf); raf = 0; }
  }
  document.addEventListener("visibilitychange", run);

  return {
    setProgress(p) { target = p; },
    setActive(on) { active = on; run(); },
    dispose() {
      disposed = true;
      run();
      document.removeEventListener("visibilitychange", run);
      scene.traverse((o) => {
        const m = o as Mesh;
        m.geometry?.dispose();
        const mat = m.material;
        (Array.isArray(mat) ? mat : mat ? [mat] : []).forEach((x) => x.dispose());
      });
      texture.dispose();
      renderer.dispose();
    },
  };
}
