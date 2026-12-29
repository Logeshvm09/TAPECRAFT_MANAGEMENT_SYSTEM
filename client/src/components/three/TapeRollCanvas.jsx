import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ACESFilmicToneMapping,
  BackSide,
  BufferAttribute,
  BufferGeometry,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  Float32BufferAttribute,
  FrontSide,
  Group,
  HemisphereLight,
  LatheGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PMREMGenerator,
  PerspectiveCamera,
  PlaneGeometry,
  SRGBColorSpace,
  Scene,
  Vector2,
  WebGLRenderer
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  TAPE_FINISH_PRESETS,
  buildCustomFinish,
  createCardboardCoreTextures,
  createOuterTapeTextures,
  createStudioShadowTexture,
  createWoundLayersTextures
} from './tapeRollTextures';

// Realistic industrial BOPP packing tape proportions (48 mm x ~118 mm OD on a 76 mm ID core)
const ROLL_DIMS = {
  coreInnerRadius: 0.67,
  coreOuterRadius: 0.77,
  coreHalfHeight: 0.562, // slightly proud of tape edge for authentic cardboard rim
  tapeInnerRadius: 0.77,
  tapeOuterRadius: 1.38,
  tapeHalfHeight: 0.558, // height 1.116 vs circumference 8.671 -> ~8:1 aspect ratio
  bevel: 0.016,
  radialSegments: 128
};

// Angled studio hero pose: shows curved BLUEMOON TAPES print + hollow kraft core + wound layers
const DEFAULT_ROTATION = { x: 0.44, y: -0.32 };
const MIN_PITCH = -1.35;
const MAX_PITCH = 1.35;

/**
 * Apply planar (x, z) UV coordinates to a geometry centered on Y so radial ring textures
 * map seamlessly with zero seam line or distortion.
 */
function applyPlanarRadialUVs(geometry, outerRadius) {
  const pos = geometry.attributes.position;
  const uvs = new Float32Array(pos.count * 2);
  const invDiameter = 1 / (outerRadius * 2);
  for (let i = 0; i < pos.count; i += 1) {
    uvs[i * 2] = pos.getX(i) * invDiameter + 0.5;
    uvs[i * 2 + 1] = pos.getZ(i) * invDiameter + 0.5;
  }
  geometry.setAttribute('uv', new BufferAttribute(uvs, 2));
}

/**
 * Create the bevelled wound-tape body (top & bottom annular faces + inner wall +
 * chamfered outer shoulders). Open outer vertical wall is rendered separately with
 * clean cylindrical UVs for crisp wrapped branding.
 */
function createAnnularTapeBodyGeometry({ innerR, outerR, halfH, bevel, segments }) {
  // Ordered bottom-to-top / right-to-left so LatheGeometry normals (dy, -dx) point strictly outward.
  const botProfile = [
    new Vector2(innerR, -halfH),
    new Vector2(outerR - bevel, -halfH),
    new Vector2(outerR, -(halfH - bevel))
  ];
  const botGeo = new LatheGeometry(botProfile, segments);
  applyPlanarRadialUVs(botGeo, outerR);

  const topProfile = [
    new Vector2(outerR, halfH - bevel),
    new Vector2(outerR - bevel, halfH),
    new Vector2(innerR, halfH)
  ];
  const topGeo = new LatheGeometry(topProfile, segments);
  applyPlanarRadialUVs(topGeo, outerR);

  return { topGeo, botGeo };
}

/**
 * Create a thin curved cardboard rim geometry for top and bottom exposed edges of the core.
 */
function createCardboardRimGeometry({ innerR, outerR, y, thickness, segments }) {
  const pts =
    thickness >= 0
      ? [
          new Vector2(outerR, y - thickness),
          new Vector2(outerR - 0.006, y),
          new Vector2(innerR + 0.006, y),
          new Vector2(innerR, y - thickness)
        ]
      : [
          new Vector2(innerR, y - thickness),
          new Vector2(innerR + 0.006, y),
          new Vector2(outerR - 0.006, y),
          new Vector2(outerR, y - thickness)
        ];
  const geo = new LatheGeometry(pts, segments);
  applyPlanarRadialUVs(geo, outerR);
  return geo;
}

/**
 * Create a very subtle, realistic peeled tape end-tab hugging the cylinder seam
 * with a gentle outward curl and real thickness. Placed inside the clean gap between
 * BLUEMOON TAPES repeats so branding is never obscured.
 */
