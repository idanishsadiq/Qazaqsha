import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Volume2,
  VolumeX,
  Trophy,
  Compass,
} from 'lucide-react';
import type { NavDestination } from './HomePage';

interface LanternWord {
  id: string;
  kz: string;
  translit: string;
  en: string;
  tip: string;
  x: number;
  z: number;
}

const STEPPE_WORDS: LanternWord[] = [
  { id: 'yurt', kz: 'Киіз үй', translit: 'Kiyiz üy', en: 'Yurt (felt house)', tip: 'Portable nomadic home symbolizing unity under the sky.', x: 0, z: 7.5 },
  { id: 'shanyrak', kz: 'Шаңырақ', translit: 'Shañyraq', en: 'Yurt crown / roof ring', tip: 'Symbol of home, heritage, and family continuity.', x: 8.5, z: 5.5 },
  { id: 'dombra', kz: 'Домбыра', translit: 'Dombyra', en: 'Two-stringed lute', tip: 'Traditional Kazakh instrument for poetic küi melodies.', x: -7.5, z: 6 },
  { id: 'dala', kz: 'Дала', translit: 'Dala', en: 'Great Steppe', tip: 'Vast open grassland stretching across Kazakhstan.', x: -11, z: -3.5 },
  { id: 'tau', kz: 'Тау', translit: 'Tau', en: 'Mountain', tip: 'The snow-capped Tian Shan peaks frame Almaty.', x: 11.5, z: -4 },
  { id: 'qonaq', kz: 'Қонақ', translit: 'Qonaq', en: 'Guest', tip: 'Kazakh hospitality treats every guest with honor.', x: -5, z: -10.5 },
  { id: 'shai', kz: 'Шай', translit: 'Shay', en: 'Tea', tip: 'Warm milk tea poured to welcome friends and travelers.', x: 6, z: -10 },
  { id: 'salem', kz: 'Сәлем', translit: 'Sälem', en: 'Hello', tip: 'Everyday friendly greeting across Kazakhstan.', x: 0, z: -14 },
];

function playChime(muted: boolean, freq = 587.33) {
  if (muted) return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.5, ctx.currentTime + 0.18);
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.14, ctx.currentTime + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.45);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.48);
    osc.onended = () => {
      void ctx.close().catch(() => {});
    };
  } catch {
    // AudioContext blocked or unavailable
  }
}

