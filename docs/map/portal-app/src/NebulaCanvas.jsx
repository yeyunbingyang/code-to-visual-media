import React, { useEffect, useRef } from "react";

const BG_VERT = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const BG_FRAG = `
  precision highp float;
  varying vec2 vUv;
  uniform float uTime;
  uniform vec2 uCoreUv;
  uniform vec2 uMouse;
  uniform float uDark;
  uniform float uDim;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = rot * p * 2.04;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 uv = vUv;
    vec2 p = uv * 2.5 + vec2(uTime * 0.03, -uTime * 0.018) + uMouse * 0.06;
    float q = fbm(p);
    float r = fbm(p + vec2(q * 1.35, -q * 1.1) + vec2(uTime * 0.018, 0.0));

    float distCore = length((uv - uCoreUv) * vec2(1.65, 1.0));
    float coreAura = exp(-distCore * 3.0) * (0.76 + 0.24 * r);
    float innerFlare = exp(-distCore * 7.8) * (0.85 + 0.15 * q);
    float wingLeft = exp(-length((uv - (uCoreUv + vec2(-0.18, 0.02))) * vec2(2.2, 1.4)) * 2.6) * q;
    float wingRight = exp(-length((uv - (uCoreUv + vec2(0.20, -0.02))) * vec2(2.2, 1.4)) * 2.6) * r;

    if (uDark > 0.5) {
      vec3 base = vec3(0.014, 0.022, 0.039);
      vec3 deepSapphire = vec3(0.06, 0.25, 0.62) * coreAura * 0.44;
      vec3 electricCyan = vec3(0.22, 0.72, 0.98) * innerFlare * 0.46;
      vec3 wingGlow = vec3(0.14, 0.46, 0.86) * (wingLeft + wingRight) * 0.24;
      vec3 nebulaMist = vec3(0.04, 0.10, 0.20) * r * 0.28;
      vec3 col = base + nebulaMist + deepSapphire + electricCyan + wingGlow;
      col *= mix(1.0, 0.36, uDim);
      gl_FragColor = vec4(col, 1.0);
    } else {
      vec3 base = vec3(0.953, 0.933, 0.890);
      vec3 blueTint = vec3(0.12, 0.42, 0.58) * coreAura * 0.12;
      vec3 col = base - vec3(0.018) * r + blueTint * 0.28;
      gl_FragColor = vec4(col, 1.0);
    }
  }
`;

const PARTICLE_VERT = `
  attribute float aSize;
  attribute float aPhase;
  attribute vec3 aColor;
  varying vec3 vColor;
  varying float vAlpha;
  uniform float uTime;
  uniform float uPixelRatio;

  void main() {
    vColor = aColor;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    float pulse = 0.62 + 0.38 * sin(uTime * 2.4 + aPhase);
    vAlpha = pulse;
    gl_PointSize = aSize * uPixelRatio * (270.0 / max(1.0, -mvPos.z));
    gl_Position = projectionMatrix * mvPos;
  }
`;

const PARTICLE_FRAG = `
  precision highp float;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    float d = length(gl_PointCoord - vec2(0.5));
    if (d > 0.5) discard;
    float core = exp(-d * d * 18.0);
    float halo = pow(1.0 - d * 2.0, 2.0) * 0.62;
    gl_FragColor = vec4(vColor, (core + halo) * vAlpha * 0.95);
  }
`;

