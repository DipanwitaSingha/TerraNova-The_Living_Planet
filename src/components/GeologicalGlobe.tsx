import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ChevronDown, ChevronUp, RotateCcw, Pause, Play, Radio } from 'lucide-react';
import type {
  GeologicalCategory,
  GeologicalFormation,
  LiveEarthquake,
  LiveNaturalEvent,
} from '../types/geology';
import { CATEGORY_COLORS } from '../data/formations';
import { CONTINENT_LABELS } from '../data/earthBoundaries';
import { createEarthTextures, type GlobeVisualMode } from '../utils/earthTextures';

interface GeologicalGlobeProps {
  formations: GeologicalFormation[];
  selectedFormation: GeologicalFormation | null;
  activeCategory: GeologicalCategory | 'All';
  earthquakes: LiveEarthquake[];
  naturalEvents: LiveNaturalEvent[];
  onSelectFormation: (formation: GeologicalFormation) => void;
}

const GLOBE_RADIUS = 2.0;

// Reusable math scratch variables outside frame loop (zero GC)
const _v3 = new THREE.Vector3();
const _camDir = new THREE.Vector3();
const _targetCamPos = new THREE.Vector3();
const _desiredPos = new THREE.Vector3();

function latLngToVec3(lat: number, lng: number, radius: number, out = new THREE.Vector3()): THREE.Vector3 {
  const phi = ((lng + 180) * Math.PI) / 180;
  const theta = ((90 - lat) * Math.PI) / 180;
  out.set(
    -radius * Math.cos(phi) * Math.sin(theta),
    radius * Math.cos(theta),
    radius * Math.sin(phi) * Math.sin(theta)
  );
  return out;
}

interface ProjectedLabel {
  id: string;
  text: string;
  subtext?: string;
  x: number;
  y: number;
  kind: 'continent' | 'ocean' | 'formation' | 'selected';
  color?: string;
}