function buildKazakhYurt(): THREE.Group {
  const yurt = new THREE.Group();

  const deckMat = new THREE.MeshStandardMaterial({ color: 0x6b4f35, roughness: 0.85, metalness: 0.05 });
  const feltMat = new THREE.MeshStandardMaterial({ color: 0xf4f0e6, roughness: 0.92, metalness: 0.0 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0x9b7845, roughness: 0.42, metalness: 0.55 });
  const greenMat = new THREE.MeshStandardMaterial({ color: 0x173f35, roughness: 0.72, metalness: 0.1 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x5c3620, roughness: 0.78, metalness: 0.05 });
  const glowMat = new THREE.MeshStandardMaterial({
    color: 0xffd27a,
    emissive: 0xffa62b,
    emissiveIntensity: 1.1,
    roughness: 0.3,
  });

  // 1. Stone/wood circular foundation deck
  const base = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.65, 0.36, 48), deckMat);
  base.position.y = 0.18;
  base.receiveShadow = true;
  base.castShadow = true;
  yurt.add(base);

  // 2. Main cylindrical felt wall (kerege)
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(3.85, 3.92, 2.35, 48), feltMat);
  wall.position.y = 1.53;
  wall.castShadow = true;
  wall.receiveShadow = true;
  yurt.add(wall);

  // 3. Lower Forest Green decorative band
  const lowerBand = new THREE.Mesh(new THREE.CylinderGeometry(3.93, 3.96, 0.28, 48), greenMat);
  lowerBand.position.y = 0.56;
  yurt.add(lowerBand);

  // 4. Upper Heritage Gold rope band (beldeu)
  const midBand = new THREE.Mesh(new THREE.CylinderGeometry(3.91, 3.92, 0.16, 48), goldMat);
  midBand.position.y = 2.02;
  yurt.add(midBand);

  // 5. Upper crown trim band
  const topBand = new THREE.Mesh(new THREE.CylinderGeometry(3.89, 3.9, 0.24, 48), greenMat);
  topBand.position.y = 2.66;
  yurt.add(topBand);

  // 6. Sloped domed roof (uyuk cone)
  const roof = new THREE.Mesh(new THREE.ConeGeometry(4.02, 2.25, 48), feltMat);
  roof.position.y = 3.83;
  roof.castShadow = true;
  roof.receiveShadow = true;
  yurt.add(roof);

  // 7. Decorative gold roof straps radiating toward crown
  for (let i = 0; i < 8; i++) {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.32, 0.06), goldMat);
    const angle = (i / 8) * Math.PI * 2;
    strap.position.set(Math.cos(angle) * 2.12, 3.74, Math.sin(angle) * 2.12);
    strap.rotation.order = 'YXZ';
    strap.rotation.y = -angle;
    strap.rotation.z = 0.99;
    yurt.add(strap);
  }

  // 8. Shanyrak crown ring + crossbars
  const crownRim = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.12, 12, 32), woodMat);
  crownRim.rotation.x = Math.PI / 2;
  crownRim.position.y = 4.68;
  crownRim.castShadow = true;
  yurt.add(crownRim);

  const glowCore = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.76, 0.06, 24), glowMat);
  glowCore.position.y = 4.62;
  yurt.add(glowCore);

  for (let i = 0; i < 3; i++) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.09, 0.07), goldMat);
    bar.position.y = 4.74;
    bar.rotation.y = (i * Math.PI) / 3;
    yurt.add(bar);
  }

  // 9. Carved entrance portal & double wooden doors
  const portal = new THREE.Mesh(new THREE.BoxGeometry(1.75, 2.15, 0.45), goldMat);
  portal.position.set(0, 1.4, 3.72);
  portal.castShadow = true;
  yurt.add(portal);

  const door = new THREE.Mesh(new THREE.BoxGeometry(1.36, 1.9, 0.5), woodMat);
  door.position.set(0, 1.32, 3.76);
  yurt.add(door);

  const handleL = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), goldMat);
  handleL.position.set(-0.14, 1.25, 4.04);
  const handleR = handleL.clone();
  handleR.position.x = 0.14;
  yurt.add(handleL, handleR);

  return yurt;
}

function buildDombraProp(): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x8b5228, roughness: 0.42, metalness: 0.1 });
  const neckMat = new THREE.MeshStandardMaterial({ color: 0x62361a, roughness: 0.55 });
  const standMat = new THREE.MeshStandardMaterial({ color: 0x3b2a1d, roughness: 0.8 });

  const standBase = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.08, 16), standMat);
  standBase.position.y = 0.04;
  g.add(standBase);

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.38, 18, 14), bodyMat);
  body.scale.set(0.75, 1.15, 0.42);
  body.position.y = 0.58;
  body.castShadow = true;
  g.add(body);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.055, 1.25, 10), neckMat);
  neck.position.y = 1.48;
  neck.castShadow = true;
  g.add(neck);

  const pegL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.04), standMat);
  pegL.position.set(-0.08, 1.98, 0);
  const pegR = pegL.clone();
  pegR.position.set(0.08, 1.88, 0);
  g.add(pegL, pegR);

  g.rotation.z = -0.14;
  return g;
}