function createSubtleEndTabGeometry({ outerR, halfH, bevel }) {
  const height = (halfH - bevel) * 2 - 0.004;
  const arcSteps = 20;
  const totalArc = 0.24; // ~13.7 deg subtle peel tab
  const startAngle = -0.02; // tucked right next to the seam (u = 0)
  const thickness = 0.011;

  const positions = [];
  const uvs = [];
  const indices = [];

  const getPoint = (step, side, isInner) => {
    const t = step / arcSteps;
    const angle = startAngle + t * totalArc;
    // Smooth curl lifts slightly only toward the trailing tip
    const lift = Math.pow(Math.max(0, t - 0.22) / 0.78, 2.2) * 0.068;
    const r = outerR + (isInner ? 0.002 : 0.002 + thickness) + lift;
    const x = Math.sin(angle) * r;
    const z = Math.cos(angle) * r;
    const y = side === 0 ? -height / 2 : height / 2;
    return [x, y, z];
  };

  // Build thin solid curved strip (outer, inner, tip cap, top/bottom edges)
  const addQuad = (a, b, c, d) => {
    const base = positions.length / 3;
    positions.push(...a, ...b, ...c, ...d);
    uvs.push(0, 0, 1, 0, 1, 1, 0, 1);
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };

  for (let i = 0; i < arcSteps; i += 1) {
    const oBL = getPoint(i, 0, false);
    const oTL = getPoint(i, 1, false);
    const oBR = getPoint(i + 1, 0, false);
    const oTR = getPoint(i + 1, 1, false);

    const iBL = getPoint(i, 0, true);
    const iTL = getPoint(i, 1, true);
    const iBR = getPoint(i + 1, 0, true);
    const iTR = getPoint(i + 1, 1, true);

    addQuad(oBL, oBR, oTR, oTL); // outer face
    addQuad(iBR, iBL, iTL, iTR); // inner adhesive face
    addQuad(oTL, oTR, iTR, iTL); // top edge
    addQuad(iBL, iBR, oBR, oBL); // bottom edge
  }

  // Trailing edge cap
  const oBL = getPoint(arcSteps, 0, false);
  const oTL = getPoint(arcSteps, 1, false);
  const iBL = getPoint(arcSteps, 0, true);
  const iTL = getPoint(arcSteps, 1, true);
  addQuad(oBL, iBL, iTL, oTL);

  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function disposeTextureSet(texSet) {
  if (!texSet) return;
  for (const value of Object.values(texSet)) {
    if (value && typeof value.dispose === 'function') {
      value.dispose();
    }
  }
}

/**
 * Interactive Three.js 3D industrial branded tape roll showcase.
 */
export default function TapeRollCanvas({
  title = 'Interactive 3D Tape Roll Showcase',
  subtitle = 'Drag to rotate and inspect 3D geometry',
  initialColorHex = '#0B4F9C',
  coreColorHex = '#a17c58',
  initialOpacity = 0.94,
  allowFinishSwitch = true
}) {
  const containerRef = useRef(null);
  const sceneRefs = useRef(null);
  const rotationTargetRef = useRef({ ...DEFAULT_ROTATION });
  const autoRotateRef = useRef(true);
  const lastInteractionRef = useRef(0);

  const finishes = useMemo(() => {
    const matched = TAPE_FINISH_PRESETS.find(
      (f) => f.colorHex.toLowerCase() === String(initialColorHex).toLowerCase()
    );
    if (matched) return TAPE_FINISH_PRESETS;
    // Also map legacy corporate blue default (#0B4F9C) seamlessly
    if (String(initialColorHex).toLowerCase() === '#0b4f9c') {
      return TAPE_FINISH_PRESETS;
    }
    return [buildCustomFinish(initialColorHex, initialOpacity), ...TAPE_FINISH_PRESETS];
  }, [initialColorHex, initialOpacity]);

  const [selectedFinish, setSelectedFinish] = useState(
    () =>
      finishes.find((f) => f.colorHex.toLowerCase() === String(initialColorHex).toLowerCase()) ||
      finishes[0]
  );
  const [autoRotate, setAutoRotate] = useState(true);
  const [webglError, setWebglError] = useState('');

  useEffect(() => {
    const next =
      finishes.find((f) => f.colorHex.toLowerCase() === String(initialColorHex).toLowerCase()) ||
      finishes[0];
    setSelectedFinish(next);
  }, [finishes, initialColorHex]);

  useEffect(() => {
    autoRotateRef.current = autoRotate;
  }, [autoRotate]);

  // Helper to apply surface finish textures + physical material parameters
  const applyFinishRef = useRef(null);

  useEffect(() => {
    if (applyFinishRef.current) {
      applyFinishRef.current(selectedFinish);
    }
  }, [selectedFinish]);

  useEffect(() => {
    const refs = sceneRefs.current;
    if (!refs) return;
    const nextCoreTex = createCardboardCoreTextures(coreColorHex, refs.maxAnisotropy);
    refs.coreInnerMat.map = nextCoreTex.innerMap;
    refs.coreInnerMat.bumpMap = nextCoreTex.innerBumpMap;
    refs.coreInnerMat.needsUpdate = true;

    refs.coreOuterMat.map = nextCoreTex.innerMap;
    refs.coreOuterMat.bumpMap = nextCoreTex.innerBumpMap;
    refs.coreOuterMat.needsUpdate = true;

    refs.coreRimMat.map = nextCoreTex.rimMap;
    refs.coreRimMat.needsUpdate = true;

    disposeTextureSet(refs.coreTextures);
    refs.coreTextures = nextCoreTex;
  }, [coreColorHex]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    let renderer;
    try {
      renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch {
      setWebglError('WebGL rendering is unavailable in this browser environment.');
      return undefined;
    }

    const width = container.clientWidth || 560;
    const height = container.clientHeight || 380;
    const maxAnisotropy = Math.min(renderer.capabilities.getMaxAnisotropy?.() || 4, 8);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = SRGBColorSpace;
    renderer.toneMapping = ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    container.appendChild(renderer.domElement);

    const scene = new Scene();
    const camera = new PerspectiveCamera(34, width / height, 0.1, 100);

    const updateCameraDistance = (aspect) => {
      // Frame the tape roll prominently across desktop, tablet, and narrow mobile screens
      const dist = aspect < 1 ? 6.2 : aspect < 1.35 ? 5.35 : 4.85;
      camera.position.set(0, 0.18, dist);
      camera.lookAt(0, -0.02, 0);
    };
    updateCameraDistance(width / height);

    // Procedural bright photography studio environment map for realistic film & foil reflections
    const pmremGenerator = new PMREMGenerator(renderer);
    pmremGenerator.compileEquirectangularShader();
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // Balanced studio lighting rig
    const hemiLight = new HemisphereLight(0xffffff, 0xcbd5e1, 0.72);
    hemiLight.position.set(0, 6, 0);
    scene.add(hemiLight);

    const keyLight = new DirectionalLight(0xfffcf8, 1.55);
    keyLight.position.set(4.5, 5.2, 5.8);
    scene.add(keyLight);

    const fillLight = new DirectionalLight(0xeef5ff, 0.88);
    fillLight.position.set(-5.0, 2.2, 4.2);
    scene.add(fillLight);

    const rimLight = new DirectionalLight(0xd8ecff, 0.92);
    rimLight.position.set(-2.5, 3.8, -5.2);
    scene.add(rimLight);

    // Soft grounded studio shadow sitting beneath the roll
    const shadowTex = createStudioShadowTexture();
    const shadowGeo = new PlaneGeometry(3.8, 2.4);
    const shadowMat = new MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.75,
      depthWrite: false
    });
    const shadowMesh = new Mesh(shadowGeo, shadowMat);
    shadowMesh.rotation.x = -Math.PI / 2;
    shadowMesh.position.set(0, -1.58, -0.05);
    shadowMesh.renderOrder = 0;
    scene.add(shadowMesh);

    // Main rotating roll group
    const rollGroup = new Group();
    rollGroup.rotation.set(DEFAULT_ROTATION.x, DEFAULT_ROTATION.y, 0);
    scene.add(rollGroup);

    const {
      coreInnerRadius,
      coreOuterRadius,
      coreHalfHeight,
      tapeInnerRadius,
      tapeOuterRadius,
      tapeHalfHeight,
      bevel,
      radialSegments
    } = ROLL_DIMS;

    // 1. Cardboard Core (hollow inner wall + outer core wall visible through clear film + top/bottom rims)
    const coreTextures = createCardboardCoreTextures(coreColorHex, maxAnisotropy);
    const coreHeight = coreHalfHeight * 2;

    const coreInnerGeo = new CylinderGeometry(
      coreInnerRadius,
      coreInnerRadius,
      coreHeight - 0.004,
      radialSegments,
      1,
      true
    );
    const coreInnerMat = new MeshStandardMaterial({
      map: coreTextures.innerMap,
      bumpMap: coreTextures.innerBumpMap,
      bumpScale: 0.015,
      roughness: 0.9,
      metalness: 0.0,
      side: BackSide // viewed from inside the hollow bore
    });
    const coreInnerMesh = new Mesh(coreInnerGeo, coreInnerMat);
    coreInnerMesh.renderOrder = 1;
    rollGroup.add(coreInnerMesh);

    const coreOuterGeo = new CylinderGeometry(
      coreOuterRadius - 0.002,
      coreOuterRadius - 0.002,
      coreHeight - 0.004,
      radialSegments,
      1,
      true
    );
    const coreOuterMat = new MeshStandardMaterial({
      map: coreTextures.innerMap,
      bumpMap: coreTextures.innerBumpMap,
      bumpScale: 0.012,
      roughness: 0.88,
      metalness: 0.0,
      side: FrontSide
    });
    const coreOuterMesh = new Mesh(coreOuterGeo, coreOuterMat);
    coreOuterMesh.renderOrder = 1;
    rollGroup.add(coreOuterMesh);

    const coreTopRimGeo = createCardboardRimGeometry({
      innerR: coreInnerRadius,
      outerR: coreOuterRadius,
      y: coreHalfHeight,
      thickness: 0.014,
      segments: radialSegments
    });
    const coreBotRimGeo = createCardboardRimGeometry({
      innerR: coreInnerRadius,
      outerR: coreOuterRadius,
      y: -coreHalfHeight,
      thickness: -0.014,
      segments: radialSegments
    });
    const coreRimMat = new MeshStandardMaterial({
      map: coreTextures.rimMap,
      roughness: 0.92,
      metalness: 0.0,
      side: DoubleSide
    });
    const coreTopRim = new Mesh(coreTopRimGeo, coreRimMat);
    const coreBotRim = new Mesh(coreBotRimGeo, coreRimMat);
    coreTopRim.renderOrder = 1;
    coreBotRim.renderOrder = 1;
    rollGroup.add(coreTopRim, coreBotRim);

    // 2. Wound Tape Body (top & bottom concentric layered annular faces + bevelled rims)
    const { topGeo: tapeTopGeo, botGeo: tapeBotGeo } = createAnnularTapeBodyGeometry({
      innerR: tapeInnerRadius,
      outerR: tapeOuterRadius,
      halfH: tapeHalfHeight,
      bevel,
      segments: radialSegments
    });
    const tapeBodyMat = new MeshPhysicalMaterial({
      roughness: 0.34,
      metalness: 0.05,
      clearcoat: 0.45,
      clearcoatRoughness: 0.25,
      bumpScale: 0.012,
      side: FrontSide
    });
    const tapeTopMesh = new Mesh(tapeTopGeo, tapeBodyMat);
    const tapeBotMesh = new Mesh(tapeBotGeo, tapeBodyMat);
    tapeTopMesh.renderOrder = 2;
    tapeBotMesh.renderOrder = 2;
    rollGroup.add(tapeTopMesh, tapeBotMesh);

    // 3. Outer Cylindrical Branded Tape Wall (clean cylindrical UVs -> zero stretching!)
    const wallHeight = (tapeHalfHeight - bevel) * 2;
    const outerWallGeo = new CylinderGeometry(
      tapeOuterRadius,
      tapeOuterRadius,
      wallHeight,
      radialSegments,
      1,
      true
    );
    const outerWallBackMat = new MeshPhysicalMaterial({
      roughness: 0.22,
      metalness: 0.02,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      side: BackSide
    });
    const outerWallBackMesh = new Mesh(outerWallGeo, outerWallBackMat);
    outerWallBackMesh.renderOrder = 3;
    outerWallBackMesh.visible = false;
    rollGroup.add(outerWallBackMesh);

    const outerWallMat = new MeshPhysicalMaterial({
      roughness: 0.2,
      metalness: 0.05,
      clearcoat: 0.95,
      clearcoatRoughness: 0.1,
      bumpScale: 0.008,
      side: FrontSide
    });
    const outerWallMesh = new Mesh(outerWallGeo, outerWallMat);
    outerWallMesh.renderOrder = 4;
    rollGroup.add(outerWallMesh);

    // Separate crisp opaque ink overlay used only on Clear Film so ink stays 100% opaque
    // while film stays genuinely transparent around every character.
    const inkOverlayGeo = new CylinderGeometry(
      tapeOuterRadius + 0.0018,
      tapeOuterRadius + 0.0018,
      wallHeight,
      radialSegments,
      1,
      true
    );
    const inkOverlayMat = new MeshStandardMaterial({
      transparent: true,
      roughness: 0.34,
      metalness: 0.02,
      depthWrite: true,
      alphaTest: 0.06,
      side: FrontSide
    });
    const inkOverlayMesh = new Mesh(inkOverlayGeo, inkOverlayMat);
    inkOverlayMesh.renderOrder = 5;
    inkOverlayMesh.visible = false;
    rollGroup.add(inkOverlayMesh);

    // 4. Subtle realistic peeled start-tab hugging the roll between branding repeats
    const tabGeo = createSubtleEndTabGeometry({
      outerR: tapeOuterRadius,
      halfH: tapeHalfHeight,
      bevel
    });
    const tabMat = new MeshPhysicalMaterial({
      roughness: 0.2,
      metalness: 0.05,
      clearcoat: 0.95,
      clearcoatRoughness: 0.1,
      side: FrontSide
    });
    const tabMesh = new Mesh(tabGeo, tabMat);
    // Align cleanly at the vertical overlap seam (u = 0 -> angle 0 on CylinderGeometry)
    tabMesh.rotation.y = 0;
    tabMesh.renderOrder = 6;
    rollGroup.add(tabMesh);

    const refs = {
      maxAnisotropy,
      coreTextures,
      outerTextures: null,
      edgeTextures: null,
      coreInnerMat,
      coreOuterMat,
      coreRimMat,
      tapeBodyMat,
      outerWallMat,
      outerWallBackMat,
      outerWallBackMesh,
      inkOverlayMat,
      inkOverlayMesh,
      tabMat
    };
    sceneRefs.current = refs;

    const applyFinish = (finish) => {
      const isClear = finish.kind === 'clear';
      const innerNormRatio = tapeInnerRadius / tapeOuterRadius;

      const nextOuter = createOuterTapeTextures(finish, maxAnisotropy);
      const nextEdge = createWoundLayersTextures(finish, innerNormRatio, maxAnisotropy);

      // Outer branded wall
      outerWallMat.map = nextOuter.map;
      outerWallMat.roughnessMap = nextOuter.roughnessMap;
      outerWallMat.bumpMap = nextOuter.bumpMap;
      outerWallMat.bumpScale = finish.kind === 'kraft' ? 0.016 : 0.008;
      outerWallMat.color.setHex(0xffffff);
      outerWallMat.roughness = finish.roughness;
      outerWallMat.metalness = finish.metalness;
      outerWallMat.clearcoat = finish.clearcoat;
      outerWallMat.clearcoatRoughness = finish.clearcoatRoughness;
      outerWallMat.envMapIntensity = finish.envMapIntensity;
      outerWallMat.transparent = isClear;
      outerWallMat.opacity = isClear ? Math.max(0.48, Math.min(0.85, finish.opacity + 0.18)) : 1;
      outerWallMat.depthWrite = !isClear;
      outerWallMat.needsUpdate = true;

      // Translucent back wall visibility for authentic see-through depth on Clear Film
      outerWallBackMesh.visible = isClear;
      outerWallBackMat.color.set(finish.colorHex);
      outerWallBackMat.opacity = isClear ? 0.18 : 0;
      outerWallBackMat.needsUpdate = true;

      // Crisp opaque printed ink layer for Clear Film (bonded flush to outer film)
      inkOverlayMesh.visible = isClear && Boolean(nextOuter.inkMap);
      inkOverlayMat.map = nextOuter.inkMap || null;
      inkOverlayMat.needsUpdate = true;

      // Wound concentric layer faces (top & bottom)
      tapeBodyMat.map = nextEdge.map;
      tapeBodyMat.roughnessMap = nextEdge.roughnessMap;
      tapeBodyMat.bumpMap = nextEdge.bumpMap;
      tapeBodyMat.bumpScale = finish.kind === 'kraft' ? 0.022 : 0.014;
      tapeBodyMat.color.setHex(0xffffff);
      tapeBodyMat.roughness = finish.kind === 'kraft' ? 0.78 : isClear ? 0.24 : 0.34;
      tapeBodyMat.metalness = finish.kind === 'metallic' ? 0.8 : 0.04;
      tapeBodyMat.clearcoat = finish.kind === 'kraft' ? 0.05 : isClear ? 0.92 : 0.45;
      tapeBodyMat.clearcoatRoughness = isClear ? 0.1 : 0.24;
      tapeBodyMat.envMapIntensity = finish.envMapIntensity;
      tapeBodyMat.transparent = isClear;
      tapeBodyMat.opacity = isClear ? 0.56 : 1;
      // On Clear Film, render inner/bottom side softly too so you see through both annular faces
      tapeBodyMat.side = isClear ? DoubleSide : FrontSide;
      tapeBodyMat.depthWrite = !isClear;
      tapeBodyMat.needsUpdate = true;

      // Subtle end tab matches selected substrate finish
      tabMat.color.set(isClear ? '#edf5fd' : finish.colorHex);
      tabMat.roughness = finish.roughness;
      tabMat.metalness = finish.metalness;
      tabMat.clearcoat = finish.clearcoat;
      tabMat.clearcoatRoughness = finish.clearcoatRoughness;
      tabMat.envMapIntensity = finish.envMapIntensity;
      tabMat.transparent = isClear;
      tabMat.opacity = isClear ? 0.46 : 1;
      tabMat.depthWrite = !isClear;
      tabMat.needsUpdate = true;

      disposeTextureSet(refs.outerTextures);
      disposeTextureSet(refs.edgeTextures);
      refs.outerTextures = nextOuter;
      refs.edgeTextures = nextEdge;
    };

    applyFinishRef.current = applyFinish;
    applyFinish(selectedFinish);

    // Smooth pointer drag + touch drag + slight inertial glide
    let isDragging = false;
    let lastPointer = { x: 0, y: 0 };
    let velocity = { x: 0, y: 0 };
    const canvasEl = renderer.domElement;
    canvasEl.style.touchAction = 'none';
    canvasEl.style.display = 'block';
    container.style.cursor = 'grab';

    const onPointerDown = (event) => {
      isDragging = true;
      velocity = { x: 0, y: 0 };
      lastPointer = { x: event.clientX, y: event.clientY };
      lastInteractionRef.current = performance.now();
      container.style.cursor = 'grabbing';
      if (canvasEl.setPointerCapture) {
        try {
          canvasEl.setPointerCapture(event.pointerId);
        } catch {
          // ignore if synthetic pointer event has no capture target
        }
      }
    };

    const onPointerMove = (event) => {
      if (!isDragging) return;
      const dx = event.clientX - lastPointer.x;
      const dy = event.clientY - lastPointer.y;
      lastPointer = { x: event.clientX, y: event.clientY };
      lastInteractionRef.current = performance.now();

      const rotY = dx * 0.0095;
      const rotX = dy * 0.0085;
      rotationTargetRef.current.y += rotY;
      rotationTargetRef.current.x = Math.max(
        MIN_PITCH,
        Math.min(MAX_PITCH, rotationTargetRef.current.x + rotX)
      );
      velocity.x = rotX * 0.45;
      velocity.y = rotY * 0.45;
    };

    const onPointerUp = (event) => {
      if (!isDragging) return;
      isDragging = false;
      lastInteractionRef.current = performance.now();
      container.style.cursor = 'grab';
      if (canvasEl.releasePointerCapture) {
        try {
          canvasEl.releasePointerCapture(event.pointerId);
        } catch {
          // ignore
        }
      }
    };

    canvasEl.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const nextWidth = Math.max(entry.contentRect.width, 220);
        const nextHeight = Math.max(entry.contentRect.height, 240);
        const aspect = nextWidth / nextHeight;
        camera.aspect = aspect;
        updateCameraDistance(aspect);
        camera.updateProjectionMatrix();
        renderer.setSize(nextWidth, nextHeight);
      }
    });
    resizeObserver.observe(container);

    let frameId;
    const animate = () => {
      frameId = requestAnimationFrame(animate);

      if (!isDragging) {
        if (Math.abs(velocity.y) > 0.0002 || Math.abs(velocity.x) > 0.0002) {
          rotationTargetRef.current.y += velocity.y;
          rotationTargetRef.current.x = Math.max(
            MIN_PITCH,
            Math.min(MAX_PITCH, rotationTargetRef.current.x + velocity.x)
          );
          velocity.x *= 0.9;
          velocity.y *= 0.9;
        } else if (autoRotateRef.current && performance.now() - lastInteractionRef.current > 700) {
          rotationTargetRef.current.y += 0.0045;
        }
      }

      rollGroup.rotation.x += (rotationTargetRef.current.x - rollGroup.rotation.x) * 0.14;
      rollGroup.rotation.y += (rotationTargetRef.current.y - rollGroup.rotation.y) * 0.14;

      // Dynamic grounded studio shadow tracking the exact lowest point of the tilted cylinder
      const pitchAbs = Math.abs(rollGroup.rotation.x);
      const lowestY = -(
        tapeOuterRadius * Math.sin(pitchAbs) +
        coreHalfHeight * Math.cos(pitchAbs)
      );
      shadowMesh.position.y = lowestY - 0.09;
      shadowMesh.scale.set(
        0.96 + Math.sin(pitchAbs) * 0.12,
        0.72 + Math.cos(pitchAbs) * 0.28,
        1
      );
      shadowMat.opacity = Math.max(0.32, 0.72 - pitchAbs * 0.22);

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      canvasEl.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);

      disposeTextureSet(refs.outerTextures);
      disposeTextureSet(refs.edgeTextures);
      disposeTextureSet(refs.coreTextures);
      shadowTex.dispose();
      envTarget.dispose();

      coreInnerGeo.dispose();
      coreOuterGeo.dispose();
      coreTopRimGeo.dispose();
      coreBotRimGeo.dispose();
      tapeTopGeo.dispose();
      tapeBotGeo.dispose();
      outerWallGeo.dispose();
      inkOverlayGeo.dispose();
      tabGeo.dispose();
      shadowGeo.dispose();

      coreInnerMat.dispose();
      coreOuterMat.dispose();
      coreRimMat.dispose();
      tapeBodyMat.dispose();
      outerWallMat.dispose();
      outerWallBackMat.dispose();
      inkOverlayMat.dispose();
      tabMat.dispose();
      shadowMat.dispose();

      renderer.dispose();
      if (canvasEl.parentNode === container) {
        container.removeChild(canvasEl);
      }
      applyFinishRef.current = null;
      sceneRefs.current = null;
    };
  }, []);

  const handleResetView = () => {
    rotationTargetRef.current = { ...DEFAULT_ROTATION };
    lastInteractionRef.current = 0;
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold text-slate-900">{title}</h2>
          <p className="text-xs text-slate-500">{subtitle}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setAutoRotate((prev) => !prev)}
            className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 transition hover:border-[#0B4F9C] hover:text-[#0B4F9C]"
          >
            {autoRotate ? 'Pause Spin' : 'Auto Spin'}
          </button>
          <button
            type="button"
            onClick={handleResetView}
            className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 transition hover:border-[#0B4F9C] hover:text-[#0B4F9C]"
          >
            Reset View
          </button>
        </div>
      </div>

      {webglError ? (
        <div className="flex h-80 items-center justify-center rounded-xl border border-amber-200 bg-amber-50 p-6 text-center text-sm text-amber-800 sm:h-96">
          {webglError}
        </div>
      ) : (
        <div
          ref={containerRef}
          data-testid="three-canvas-container"
          aria-label="Interactive 3D BLUEMOON TAPES adhesive tape roll preview"
          className="h-80 w-full overflow-hidden rounded-xl border border-slate-200 bg-[radial-gradient(ellipse_at_50%_40%,#ffffff_0%,#f2f7fd_58%,#e4eef9_100%)] sm:h-96 lg:h-[400px]"
        />
      )}

      {allowFinishSwitch && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
          <span className="text-xs font-semibold text-slate-500">Preview Surface Finish:</span>
          <div className="flex flex-wrap gap-2">
            {finishes.map((finish) => {
              const active = selectedFinish.id === finish.id;
              return (
                <button
                  key={finish.id}
                  type="button"
                  onClick={() => setSelectedFinish(finish)}
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold transition ${
                    active
                      ? 'border-[#0B4F9C] bg-blue-50 text-[#0B4F9C] shadow-2xs'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                  }`}
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full border border-slate-300/80"
                    style={{ backgroundColor: finish.swatch || finish.colorHex }}
                    aria-hidden="true"
                  />
                  {finish.label}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