export const GeologicalGlobe: React.FC<GeologicalGlobeProps> = ({
  formations,
  selectedFormation,
  activeCategory,
  earthquakes,
  naturalEvents,
  onSelectFormation,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [visualMode, setVisualMode] = useState<GlobeVisualMode>('satellite');
  const [showLiveHazards, setShowLiveHazards] = useState(true);
  const [autoRotate, setAutoRotate] = useState(true);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const [hoveredInfo, setHoveredInfo] = useState<{
    title: string;
    subtitle: string;
    x: number;
    y: number;
  } | null>(null);
  const [labels, setLabels] = useState<ProjectedLabel[]>([]);

  // Mutable refs for Three.js loop access without tearing down WebGL context
  const onSelectRef = useRef(onSelectFormation);
  onSelectRef.current = onSelectFormation;

  const formationsRef = useRef(formations);
  formationsRef.current = formations;

  const selectedRef = useRef(selectedFormation);
  selectedRef.current = selectedFormation;

  const activeCategoryRef = useRef(activeCategory);
  activeCategoryRef.current = activeCategory;

  const autoRotateRef = useRef(autoRotate);
  autoRotateRef.current = autoRotate;

  const showHazardsRef = useRef(showLiveHazards);
  showHazardsRef.current = showLiveHazards;

  // Imperative handles exposed from setup effect
  const sceneHandlesRef = useRef<{
    applyMode: (mode: GlobeVisualMode) => void;
    syncMarkers: () => void;
    syncHazards: () => void;
    flyTo: (lat: number, lng: number, distance?: number) => void;
    resetView: () => void;
  } | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = container.clientWidth || 900;
    const height = container.clientHeight || 600;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050912);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    // Start facing Africa / Europe / Indian Ocean
    latLngToVec3(20, 22, 5.4, camera.position);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    // Studio Environment Reflection
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    // 3-Point Orbital Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0xa5f3fc, 0x0f172a, 0.9);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff6e5, 2.2);
    sunLight.position.set(8, 4, 6);
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.85);
    rimLight.position.set(-7, -3, -6);
    scene.add(rimLight);

    // Deep Space Starfield
    const starCount = 1100;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const r = 24 + (i % 15);
      const u = ((i * 7919) % 1000) / 1000;
      const v = ((i * 3571) % 1000) / 1000;
      const theta = 2 * Math.PI * u;
      const phi = Math.acos(2 * v - 1);
      starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPositions[i * 3 + 1] = r * Math.cos(phi);
      starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0xcbd5e1,
      size: 0.065,
      transparent: true,
      opacity: 0.72,
    });
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);

    // Earth Globe Sphere + Cloud Layer + Atmosphere Fresnel Halo
    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
    let currentTextures = createEarthTextures('satellite', maxAnisotropy);

    const earthGeo = new THREE.SphereGeometry(GLOBE_RADIUS, 72, 48);
    const earthMat = new THREE.MeshStandardMaterial({
      map: currentTextures.map,
      bumpMap: currentTextures.bumpMap,
      bumpScale: 0.035,
      roughnessMap: currentTextures.roughnessMap,
      roughness: 0.75,
      metalness: 0.08,
    });
    const earthMesh = new THREE.Mesh(earthGeo, earthMat);
    scene.add(earthMesh);

    const cloudGeo = new THREE.SphereGeometry(GLOBE_RADIUS * 1.011, 56, 36);
    const cloudMat = new THREE.MeshStandardMaterial({
      map: currentTextures.cloudMap,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
      roughness: 0.9,
    });
    const cloudMesh = new THREE.Mesh(cloudGeo, cloudMat);
    scene.add(cloudMesh);

    // Atmospheric Fresnel Glow
    const atmosGeo = new THREE.SphereGeometry(GLOBE_RADIUS * 1.085, 56, 36);
    const atmosMat = new THREE.ShaderMaterial({
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vWorldPos;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          vec4 worldPos = modelMatrix * vec4(position, 1.0);
          vWorldPos = worldPos.xyz;
          gl_Position = projectionMatrix * viewMatrix * worldPos;
        }
      `,
      fragmentShader: `
        varying vec3 vNormal;
        varying vec3 vWorldPos;
        void main() {
          vec3 viewDir = normalize(cameraPosition - vWorldPos);
          float rim = clamp(0.62 - dot(vNormal, viewDir), 0.0, 1.0);
          float glow = pow(rim, 3.0);
          gl_FragColor = vec4(0.08, 0.68, 0.92, glow * 0.55);
        }
      `,
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
    });
    const atmosMesh = new THREE.Mesh(atmosGeo, atmosMat);
    scene.add(atmosMesh);

    // Marker & Live Hazard Groups
    const markerGroup = new THREE.Group();
    const hazardGroup = new THREE.Group();
    scene.add(markerGroup);
    scene.add(hazardGroup);

    const clickableMarkers: THREE.Mesh[] = [];
    const markerGeo = new THREE.SphereGeometry(0.036, 14, 14);
    const ringGeo = new THREE.RingGeometry(0.052, 0.072, 24);
    const eqGeo = new THREE.RingGeometry(0.045, 0.068, 20);
    const eonetGeo = new THREE.OctahedronGeometry(0.038, 0);

    // Selected beacon highlight ring
    const focusRingMat = new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    });
    const focusRing = new THREE.Mesh(new THREE.RingGeometry(0.08, 0.115, 32), focusRingMat);
    focusRing.visible = false;
    scene.add(focusRing);

    const syncMarkers = () => {
      while (markerGroup.children.length > 0) {
        const child = markerGroup.children[0] as THREE.Mesh;
        markerGroup.remove(child);
        if (child.material && !Array.isArray(child.material)) child.material.dispose();
      }
      clickableMarkers.length = 0;

      const list = formationsRef.current;
      const catFilter = activeCategoryRef.current;
      const sel = selectedRef.current;

      for (const f of list) {
        const isMatched = catFilter === 'All' || f.category === catFilter;
        const isSelected = sel?.id === f.id;
        const hexColor = CATEGORY_COLORS[f.category];

        const mat = new THREE.MeshStandardMaterial({
          color: hexColor,
          emissive: hexColor,
          emissiveIntensity: isSelected ? 1.4 : isMatched ? 0.65 : 0.15,
          roughness: 0.35,
          metalness: 0.2,
          transparent: !isMatched,
          opacity: isMatched ? 1.0 : 0.22,
        });

        const marker = new THREE.Mesh(markerGeo, mat);
        latLngToVec3(f.lat, f.lng, GLOBE_RADIUS * 1.014, marker.position);
        marker.scale.setScalar(isSelected ? 1.55 : isMatched ? 1.0 : 0.65);
        marker.userData = { formation: f, kind: 'formation' };
        markerGroup.add(marker);
        if (isMatched) clickableMarkers.push(marker);

        if (isMatched) {
          const rMat = new THREE.MeshBasicMaterial({
            color: hexColor,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: isSelected ? 0.9 : 0.38,
            depthWrite: false,
          });
          const ring = new THREE.Mesh(ringGeo, rMat);
          latLngToVec3(f.lat, f.lng, GLOBE_RADIUS * 1.012, ring.position);
          ring.lookAt(ring.position.clone().multiplyScalar(2));
          markerGroup.add(ring);
        }
      }

      if (sel) {
        latLngToVec3(sel.lat, sel.lng, GLOBE_RADIUS * 1.018, focusRing.position);
        focusRing.lookAt(focusRing.position.clone().multiplyScalar(2));
        focusRing.visible = true;
      } else {
        focusRing.visible = false;
      }
    };

    const eqRef = { eqs: earthquakes, evs: naturalEvents };

    const syncHazards = () => {
      while (hazardGroup.children.length > 0) {
        const child = hazardGroup.children[0] as THREE.Mesh;
        hazardGroup.remove(child);
        if (child.material && !Array.isArray(child.material)) child.material.dispose();
      }

      if (!showHazardsRef.current) return;

      for (const eq of eqRef.eqs.slice(0, 65)) {
        const color = eq.magnitude >= 5.5 ? 0xef4444 : eq.magnitude >= 4.5 ? 0xf59e0b : 0xfacc15;
        const mat = new THREE.MeshBasicMaterial({
          color,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.85,
          depthWrite: false,
        });
        const ring = new THREE.Mesh(eqGeo, mat);
        latLngToVec3(eq.lat, eq.lng, GLOBE_RADIUS * 1.016, ring.position);
        ring.lookAt(ring.position.clone().multiplyScalar(2));
        ring.scale.setScalar(0.75 + Math.max(0, eq.magnitude - 3) * 0.45);
        ring.userData = {
          kind: 'earthquake',
          title: `M${eq.magnitude.toFixed(1)} Earthquake`,
          subtitle: `${eq.place} · Depth ${eq.depthKm} km`,
        };
        hazardGroup.add(ring);
        clickableMarkers.push(ring);
      }

      for (const ev of eqRef.evs.slice(0, 35)) {
        const mat = new THREE.MeshStandardMaterial({
          color: 0xf97316,
          emissive: 0xea580c,
          emissiveIntensity: 0.9,
          roughness: 0.3,
        });
        const beacon = new THREE.Mesh(eonetGeo, mat);
        latLngToVec3(ev.lat, ev.lng, GLOBE_RADIUS * 1.022, beacon.position);
        beacon.userData = {
          kind: 'eonet',
          title: ev.title,
          subtitle: `NASA EONET · ${ev.category}`,
        };
        hazardGroup.add(beacon);
        clickableMarkers.push(beacon);
      }
    };

    const applyMode = (mode: GlobeVisualMode) => {
      const old = currentTextures;
      currentTextures = createEarthTextures(mode, maxAnisotropy);
      earthMat.map = currentTextures.map;
      earthMat.bumpMap = currentTextures.bumpMap;
      earthMat.roughnessMap = currentTextures.roughnessMap;
      cloudMat.map = currentTextures.cloudMap;
      cloudMesh.visible = mode === 'satellite';
      earthMat.needsUpdate = true;
      cloudMat.needsUpdate = true;
      old.map.dispose();
      old.bumpMap.dispose();
      old.roughnessMap.dispose();
      old.cloudMap.dispose();
    };

    // OrbitControls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 2.65;
    controls.maxDistance = 8.5;
    controls.rotateSpeed = 0.65;
    controls.zoomSpeed = 0.85;

    let flying = false;
    const flyTo = (lat: number, lng: number, distance = 3.7) => {
      latLngToVec3(lat, lng, distance, _targetCamPos);
      flying = true;
    };

    const resetView = () => {
      flyTo(20, 22, 5.4);
    };

    controls.addEventListener('start', () => {
      flying = false;
    });

    sceneHandlesRef.current = {
      applyMode,
      syncMarkers,
      syncHazards,
      flyTo,
      resetView,
    };

    syncMarkers();
    syncHazards();

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Raycasting for Click & Hover
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downPos = { x: 0, y: 0 };
    let lastHoverTs = 0;

    const updatePointer = (ev: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      return rect;
    };

    const onPointerDown = (ev: PointerEvent) => {
      downPos = { x: ev.clientX, y: ev.clientY };
    };

    const onPointerUp = (ev: PointerEvent) => {
      const dx = ev.clientX - downPos.x;
      const dy = ev.clientY - downPos.y;
      if (Math.hypot(dx, dy) > 6) return; // Dragged, not clicked

      updatePointer(ev);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickableMarkers, false);
      if (hits.length > 0) {
        const hitData = hits[0].object.userData;
        if (hitData.kind === 'formation' && hitData.formation) {
          onSelectRef.current(hitData.formation as GeologicalFormation);
        }
      }
    };

    const onPointerMove = (ev: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverTs < 45) return;
      lastHoverTs = now;

      const rect = updatePointer(ev);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickableMarkers, false);
      if (hits.length > 0) {
        const hitData = hits[0].object.userData;
        renderer.domElement.style.cursor = 'pointer';
        if (hitData.kind === 'formation' && hitData.formation) {
          const f = hitData.formation as GeologicalFormation;
          setHoveredInfo({
            title: f.name,
            subtitle: `${f.category} · ${f.country} · ${f.overallTier} RISK`,
            x: ev.clientX - rect.left,
            y: ev.clientY - rect.top,
          });
        } else if (hitData.title) {
          setHoveredInfo({
            title: hitData.title,
            subtitle: hitData.subtitle,
            x: ev.clientX - rect.left,
            y: ev.clientY - rect.top,
          });
        }
      } else {
        renderer.domElement.style.cursor = 'grab';
        setHoveredInfo(null);
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointermove', onPointerMove);

    // ResizeObserver for responsive container
    const handleResize = () => {
      const w = container.clientWidth || 900;
      const h = container.clientHeight || 600;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const ro = new ResizeObserver(handleResize);
    ro.observe(container);

    // Animation Loop with Software-WebGL Pacing
    const clock = new THREE.Clock();
    let frameId = 0;
    let labelTick = 0;
    let disposed = false;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const computeProjectedLabels = () => {
      const w = container.clientWidth || 900;
      const h = container.clientHeight || 600;
      const camDist = camera.position.length();
      _camDir.copy(camera.position).normalize();

      const next: ProjectedLabel[] = [];

      // 1. Continents & Oceans when zoomed out/mid
      if (camDist > 3.2) {
        for (const lbl of CONTINENT_LABELS) {
          latLngToVec3(lbl.lat, lbl.lng, GLOBE_RADIUS * 1.01, _v3);
          const dot = _v3.clone().normalize().dot(_camDir);
          if (dot < 0.25) continue;
          _v3.project(camera);
          const x = (_v3.x * 0.5 + 0.5) * w;
          const y = (-_v3.y * 0.5 + 0.5) * h;
          if (x < 40 || x > w - 40 || y < 30 || y > h - 40) continue;
          next.push({
            id: `geo-${lbl.name}`,
            text: lbl.name,
            x,
            y,
            kind: lbl.kind,
          });
        }
      }

      // 2. Selected formation always labeled when on front hemisphere
      const sel = selectedRef.current;
      if (sel) {
        latLngToVec3(sel.lat, sel.lng, GLOBE_RADIUS * 1.03, _v3);
        if (_v3.clone().normalize().dot(_camDir) > 0.1) {
          _v3.project(camera);
          next.push({
            id: `sel-${sel.id}`,
            text: sel.name,
            subtext: `${sel.elevationM} m · ${sel.overallTier}`,
            x: (_v3.x * 0.5 + 0.5) * w,
            y: (-_v3.y * 0.5 + 0.5) * h,
            kind: 'selected',
            color: CATEGORY_COLORS[sel.category],
          });
        }
      }

      // 3. Formation labels reveal as user zooms in (< 4.35 units)
      if (camDist < 4.35) {
        const cat = activeCategoryRef.current;
        let shown = 0;
        for (const f of formationsRef.current) {
          if (sel && f.id === sel.id) continue;
          if (cat !== 'All' && f.category !== cat) continue;
          latLngToVec3(f.lat, f.lng, GLOBE_RADIUS * 1.02, _v3);
          if (_v3.clone().normalize().dot(_camDir) < 0.35) continue;
          _v3.project(camera);
          const x = (_v3.x * 0.5 + 0.5) * w;
          const y = (-_v3.y * 0.5 + 0.5) * h;
          if (x < 40 || x > w - 40 || y < 30 || y > h - 55) continue;
          next.push({
            id: `fmt-${f.id}`,
            text: f.name.split('(')[0].trim(),
            x,
            y,
            kind: 'formation',
            color: CATEGORY_COLORS[f.category],
          });
          shown++;
          if (shown >= 14) break;
        }
      }

      setLabels(next);
    };

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.getElapsedTime();

      cloudMesh.rotation.y += dt * 0.014;

      if (flying) {
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetCamPos.x, 4.2, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetCamPos.y, 4.2, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetCamPos.z, 4.2, dt);
        if (camera.position.distanceTo(_targetCamPos) < 0.025) {
          camera.position.copy(_targetCamPos);
          flying = false;
        }
      } else if (autoRotateRef.current && !isSoftwareGl) {
        // Gentle orbital rotation around Y axis
        const angle = dt * 0.085;
        const cosA = Math.cos(angle);
        const sinA = Math.sin(angle);
        const nx = camera.position.x * cosA - camera.position.z * sinA;
        const nz = camera.position.x * sinA + camera.position.z * cosA;
        camera.position.x = nx;
        camera.position.z = nz;
      }

      if (focusRing.visible) {
        const pulse = 1.0 + Math.sin(elapsed * 3.5) * 0.18;
        focusRing.scale.setScalar(pulse);
      }

      controls.update();
      renderer.render(scene, camera);

      labelTick++;
      if (labelTick % 4 === 0) {
        computeProjectedLabels();
      }

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    computeProjectedLabels();
    if (isSoftwareGl) {
      renderer.render(scene, camera);
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);

      controls.dispose();
      earthGeo.dispose();
      earthMat.dispose();
      cloudGeo.dispose();
      cloudMat.dispose();
      atmosGeo.dispose();
      atmosMat.dispose();
      starGeo.dispose();
      starMat.dispose();
      markerGeo.dispose();
      ringGeo.dispose();
      eqGeo.dispose();
      eonetGeo.dispose();
      focusRing.geometry.dispose();
      focusRingMat.dispose();
      currentTextures.map.dispose();
      currentTextures.bumpMap.dispose();
      currentTextures.roughnessMap.dispose();
      currentTextures.cloudMap.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // React to mode changes
  useEffect(() => {
    sceneHandlesRef.current?.applyMode(visualMode);
  }, [visualMode]);

  // React to formation filter or selection changes
  useEffect(() => {
    sceneHandlesRef.current?.syncMarkers();
    if (selectedFormation) {
      sceneHandlesRef.current?.flyTo(selectedFormation.lat, selectedFormation.lng, 3.65);
    }
  }, [formations, activeCategory, selectedFormation]);

  // React to live hazards updates
  useEffect(() => {
    // Recreate hazard meshes when earthquakes/events arrive or toggle flips
    const handles = sceneHandlesRef.current;
    if (!handles) return;
    handles.syncHazards();
  }, [earthquakes, naturalEvents, showLiveHazards]);

  return (
    <div className="relative w-full h-full min-h-[540px] bg-[#050912] overflow-hidden select-none">
      {/* Isolated WebGL mount container */}
      <div ref={mountRef} className="w-full h-full" />

      {contextLost && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#060A12]/95 p-6 text-center">
          <p className="text-base font-medium text-slate-200">3D WebGL context paused</p>
          <p className="mt-1 text-sm text-slate-400">
            Hardware acceleration was interrupted. Use the 2D Geospatial Map or Explore grid below while WebGL restores.
          </p>
        </div>
      )}

      {/* Projected Geographical Labels Overlay */}
      <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
        {labels.map((lbl) => {
          if (lbl.kind === 'selected') {
            return (
              <div
                key={lbl.id}
                style={{ left: lbl.x, top: lbl.y }}
                className="absolute -translate-x-1/2 -translate-y-[145%] bg-[#0B1220]/90 border border-cyan-500/50 rounded-md px-2.5 py-1 whitespace-nowrap"
              >
                <div className="text-xs font-medium text-white">{lbl.text}</div>
                {lbl.subtext && (
                  <div className="text-[10px] font-mono text-cyan-300">{lbl.subtext}</div>
                )}
              </div>
            );
          }
          if (lbl.kind === 'formation') {
            return (
              <div
                key={lbl.id}
                style={{ left: lbl.x, top: lbl.y }}
                className="absolute -translate-x-1/2 -translate-y-[125%] text-[11px] font-medium text-slate-100 drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)] whitespace-nowrap"
              >
                {lbl.text}
              </div>
            );
          }
          return (
            <div
              key={lbl.id}
              style={{ left: lbl.x, top: lbl.y }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap ${
                lbl.kind === 'continent'
                  ? 'text-[10px] font-mono tracking-[0.2em] text-slate-300/65'
                  : 'text-[11px] italic text-sky-300/45'
              }`}
            >
              {lbl.text}
            </div>
          );
        })}

        {/* Interactive Hover Tooltip */}
        {hoveredInfo && (
          <div
            style={{ left: hoveredInfo.x + 14, top: hoveredInfo.y - 12 }}
            className="absolute z-30 bg-[#0B1220]/95 border border-slate-700 rounded-md px-3 py-1.5 pointer-events-none max-w-xs"
          >
            <div className="text-xs font-semibold text-white truncate">{hoveredInfo.title}</div>
            <div className="text-[11px] font-mono text-slate-300 truncate">{hoveredInfo.subtitle}</div>
          </div>
        )}
      </div>

      {/* Collapsible Bottom Control Dock (Zero backdrop-blur over WebGL) */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center max-w-[94vw]">
        <button
          type="button"
          onClick={() => setDockCollapsed((v) => !v)}
          className="mb-1.5 inline-flex items-center gap-1.5 rounded-t-md border border-slate-700/80 bg-[#0B1220]/95 px-3 py-1 text-[11px] font-medium text-slate-300 hover:text-white transition-colors whitespace-nowrap"
        >
          {dockCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          {dockCollapsed ? 'Show Globe Controls' : 'Hide Controls'}
        </button>

        {!dockCollapsed && (
          <div className="flex flex-wrap items-center justify-center gap-2 rounded-xl border border-slate-700/80 bg-[#0B1220]/95 px-3 py-2">
            {/* Mode Switcher */}
            <div className="flex items-center gap-1 bg-slate-900/90 p-1 rounded-lg border border-slate-800">
              {(
                [
                  { id: 'satellite', label: 'Satellite Terrain' },
                  { id: 'geological', label: 'Tectonic & Geo' },
                  { id: 'heatmap', label: 'Risk Heatmap' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setVisualMode(m.id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    visualMode === m.id
                      ? 'bg-cyan-500 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="h-5 w-px bg-slate-800 hidden sm:block" aria-hidden="true" />

            <button
              type="button"
              onClick={() => setShowLiveHazards((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                showLiveHazards
                  ? 'border-amber-500/50 bg-amber-500/15 text-amber-300'
                  : 'border-slate-700 bg-slate-900 text-slate-400 hover:text-white'
              }`}
            >
              <Radio className="w-3.5 h-3.5" />
              Live Hazards ({earthquakes.length + naturalEvents.length})
            </button>

            <button
              type="button"
              onClick={() => setAutoRotate((v) => !v)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-700 bg-slate-900 text-slate-300 hover:text-white transition-colors whitespace-nowrap"
            >
              {autoRotate ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {autoRotate ? 'Pause Spin' : 'Auto Spin'}
            </button>

            <button
              type="button"
              onClick={() => sceneHandlesRef.current?.resetView()}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-700 bg-slate-900 text-slate-300 hover:text-white transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Orbit
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