function buildPineTree(scale = 1): THREE.Group {
  const tree = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4028, roughness: 0.9 });
  const needleMat1 = new THREE.MeshStandardMaterial({ color: 0x1e4d3b, roughness: 0.85 });
  const needleMat2 = new THREE.MeshStandardMaterial({ color: 0x265e48, roughness: 0.85 });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 1.8, 10), trunkMat);
  trunk.position.y = 0.9;
  trunk.castShadow = true;
  tree.add(trunk);

  const tier1 = new THREE.Mesh(new THREE.ConeGeometry(1.55, 2.2, 10), needleMat1);
  tier1.position.y = 2.4;
  tier1.castShadow = true;
  const tier2 = new THREE.Mesh(new THREE.ConeGeometry(1.22, 1.9, 10), needleMat2);
  tier2.position.y = 3.55;
  tier2.castShadow = true;
  const tier3 = new THREE.Mesh(new THREE.ConeGeometry(0.8, 1.5, 10), needleMat1);
  tier3.position.y = 4.6;
  tier3.castShadow = true;
  tree.add(tier1, tier2, tier3);

  tree.scale.setScalar(scale);
  return tree;
}

function buildTraveler(): THREE.Group {
  const p = new THREE.Group();
  const robeMat = new THREE.MeshStandardMaterial({ color: 0x173f35, roughness: 0.7 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xc59a57, roughness: 0.45, metalness: 0.35 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xe6c39c, roughness: 0.72 });
  const hatMat = new THREE.MeshStandardMaterial({ color: 0x1d4b3f, roughness: 0.65 });

  const chapan = new THREE.Mesh(new THREE.ConeGeometry(0.46, 1.25, 18), robeMat);
  chapan.position.y = 0.66;
  chapan.castShadow = true;
  p.add(chapan);

  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.045, 8, 20), trimMat);
  belt.rotation.x = Math.PI / 2;
  belt.position.y = 0.72;
  p.add(belt);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 16), skinMat);
  head.position.y = 1.44;
  head.castShadow = true;
  p.add(head);

  const hat = new THREE.Mesh(new THREE.ConeGeometry(0.29, 0.28, 16), hatMat);
  hat.position.y = 1.66;
  hat.castShadow = true;
  p.add(hat);

  const hatBand = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.032, 8, 18), trimMat);
  hatBand.rotation.x = Math.PI / 2;
  hatBand.position.y = 1.56;
  p.add(hatBand);

  return p;
}

