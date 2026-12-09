import React, { useEffect, useRef } from "react";

const NEBULA_VERT = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const NEBULA_FRAG = `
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
    vec2 p = uv * 2.6 + vec2(uTime * 0.035, -uTime * 0.022) + uMouse * 0.08;
    float q = fbm(p);
    float r = fbm(p + vec2(q * 1.4, -q * 1.1) + vec2(uTime * 0.02, 0.0));

    float distCore = length((uv - uCoreUv) * vec2(1.6, 1.0));
    float coreGlow = exp(-distCore * 3.1) * (0.78 + 0.22 * r);
    float haloCyan = exp(-length((uv - vec2(0.62, 0.28)) * vec2(1.4, 1.0)) * 2.2) * r;
    float haloViolet = exp(-length((uv - vec2(0.76, 0.78)) * vec2(1.4, 1.0)) * 2.1) * q;

    if (uDark > 0.5) {
      vec3 base = vec3(0.027, 0.035, 0.052);
      vec3 ember = vec3(0.96, 0.66, 0.28) * coreGlow * 0.44;
      vec3 cyan = vec3(0.24, 0.78, 0.74) * haloCyan * 0.22;
      vec3 violet = vec3(0.52, 0.40, 0.88) * haloViolet * 0.20;
      vec3 mist = vec3(0.09, 0.14, 0.22) * r * 0.32;
      vec3 col = base + mist + ember + cyan + violet;
      col *= mix(1.0, 0.42, uDim);
      gl_FragColor = vec4(col, 1.0);
    } else {
      vec3 base = vec3(0.953, 0.933, 0.890);
      vec3 warm = vec3(0.76, 0.28, 0.20) * coreGlow * 0.14;
      vec3 teal = vec3(0.11, 0.48, 0.43) * haloCyan * 0.10;
      vec3 col = base - vec3(0.02) * r + warm * 0.35 + teal * 0.25;
      gl_FragColor = vec4(col, 1.0);
    }
  }
`;

const STAR_VERT = `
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
    float twinkle = 0.65 + 0.35 * sin(uTime * 2.1 + aPhase);
    vAlpha = twinkle;
    gl_PointSize = aSize * uPixelRatio * (260.0 / max(1.0, -mvPos.z));
    gl_Position = projectionMatrix * mvPos;
  }
`;

const STAR_FRAG = `
  precision highp float;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    float d = length(gl_PointCoord - vec2(0.5));
    if (d > 0.5) discard;
    float glow = pow(1.0 - d * 2.0, 2.2);
    gl_FragColor = vec4(vColor, glow * vAlpha * 0.92);
  }
`;

const CORE_VERT = `
  varying vec3 vNormal;
  varying vec3 vPos;
  void main() {
    vNormal = normalize(normalMatrix * normal);
    vPos = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const CORE_FRAG = `
  precision highp float;
  varying vec3 vNormal;
  varying vec3 vPos;
  uniform float uTime;
  uniform float uDark;

  void main() {
    float fresnel = pow(1.0 - abs(vNormal.z), 2.0);
    float wave = 0.5 + 0.5 * sin(vPos.x * 6.0 + uTime * 2.2) * cos(vPos.y * 6.0 - uTime * 1.7);
    vec3 inner = uDark > 0.5 ? vec3(1.0, 0.92, 0.68) : vec3(0.86, 0.34, 0.24);
    vec3 outer = uDark > 0.5 ? vec3(0.95, 0.48, 0.16) : vec3(0.62, 0.16, 0.13);
    vec3 col = mix(inner, outer, fresnel * 0.8 + wave * 0.2);
    gl_FragColor = vec4(col, 0.94);
  }