function organicDisplace(geo, amp, freq, phase) {
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const len = Math.hypot(x, y, z) || 1;
    const nx = x / len;
    const ny = y / len;
    const nz = z / len;
    const n1 = Math.sin(nx * freq + phase) * Math.cos(ny * freq * 1.15 - phase * 0.7) * Math.sin(nz * freq * 0.9 + phase * 1.3);
    const n2 = Math.cos((nx + ny) * freq * 1.8 - phase) * 0.45;
    const n3 = Math.sin((ny - nz) * freq * 2.6 + phase * 0.5) * 0.25;
    const scale = 1 + (n1 + n2 + n3) * amp;
    pos.setXYZ(i, x * scale, y * scale, z * scale);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function buildJellyfishMesh(THREE, accentHex) {
  const group = new THREE.Group();
  const domeGeo = new THREE.SphereGeometry(0.56, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.56);
  organicDisplace(domeGeo, 0.14, 3.6, accentHex * 0.001);

  const domeWire = new THREE.LineSegments(
    new THREE.WireframeGeometry(domeGeo),
    new THREE.LineBasicMaterial({ color: accentHex, transparent: true, opacity: 0.42 })
  );
  group.add(domeWire);

  // Inner bioluminescent points inside jellyfish dome
  const pCount = 46;
  const pPos = new Float32Array(pCount * 3);
  const pCol = new Float32Array(pCount * 3);
  const pSize = new Float32Array(pCount);
  const pPhase = new Float32Array(pCount);
  const c1 = new THREE.Color(accentHex);
  const c2 = new THREE.Color(0xe0f6ff);
  for (let i = 0; i < pCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.5;
    const r = 0.2 + Math.random() * 0.38;
    pPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    pPos[i * 3 + 1] = r * Math.cos(phi) - 0.06;
    pPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    const c = i % 3 === 0 ? c2 : c1;
    pCol[i * 3] = c.r;
    pCol[i * 3 + 1] = c.g;
    pCol[i * 3 + 2] = c.b;
    pSize[i] = 0.07 + Math.random() * 0.09;
    pPhase[i] = Math.random() * Math.PI * 2;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
  pGeo.setAttribute("aColor", new THREE.BufferAttribute(pCol, 3));
  pGeo.setAttribute("aSize", new THREE.BufferAttribute(pSize, 1));
  pGeo.setAttribute("aPhase", new THREE.BufferAttribute(pPhase, 1));

  // Delicate drifting tentacles
  const tentMat = new THREE.LineBasicMaterial({ color: accentHex, transparent: true, opacity: 0.34 });
  for (let t = 0; t < 7; t++) {
    const ang = (t / 7) * Math.PI * 2;
    const pts = [];
    const baseR = 0.26 + (t % 2) * 0.14;
    for (let s = 0; s <= 6; s++) {
      const f = s / 6;
      pts.push(
        new THREE.Vector3(
          Math.cos(ang) * baseR * (1 - f * 0.25) + Math.sin(f * 4 + t) * 0.08,
          -0.02 - f * 0.78,
          Math.sin(ang) * baseR * (1 - f * 0.25) + Math.cos(f * 3 + t) * 0.08
        )
      );
    }
    const lineGeo = new THREE.BufferGeometry().setFromPoints(pts);
    group.add(new THREE.Line(lineGeo, tentMat));
  }

  return { group, pGeo };
}

export default function NebulaCanvas({ mode, theme, onCorePointChange }) {
  const canvasRef = useRef(null);
  const stateRef = useRef({
    mode,
    theme,
    onCorePointChange,
    targetCoreX: -4.2,
    currentCoreX: -4.2,
    targetScale: 0.68,
    currentScale: 0.68,
    targetDim: 0,
    currentDim: 0,
    mouseX: 0,
    mouseY: 0
  });

  stateRef.current.mode = mode;
  stateRef.current.theme = theme;
  stateRef.current.onCorePointChange = onCorePointChange;

  useEffect(() => {
    const canvas = canvasRef.current;
    const THREE = window.THREE;
    if (!canvas || !THREE) return undefined;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: false,
        antialias: true,
        powerPreference: "high-performance"
      });
    } catch {
      return undefined;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);

    // 1. Deep-Blue Cosmic Nebula Shader Backdrop
    const bgScene = new THREE.Scene();
    const bgCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const bgUniforms = {
      uTime: { value: 0 },
      uCoreUv: { value: new THREE.Vector2(0.11, 0.5) },
      uMouse: { value: new THREE.Vector2(0, 0) },
      uDark: { value: stateRef.current.theme === "dark" ? 1.0 : 0.0 },
      uDim: { value: 0.0 }
    };
    const bgMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        vertexShader: BG_VERT,
        fragmentShader: BG_FRAG,
        uniforms: bgUniforms,
        depthWrite: false,
        depthTest: false
      })
    );
    bgScene.add(bgMesh);

    // 2. Foreground 3D Organic Neural Core Scene
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(44, 16 / 9, 0.1, 100);
    camera.position.set(0, 0, 11.5);

    const root = new THREE.Group();
    scene.add(root);

    // Layer A: Outer Crumpled Dark-Crystal Organic Shell (sculpted, NOT a regular sphere!)
    const outerGeo = organicDisplace(new THREE.IcosahedronGeometry(2.08, 2), 0.28, 3.1, 0.7);
    const outerFacetMat = new THREE.MeshBasicMaterial({
      color: 0x0b1626,
      transparent: true,
      opacity: 0.26,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const outerFacet = new THREE.Mesh(outerGeo, outerFacetMat);
    root.add(outerFacet);

    const outerWireMat = new THREE.LineBasicMaterial({
      color: 0x3b6ea5,
      transparent: true,
      opacity: 0.44
    });
    const outerWire = new THREE.LineSegments(new THREE.WireframeGeometry(outerGeo), outerWireMat);
    root.add(outerWire);

    // Layer B: Inner Hollow Crumpled Bioluminescent Lattice + Electric-Blue Energy Fissures
    const innerGeo = organicDisplace(new THREE.IcosahedronGeometry(1.12, 2), 0.34, 4.2, 2.1);
    const innerFacetMat = new THREE.MeshBasicMaterial({
      color: 0x071324,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const innerFacet = new THREE.Mesh(innerGeo, innerFacetMat);
    root.add(innerFacet);

    const innerWireMat = new THREE.LineBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.62
    });
    const innerWire = new THREE.LineSegments(new THREE.WireframeGeometry(innerGeo), innerWireMat);
    root.add(innerWire);

    // Electric-Blue Synaptic Fissure Arcs inside the core
    const fissureGroup = new THREE.Group();
    const fissureMat = new THREE.LineBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending
    });
    for (let f = 0; f < 16; f++) {
      const a0 = (f / 16) * Math.PI * 2;
      const b0 = (Math.random() - 0.5) * Math.PI;
      const pts = [];
      for (let s = 0; s <= 5; s++) {
        const r = 0.22 + (s / 5) * 1.05;
        const jitter = 0.16;
        pts.push(
          new THREE.Vector3(
            Math.cos(a0 + s * 0.22) * Math.cos(b0) * r + (Math.random() - 0.5) * jitter,
            Math.sin(b0 + s * 0.18) * r + (Math.random() - 0.5) * jitter,
            Math.sin(a0 + s * 0.22) * Math.cos(b0) * r + (Math.random() - 0.5) * jitter
          )
        );
      }
      fissureGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), fissureMat));
    }
    root.add(fissureGroup);

    // Layer C: Flanking Bokeh Neural Constellations + Inner Micro-Embers + Deep Space Stars
    const starUniforms = {
      uTime: { value: 0 },
      uPixelRatio: { value: dpr }
    };
    const starMat = new THREE.ShaderMaterial({
      vertexShader: PARTICLE_VERT,
      fragmentShader: PARTICLE_FRAG,
      uniforms: starUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });

    const pCount = 540;
    const pPos = new Float32Array(pCount * 3);
    const pCol = new Float32Array(pCount * 3);
    const pSize = new Float32Array(pCount);
    const pPhase = new Float32Array(pCount);

    const cIce = new THREE.Color(0xdaf4ff);
    const cCyan = new THREE.Color(0x38bdf8);
    const cSapphire = new THREE.Color(0x3b82f6);
    const cIndigo = new THREE.Color(0x818cf8);

    const wingNodes = [];
    for (let i = 0; i < pCount; i++) {
      let x, y, z, sz, col;
      if (i < 170) {
        // Dense bioluminescent embers erupting inside/around the hollow core
        const r = 0.18 + Math.pow(Math.random(), 0.72) * 1.45;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        x = r * Math.sin(phi) * Math.cos(theta);
        y = r * Math.sin(phi) * Math.sin(theta);
        z = r * Math.cos(phi);
        sz = r < 0.75 ? 0.12 + Math.random() * 0.16 : 0.08 + Math.random() * 0.11;
        col = r < 0.65 ? cIce : i % 2 === 0 ? cCyan : cSapphire;
      } else if (i < 310) {
        // Left & Right flanking bokeh neural wings (matching the reference close-up!)
        const side = i % 2 === 0 ? -1 : 1;
        x = side * (2.2 + Math.random() * 2.15);
        y = (Math.random() - 0.5) * 2.6;
        z = (Math.random() - 0.5) * 2.1;
        sz = 0.10 + Math.random() * 0.18;
        col = side < 0 ? (i % 3 === 0 ? cIndigo : cCyan) : (i % 3 === 0 ? cIce : cSapphire);
        if (wingNodes.length < 76) wingNodes.push(new THREE.Vector3(x, y, z));
      } else {
        // Deep-space cosmic stars
        x = (Math.random() - 0.5) * 24;
        y = (Math.random() - 0.5) * 14;
        z = -2.2 - Math.random() * 7;
        sz = 0.05 + Math.random() * 0.09;
        col = i % 4 === 0 ? cIce : cCyan;
      }
      pPos[i * 3] = x;
      pPos[i * 3 + 1] = y;
      pPos[i * 3 + 2] = z;
      pCol[i * 3] = col.r;
      pCol[i * 3 + 1] = col.g;
      pCol[i * 3 + 2] = col.b;
      pSize[i] = sz;
      pPhase[i] = Math.random() * Math.PI * 2;
    }

    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
    starGeo.setAttribute("aColor", new THREE.BufferAttribute(pCol, 3));
    starGeo.setAttribute("aSize", new THREE.BufferAttribute(pSize, 1));
    starGeo.setAttribute("aPhase", new THREE.BufferAttribute(pPhase, 1));
    const starField = new THREE.Points(starGeo, starMat);
    root.add(starField);

    // Delicate synaptic web connecting the flanking wing bokeh pearls
    const webPts = [];
    for (let i = 0; i < wingNodes.length; i++) {
      let links = 0;
      for (let j = i + 1; j < wingNodes.length && links < 3; j++) {
        if (wingNodes[i].distanceTo(wingNodes[j]) < 1.35) {
          webPts.push(wingNodes[i], wingNodes[j]);
          links++;
        }
      }
    }
    const wingWeb = new THREE.LineSegments(
      new THREE.BufferGeometry().setFromPoints(webPts),
      new THREE.LineBasicMaterial({ color: 0x60a5fa, transparent: true, opacity: 0.24 })
    );
    root.add(wingWeb);

    // Layer D: 5 Real 3D Bioluminescent Jellyfish (shown in Graph mode)
    const jellyGroup = new THREE.Group();
    const jellySpecs = [
      { pos: [0, 3.05, 0], color: 0x67e8f9 },
      { pos: [-4.6, 0.75, -0.3], color: 0x38bdf8 },
      { pos: [4.6, 0.75, -0.3], color: 0x60a5fa },
      { pos: [-3.7, -2.05, -0.2], color: 0x818cf8 },
      { pos: [3.7, -2.05, -0.2], color: 0x3b82f6 }
    ];
    const jellies = jellySpecs.map((sp) => {
      const { group, pGeo } = buildJellyfishMesh(THREE, sp.color);
      group.add(new THREE.Points(pGeo, starMat));
      group.position.set(...sp.pos);
      jellyGroup.add(group);
      return group;
    });
    scene.add(jellyGroup);

    const updateTargets = () => {
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(1, rect.width);
      const h = Math.max(1, rect.height);
      const aspect = Math.max(1, w / h);
      const halfH = Math.tan((44 * Math.PI) / 360) * 11.5;
      const halfW = halfH * aspect;
      const st = stateRef.current;

      if (st.mode === "graph") {
        st.targetCoreX = 0;
        st.targetScale = w < 1024 ? 0.84 : 1.04;
        st.targetDim = 0;
      } else if (st.mode === "live") {
        st.targetCoreX = -halfW * 0.92;
        st.targetScale = 0.45;
        st.targetDim = 1;
      } else {
        st.targetCoreX = -halfW * (w < 1100 ? 0.85 : 0.83);
        st.targetScale = w < 1100 ? 0.52 : 0.68;
        st.targetDim = 0;
      }
    };

    const emitCoreScreenPoint = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;
      const v = new THREE.Vector3(stateRef.current.currentCoreX, root.position.y, 0);
      v.project(camera);
      const sx = (v.x * 0.5 + 0.5) * rect.width;
      const sy = (-v.y * 0.5 + 0.5) * rect.height;
      bgUniforms.uCoreUv.value.set(sx / rect.width, 1.0 - sy / rect.height);
      stateRef.current.onCorePointChange?.({ x: sx, y: sy });
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(1, Math.floor(rect.width));
      const h = Math.max(1, Math.floor(rect.height));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      updateTargets();
      if (reducedMotion) {
        stateRef.current.currentCoreX = stateRef.current.targetCoreX;
        stateRef.current.currentScale = stateRef.current.targetScale;
      }
      emitCoreScreenPoint();
    };

    const onPointerMove = (e) => {
      const rect = canvas.getBoundingClientRect();
      stateRef.current.mouseX = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
      stateRef.current.mouseY = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
    };

    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    resize();

    let rafId = 0;
    let clock = 0;
    let lastCoreX = Infinity;

    const renderFrame = () => {
      const st = stateRef.current;
      updateTargets();

      const isDark = st.theme === "dark";
      bgUniforms.uDark.value = isDark ? 1.0 : 0.0;
      outerWireMat.color.setHex(isDark ? 0x3b6ea5 : 0x2d536b);
      innerWireMat.color.setHex(isDark ? 0x38bdf8 : 0x1d7a6e);
      outerFacetMat.opacity = isDark ? 0.26 : 0.06;
      innerFacetMat.opacity = isDark ? 0.42 : 0.08;
      starMat.blending = isDark ? THREE.AdditiveBlending : THREE.NormalBlending;

      if (!reducedMotion) {
        clock += 0.011;
        st.currentCoreX += (st.targetCoreX - st.currentCoreX) * 0.085;
        st.currentScale += (st.targetScale - st.currentScale) * 0.085;
        st.currentDim += (st.targetDim - st.currentDim) * 0.08;
      } else {
        st.currentCoreX = st.targetCoreX;
        st.currentScale = st.targetScale;
        st.currentDim = st.targetDim;
      }

      bgUniforms.uTime.value = clock;
      bgUniforms.uDim.value = st.currentDim;
      bgUniforms.uMouse.value.set(st.mouseX * 0.45, -st.mouseY * 0.45);
      starUniforms.uTime.value = clock;

      root.position.x = st.currentCoreX;
      root.position.y = st.mode === "graph" ? 0.25 : 0;
      root.scale.setScalar(st.currentScale);

      // Organic counter-rotating crumpled neural shells
      outerFacet.rotation.y = -clock * 0.24 + st.mouseX * 0.22;
      outerFacet.rotation.x = clock * 0.14 + st.mouseY * 0.16;
      outerWire.rotation.copy(outerFacet.rotation);

      innerFacet.rotation.y = clock * 0.48;
      innerFacet.rotation.x = -clock * 0.26;
      innerWire.rotation.copy(innerFacet.rotation);

      fissureGroup.rotation.y = clock * 0.65;
      fissureGroup.rotation.z = Math.sin(clock * 0.8) * 0.25;
      const pulse = 1 + Math.sin(clock * 2.2) * 0.05;
      fissureGroup.scale.setScalar(pulse);

      starField.rotation.y = clock * 0.09;
      wingWeb.rotation.y = clock * 0.09;

      // Show 3D jellyfish only in graph mode
      jellyGroup.visible = st.mode === "graph";
      if (jellyGroup.visible) {
        jellies.forEach((jg, idx) => {
          jg.position.y = jellySpecs[idx].pos[1] + Math.sin(clock * 1.4 + idx * 1.2) * 0.12;
          jg.rotation.y = clock * 0.25 + idx;
        });
      }

      if (Math.abs(st.currentCoreX - lastCoreX) > 0.015) {
        lastCoreX = st.currentCoreX;
        emitCoreScreenPoint();
      }

      renderer.autoClear = false;
      renderer.clear();
      renderer.render(bgScene, bgCam);
      renderer.clearDepth();
      renderer.render(scene, camera);
    };

    const loop = () => {
      rafId = requestAnimationFrame(loop);
      if (!document.hidden) renderFrame();
    };

    renderFrame();
    if (!reducedMotion) loop();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      renderer.dispose();
    };
  }, []);

  return <canvas ref={canvasRef} className="neural-3d-canvas" aria-hidden="true" />;
}