export function SteppeWorldPage({ onNavigate }: { onNavigate: (dest: NavDestination) => void }) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [collectedIds, setCollectedIds] = useState<string[]>([]);
  const [activeWord, setActiveWord] = useState<LanternWord | null>(null);
  const [muted, setMuted] = useState(false);
  const [dockOpen, setDockOpen] = useState(false);
  const [softwareGl, setSoftwareGl] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  const collectedRef = useRef<Set<string>>(new Set());
  const mutedRef = useRef(false);
  const keysRef = useRef<Record<string, boolean>>({});
  const playerPosRef = useRef(new THREE.Vector3(0, 0, 10.5));
  const resetTriggerRef = useRef(0);

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  const speakKazakh = async (text: string) => {
    setSpeaking(true);
    try {
      const resp = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, slow: true }),
      });
      const data = (await resp.json()) as { audioBase64?: string };
      if (data.audioBase64) {
        const audio = new Audio(`data:audio/wav;base64,${data.audioBase64}`);
        await audio.play();
      }
    } catch {
      // Silently ignore if audio cannot play
    } finally {
      setSpeaking(false);
    }
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xcde0e7);
    scene.fog = new THREE.FogExp2(0xd8e6ea, 0.011);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const camera = new THREE.PerspectiveCamera(52, width / height, 0.2, 220);
    camera.position.set(11, 8.5, 17);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    const gl = renderer.getContext();
    const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = debugInfo ? String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) || '') : '';
    const isSoftware = /swiftshader|llvmpipe|software/i.test(rendererStr);
    setSoftwareGl(isSoftware);

    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftware ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = !isSoftware;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI * 0.47;
    controls.minDistance = 4;
    controls.maxDistance = 32;
    controls.target.set(0, 1.4, 2);

    // Golden-hour steppe lighting
    const hemi = new THREE.HemisphereLight(0xd9efff, 0x8b7e5a, 0.85);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff1d6, 1.85);
    sun.position.set(22, 28, 18);
    sun.castShadow = !isSoftware;
    if (!isSoftware) {
      sun.shadow.mapSize.set(2048, 2048);
      sun.shadow.camera.left = -24;
      sun.shadow.camera.right = 24;
      sun.shadow.camera.top = 24;
      sun.shadow.camera.bottom = -24;
      sun.shadow.bias = -0.0003;
      sun.shadow.normalBias = 0.025;
    }
    scene.add(sun);

    // Rolling steppe ground plane
    const groundGeo = new THREE.CircleGeometry(110, 72);
    const groundMat = new THREE.MeshStandardMaterial({ color: 0x8fa365, roughness: 0.96, metalness: 0 });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    // Sandy stone courtyard circle around the yurt
    const yard = new THREE.Mesh(
      new THREE.CircleGeometry(6.8, 48),
      new THREE.MeshStandardMaterial({ color: 0xd4c6a3, roughness: 0.92 })
    );
    yard.rotation.x = -Math.PI / 2;
    yard.position.y = 0.02;
    yard.receiveShadow = true;
    scene.add(yard);

    // Distant snow-capped Tian Shan mountain ridge
    const mountainGroup = new THREE.Group();
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x5c717a, roughness: 0.92 });
    const snowMat = new THREE.MeshStandardMaterial({ color: 0xf4f7f8, roughness: 0.8 });
    for (let i = 0; i < 20; i++) {
      const angle = (i / 20) * Math.PI * 2;
      const dist = 62 + (i % 3) * 7;
      const h = 16 + ((i * 7) % 14);
      const r = 13 + ((i * 5) % 8);
      const peak = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), rockMat);
      peak.position.set(Math.cos(angle) * dist, h * 0.45, Math.sin(angle) * dist);
      peak.rotation.y = i * 0.8;
      mountainGroup.add(peak);

      const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.42, h * 0.36, 7), snowMat);
      cap.position.set(peak.position.x, h * 0.78, peak.position.z);
      cap.rotation.y = peak.rotation.y;
      mountainGroup.add(cap);
    }
    scene.add(mountainGroup);

    // Centerpiece Kazakh Yurt
    const yurt = buildKazakhYurt();
    scene.add(yurt);

    // Dombra prop beside the doorway
    const dombra = buildDombraProp();
    dombra.position.set(-2.9, 0, 4.1);
    dombra.rotation.y = 0.45;
    scene.add(dombra);

    // Campfire pit with warm flickering point light
    const fireGroup = new THREE.Group();
    fireGroup.position.set(3.6, 0, 6.4);
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x77736a, roughness: 0.92 });
    for (let i = 0; i < 8; i++) {
      const st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 0), stoneMat);
      const a = (i / 8) * Math.PI * 2;
      st.position.set(Math.cos(a) * 0.62, 0.14, Math.sin(a) * 0.62);
      st.castShadow = true;
      fireGroup.add(st);
    }
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.32, 0.85, 8),
      new THREE.MeshStandardMaterial({ color: 0xffa62b, emissive: 0xff6b00, emissiveIntensity: 1.5, roughness: 0.4 })
    );
    flame.position.y = 0.46;
    fireGroup.add(flame);
    const fireLight = new THREE.PointLight(0xff9b3d, 6, 12, 1.8);
    fireLight.position.set(0, 1.1, 0);
    fireGroup.add(fireLight);
    scene.add(fireGroup);

    // Pine trees ringing the steppe meadow
    const treePositions: Array<[number, number, number]> = [
      [-12, -8, 1.2], [-15, -2, 1.0], [-14, 7, 1.1], [-9, 13, 0.95],
      [13, -9, 1.3], [16, -2, 1.05], [14, 8, 1.15], [9, 13, 0.9],
      [-4, -18, 1.4], [5, -19, 1.25], [1, -22, 1.55],
    ];
    for (const [tx, tz, ts] of treePositions) {
      const t = buildPineTree(ts);
      t.position.set(tx, 0, tz);
      scene.add(t);
    }

    // InstancedMesh steppe grass tufts (performance-friendly)
    const grassCount = isSoftware ? 120 : 280;
    const grassGeo = new THREE.ConeGeometry(0.11, 0.55, 5);
    const grassMat = new THREE.MeshStandardMaterial({ color: 0x6f8c46, roughness: 0.95 });
    const grassMesh = new THREE.InstancedMesh(grassGeo, grassMat, grassCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < grassCount; i++) {
      const angle = (i * 2.39996) % (Math.PI * 2);
      const radius = 8 + Math.sqrt(i / grassCount) * 28;
      dummy.position.set(Math.cos(angle) * radius, 0.22, Math.sin(angle) * radius);
      dummy.rotation.y = (i * 1.1) % (Math.PI * 2);
      const s = 0.7 + ((i * 17) % 10) * 0.08;
      dummy.scale.set(s, s * 1.1, s);
      dummy.updateMatrix();
      grassMesh.setMatrixAt(i, dummy.matrix);
    }
    grassMesh.instanceMatrix.needsUpdate = true;
    scene.add(grassMesh);

    // Collectible Kazakh Word Lanterns
    const postMat = new THREE.MeshStandardMaterial({ color: 0x4b3624, roughness: 0.85 });
    const lanternMeshes = new Map<string, { group: THREE.Group; orb: THREE.Mesh; ring: THREE.Mesh }>();

    for (const word of STEPPE_WORDS) {
      const g = new THREE.Group();
      g.position.set(word.x, 0, word.z);

      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 1.5, 10), postMat);
      post.position.y = 0.75;
      post.castShadow = true;
      g.add(post);

      const orbMat = new THREE.MeshStandardMaterial({
        color: 0xffdf99,
        emissive: 0xc59a57,
        emissiveIntensity: 1.35,
        roughness: 0.2,
        metalness: 0.2,
      });
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 1), orbMat);
      orb.position.y = 1.95;
      g.add(orb);

      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.7, 0.05, 8, 24),
        new THREE.MeshStandardMaterial({ color: 0x9b7845, emissive: 0x9b7845, emissiveIntensity: 0.5 })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.05;
      g.add(ring);

      scene.add(g);
      lanternMeshes.set(word.id, { group: g, orb, ring });
    }

    // Player Traveler
    const traveler = buildTraveler();
    traveler.position.copy(playerPosRef.current);
    scene.add(traveler);

    // Keyboard listeners
    const onKeyDown = (e: KeyboardEvent) => {
      keysRef.current[e.code] = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const clock = new THREE.Clock();
    let lastReset = resetTriggerRef.current;
    let rafId = 0;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      if (resetTriggerRef.current !== lastReset) {
        lastReset = resetTriggerRef.current;
        playerPosRef.current.set(0, 0, 10.5);
        for (const [, m] of lanternMeshes) {
          (m.orb.material as THREE.MeshStandardMaterial).emissive.setHex(0xc59a57);
          (m.orb.material as THREE.MeshStandardMaterial).emissiveIntensity = 1.35;
          m.ring.visible = true;
        }
      }

      // Movement input
      const keys = keysRef.current;
      const forward = (keys['KeyW'] || keys['ArrowUp'] ? 1 : 0) - (keys['KeyS'] || keys['ArrowDown'] ? 1 : 0);
      const strafe = (keys['KeyD'] || keys['ArrowRight'] ? 1 : 0) - (keys['KeyA'] || keys['ArrowLeft'] ? 1 : 0);
      if (forward !== 0 || strafe !== 0) {
        const camDir = new THREE.Vector3();
        camera.getWorldDirection(camDir);
        camDir.y = 0;
        camDir.normalize();
        const right = new THREE.Vector3().crossVectors(camDir, new THREE.Vector3(0, 1, 0)).normalize();
        const move = new THREE.Vector3()
          .addScaledVector(camDir, forward)
          .addScaledVector(right, strafe)
          .normalize()
          .multiplyScalar(7.5 * dt);

        const next = playerPosRef.current.clone().add(move);
        // Simple collision radius around yurt & world bounds
        const distFromYurt = Math.hypot(next.x, next.z);
        if (distFromYurt > 4.9 && distFromYurt < 24) {
          playerPosRef.current.copy(next);
          camera.position.add(move);
          controls.target.add(move);
        }
        traveler.rotation.y = Math.atan2(move.x, move.z);
        traveler.position.y = Math.abs(Math.sin(elapsed * 10)) * 0.14;
      } else {
        traveler.position.y = THREE.MathUtils.lerp(traveler.position.y, 0, 0.18);
      }

      traveler.position.x = playerPosRef.current.x;
      traveler.position.z = playerPosRef.current.z;

      // Animate flame
      flame.scale.y = 0.85 + Math.sin(elapsed * 12) * 0.18;
      fireLight.intensity = 5.4 + Math.sin(elapsed * 9) * 1.1;

      // Animate & check collectibles
      for (const word of STEPPE_WORDS) {
        const m = lanternMeshes.get(word.id);
        if (!m) continue;
        const done = collectedRef.current.has(word.id);
        m.orb.position.y = 1.95 + Math.sin(elapsed * 2.4 + word.x) * 0.14;
        m.orb.rotation.y += dt * (done ? 0.5 : 1.5);
        if (!done) {
          const d = Math.hypot(playerPosRef.current.x - word.x, playerPosRef.current.z - word.z);
          if (d < 1.65) {
            collectedRef.current.add(word.id);
            (m.orb.material as THREE.MeshStandardMaterial).emissive.setHex(0x1f8a5b);
            (m.orb.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.7;
            m.ring.visible = false;
            playChime(mutedRef.current, 520 + collectedRef.current.size * 45);
            setCollectedIds(Array.from(collectedRef.current));
            setActiveWord(word);
          }
        }
      }

      controls.update();
      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', onResize);
      controls.dispose();
      envTarget.dispose();
      pmrem.dispose();
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry.dispose();
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((mat) => mat.dispose());
          } else {
            mesh.material.dispose();
          }
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const handleReset = () => {
    collectedRef.current.clear();
    setCollectedIds([]);
    setActiveWord(null);
    resetTriggerRef.current += 1;
  };

  const holdKey = (code: string, down: boolean) => {
    keysRef.current[code] = down;
  };

  const questDone = collectedIds.length === STEPPE_WORDS.length;

  return (
    <div className="relative w-full h-[calc(100vh-4rem)] min-h-[540px] overflow-hidden bg-[#CDE0E7] select-none">
      {/* WebGL Mount */}
      <div ref={mountRef} className="w-full h-full" />

      {/* Minimal Top HUD (no backdrop-filter over WebGL) */}
      <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 pointer-events-none">
        <div className="flex items-center gap-2 pointer-events-auto">
          <button
            type="button"
            onClick={() => onNavigate('ailab')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#173F35] text-white text-xs font-bold border border-[#9B7845] cursor-pointer shadow-md"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back</span>
          </button>
          <div className="px-3 py-2 rounded-lg bg-[#173F35] text-white text-xs font-bold border border-[#9B7845] shadow-md flex items-center gap-2">
            <Compass className="w-3.5 h-3.5 text-[#E7D8BE]" />
            <span>Steppe Word Quest: {collectedIds.length} / {STEPPE_WORDS.length}</span>
          </div>
        </div>

        <div className="flex items-center gap-2 pointer-events-auto">
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            aria-label={muted ? 'Unmute chimes' : 'Mute chimes'}
            className="p-2 rounded-lg bg-[#173F35] text-white border border-[#9B7845] cursor-pointer shadow-md"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={handleReset}
            aria-label="Reset quest"
            className="p-2 rounded-lg bg-[#173F35] text-white border border-[#9B7845] cursor-pointer shadow-md"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Discovered Word Card */}
      {activeWord && (
        <div className="absolute top-16 left-3 right-3 sm:right-auto sm:w-80 rounded-xl bg-white border-2 border-[#9B7845] p-4 shadow-xl space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#9B7845]">
              {questDone ? 'Quest Complete!' : 'Lantern Discovered'}
            </span>
            <button
              type="button"
              onClick={() => setActiveWord(null)}
              className="text-xs font-bold text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              Close
            </button>
          </div>
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-2xl font-bold text-[#173F35] font-display">{activeWord.kz}</div>
              <div className="text-xs text-[#9B7845] font-semibold">{activeWord.translit}</div>
            </div>
            <button
              type="button"
              onClick={() => void speakKazakh(activeWord.kz)}
              disabled={speaking}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#173F35] text-white text-xs font-semibold cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>Listen</span>
            </button>
          </div>
          <div className="text-sm font-bold text-slate-900">{activeWord.en}</div>
          <p className="text-xs text-slate-600 leading-relaxed">{activeWord.tip}</p>
          {questDone && (
            <div className="flex items-center gap-2 pt-1 text-xs font-bold text-emerald-700">
              <Trophy className="w-4 h-4" />
              <span>Тамаша! You collected all 8 Kazakh words.</span>
            </div>
          )}
        </div>
      )}

      {/* Touch D-Pad (mobile-friendly) */}
      <div className="absolute bottom-14 right-3 grid grid-cols-3 gap-1 sm:hidden">
        <div />
        <button
          type="button"
          onPointerDown={() => holdKey('KeyW', true)}
          onPointerUp={() => holdKey('KeyW', false)}
          onPointerLeave={() => holdKey('KeyW', false)}
          className="w-11 h-11 rounded-lg bg-[#173F35] text-white text-sm font-bold border border-[#9B7845] shadow-md"
        >
          ▲
        </button>
        <div />
        <button
          type="button"
          onPointerDown={() => holdKey('KeyA', true)}
          onPointerUp={() => holdKey('KeyA', false)}
          onPointerLeave={() => holdKey('KeyA', false)}
          className="w-11 h-11 rounded-lg bg-[#173F35] text-white text-sm font-bold border border-[#9B7845] shadow-md"
        >
          ◀
        </button>
        <button
          type="button"
          onPointerDown={() => holdKey('KeyS', true)}
          onPointerUp={() => holdKey('KeyS', false)}
          onPointerLeave={() => holdKey('KeyS', false)}
          className="w-11 h-11 rounded-lg bg-[#173F35] text-white text-sm font-bold border border-[#9B7845] shadow-md"
        >
          ▼
        </button>
        <button
          type="button"
          onPointerDown={() => holdKey('KeyD', true)}
          onPointerUp={() => holdKey('KeyD', false)}
          onPointerLeave={() => holdKey('KeyD', false)}
          className="w-11 h-11 rounded-lg bg-[#173F35] text-white text-sm font-bold border border-[#9B7845] shadow-md"
        >
          ▶
        </button>
      </div>

      {/* Collapsible Bottom Controls & Word Dock */}
      <div className="absolute bottom-3 left-3 max-w-md">
        <button
          type="button"
          onClick={() => setDockOpen((o) => !o)}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#173F35] text-white text-xs font-bold border border-[#9B7845] cursor-pointer shadow-md"
        >
          <span>WASD / Arrows to walk · Drag to orbit</span>
          {dockOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
        </button>
        {dockOpen && (
          <div className="mt-2 rounded-xl bg-white border border-[#E2DDD0] p-3 shadow-xl space-y-2 max-h-52 overflow-y-auto">
            <div className="text-[11px] font-bold text-[#173F35]">
              Steppe Vocabulary Lanterns ({softwareGl ? 'compat render' : 'full PBR'})
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {STEPPE_WORDS.map((w) => {
                const found = collectedIds.includes(w.id);
                return (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => found && setActiveWord(w)}
                    className={`rounded-lg px-2.5 py-1.5 text-left text-[11px] border ${
                      found
                        ? 'bg-[#E9F3EE] border-[#173F35]/30 text-[#173F35] font-semibold cursor-pointer'
                        : 'bg-[#F5F5F0] border-[#E2DDD0] text-slate-400'
                    }`}
                  >
                    {found ? `${w.kz} · ${w.en}` : '??? (unfound)'}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