`;

export default function NebulaCanvas({ mode, theme, onCorePointChange }) {
  const canvasRef = useRef(null);
  const stateRef = useRef({
    mode,
    theme,
    onCorePointChange,
    targetCoreX: -4.2,
    currentCoreX: -4.2,
    targetScale: 0.66,
    currentScale: 0.66,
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

    // Background Nebula Scene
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
        vertexShader: NEBULA_VERT,
        fragmentShader: NEBULA_FRAG,
        uniforms: bgUniforms,
        depthWrite: false,
        depthTest: false
      })
    );
    bgScene.add(bgMesh);

    // Foreground 3D Neural Core Scene
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(44, 16 / 9, 0.1, 100);
    camera.position.set(0, 0, 11.5);

    const root = new THREE.Group();
    scene.add(root);

    // 1. Plasma Core Sphere
    const coreUniforms = {
      uTime: { value: 0 },
      uDark: { value: stateRef.current.theme === "dark" ? 1.0 : 0.0 }
    };
    const plasmaCore = new THREE.Mesh(
      new THREE.SphereGeometry(0.62, 32, 32),
      new THREE.ShaderMaterial({
        vertexShader: CORE_VERT,
        fragmentShader: CORE_FRAG,
        uniforms: coreUniforms,
        transparent: true
      })
    );
    root.add(plasmaCore);

    // 2. Inner Golden Geodesic Lattice
    const innerGeo = new THREE.IcosahedronGeometry(1.06, 1);
    const innerWire = new THREE.LineSegments(
      new THREE.WireframeGeometry(innerGeo),
      new THREE.LineBasicMaterial({ color: 0xffc05c, transparent: true, opacity: 0.72 })
    );
    root.add(innerWire);

    // 3. Outer Crystalline Neural Shell
    const outerGeo = new THREE.IcosahedronGeometry(2.15, 2);
    const outerMat = new THREE.LineBasicMaterial({ color: 0x8ea9c4, transparent: true, opacity: 0.24 });
    const outerShell = new THREE.LineSegments(new THREE.WireframeGeometry(outerGeo), outerMat);
    root.add(outerShell);

    // 4. Orbital Energy Rings
    const ring1Mat = new THREE.MeshBasicMaterial({ color: 0x6ee7d8, transparent: true, opacity: 0.26 });
    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(2.62, 0.014, 10, 110), ring1Mat);
    ring1.rotation.set(Math.PI * 0.42, 0.26, 0);
    root.add(ring1);

    const ring2Mat = new THREE.MeshBasicMaterial({ color: 0xf6bd60, transparent: true, opacity: 0.34 });
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(1.78, 0.012, 10, 96), ring2Mat);
    ring2.rotation.set(-Math.PI * 0.34, 0, 0.5);
    root.add(ring2);

    // 5. Soft Radial-Glow Nebula Particles (520 particles)
    const count = 520;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);

    const palette = [
      new THREE.Color(0xffd27d),
      new THREE.Color(0x6ee7d8),
      new THREE.Color(0xa996ff),
      new THREE.Color(0xf09362)
    ];

    for (let i = 0; i < count; i++) {
      let x, y, z;
      if (i < 220) {
        // Dense swirling inner neural swarm
        const r = 1.25 + Math.random() * 1.65;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        x = r * Math.sin(phi) * Math.cos(theta);
        y = r * Math.sin(phi) * Math.sin(theta);
        z = r * Math.cos(phi);
        sizes[i] = 0.09 + Math.random() * 0.14;
      } else if (i < 380) {
        // Spiral nebula arm
        const arm = i % 3;
        const t = Math.random();
        const r = 2.0 + t * 5.2;
        const angle = arm * ((Math.PI * 2) / 3) + t * 2.8 + (Math.random() - 0.5) * 0.55;
        x = Math.cos(angle) * r;
        y = Math.sin(angle) * r * 0.62 + (Math.random() - 0.5) * 0.9;
        z = (Math.random() - 0.5) * 2.6;
        sizes[i] = 0.07 + Math.random() * 0.12;
      } else {
        // Deep space ambient stars
        x = (Math.random() - 0.5) * 22;
        y = (Math.random() - 0.5) * 13;
        z = -2 - Math.random() * 7;
        sizes[i] = 0.05 + Math.random() * 0.09;
      }
      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;

      const c = palette[i % palette.length];
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
      phases[i] = Math.random() * Math.PI * 2;
    }

    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    starGeo.setAttribute("aColor", new THREE.BufferAttribute(colors, 3));
    starGeo.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
    starGeo.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));

    const starUniforms = {
      uTime: { value: 0 },
      uPixelRatio: { value: dpr }
    };
    const starMat = new THREE.ShaderMaterial({
      vertexShader: STAR_VERT,
      fragmentShader: STAR_FRAG,
      uniforms: starUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const starField = new THREE.Points(starGeo, starMat);
    root.add(starField);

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
        st.targetScale = w < 1024 ? 0.85 : 1.06;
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
      coreUniforms.uDark.value = isDark ? 1.0 : 0.0;
      outerMat.color.setHex(isDark ? 0x8ea9c4 : 0x3f5458);
      ring1Mat.color.setHex(isDark ? 0x6ee7d8 : 0x1d7a6e);
      ring2Mat.color.setHex(isDark ? 0xf6bd60 : 0x9e2a22);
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
      bgUniforms.uMouse.value.set(st.mouseX * 0.5, -st.mouseY * 0.5);
      starUniforms.uTime.value = clock;
      coreUniforms.uTime.value = clock;

      root.position.x = st.currentCoreX;
      root.position.y = st.mode === "graph" ? 0.28 : 0;
      root.scale.setScalar(st.currentScale);

      innerWire.rotation.y = clock * 0.95;
      innerWire.rotation.x = clock * 0.45;
      outerShell.rotation.y = -clock * 0.32 + st.mouseX * 0.22;
      outerShell.rotation.x = clock * 0.18 + st.mouseY * 0.16;
      starField.rotation.y = clock * 0.12;
      starField.rotation.z = Math.sin(clock * 0.2) * 0.08;
      ring1.rotation.z = clock * 0.34;
      ring2.rotation.y = -clock * 0.44;
      plasmaCore.scale.setScalar(1 + Math.sin(clock * 2.4) * 0.055);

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
