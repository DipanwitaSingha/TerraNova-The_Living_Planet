import * as THREE from 'three';
import { CONTINENT_POLYGONS, TECTONIC_PLATES } from '../data/earthBoundaries';
import { FORMATIONS } from '../data/formations';

export type GlobeVisualMode = 'satellite' | 'geological' | 'heatmap';

function projectLngLat(lng: number, lat: number, width: number, height: number): [number, number] {
  const x = ((lng + 180) / 360) * width;
  const y = ((90 - lat) / 180) * height;
  return [x, y];
}

function drawPolygon(
  ctx: CanvasRenderingContext2D,
  coords: [number, number][],
  width: number,
  height: number
) {
  if (coords.length === 0) return;
  ctx.beginPath();
  coords.forEach(([lng, lat], idx) => {
    const [x, y] = projectLngLat(lng, lat, width, height);
    if (idx === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.closePath();
}

export function createEarthTextures(
  mode: GlobeVisualMode,
  maxAnisotropy: number
): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  cloudMap: THREE.CanvasTexture;
} {
  const width = 2048;
  const height = 1024;

  // 1. Albedo / Visual Mode Canvas
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  // 2. Bump / Elevation Canvas
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = width;
  bumpCanvas.height = height;
  const bCtx = bumpCanvas.getContext('2d')!;

  // 3. Roughness Canvas (oceans glossy, continents matte)
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = width;
  roughCanvas.height = height;
  const rCtx = roughCanvas.getContext('2d')!;

  // Ocean Base
  if (mode === 'satellite') {
    const oceanGrad = ctx.createLinearGradient(0, 0, 0, height);
    oceanGrad.addColorStop(0, '#0C2438');
    oceanGrad.addColorStop(0.18, '#082742');
    oceanGrad.addColorStop(0.5, '#073154');
    oceanGrad.addColorStop(0.82, '#082742');
    oceanGrad.addColorStop(1, '#0C2438');
    ctx.fillStyle = oceanGrad;
  } else if (mode === 'geological') {
    ctx.fillStyle = '#07111F';
  } else {
    ctx.fillStyle = '#070B14';
  }
  ctx.fillRect(0, 0, width, height);

  bCtx.fillStyle = '#141414';
  bCtx.fillRect(0, 0, width, height);

  rCtx.fillStyle = '#404040'; // ocean specular
  rCtx.fillRect(0, 0, width, height);

  // Subtle oceanic bathymetry ridges / noise bands
  for (let i = 0; i < 420; i++) {
    const rx = ((i * 7919) % width);
    const ry = ((i * 3571) % height);
    const rad = 18 + (i % 65);
    const g = ctx.createRadialGradient(rx, ry, 2, rx, ry, rad);
    if (mode === 'satellite') {
      g.addColorStop(0, 'rgba(18, 78, 122, 0.14)');
      g.addColorStop(1, 'rgba(7, 49, 84, 0)');
    } else {
      g.addColorStop(0, 'rgba(14, 116, 144, 0.08)');
      g.addColorStop(1, 'rgba(7, 17, 31, 0)');
    }
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(rx, ry, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // Latitude / Longitude graticule
  ctx.strokeStyle = mode === 'satellite' ? 'rgba(148, 163, 184, 0.07)' : 'rgba(56, 189, 248, 0.12)';
  ctx.lineWidth = 1;
  for (let lng = -150; lng <= 150; lng += 30) {
    const [x] = projectLngLat(lng, 0, width, height);
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let lat = -60; lat <= 60; lat += 30) {
    const [, y] = projectLngLat(0, lat, width, height);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  // Draw Continents
  for (const poly of CONTINENT_POLYGONS) {
    drawPolygon(ctx, poly.coords, width, height);

    if (mode === 'satellite') {
      if (poly.biome === 'ice') {
        ctx.fillStyle = '#DCE8F2';
      } else if (poly.biome === 'arid') {
        ctx.fillStyle = '#8F7755';
      } else if (poly.biome === 'tropical') {
        ctx.fillStyle = '#25533E';
      } else if (poly.biome === 'boreal') {
        ctx.fillStyle = '#3B5249';
      } else {
        ctx.fillStyle = '#2F5746';
      }
    } else if (mode === 'geological') {
      ctx.fillStyle = poly.biome === 'ice' ? '#2B3E54' : '#18283B';
    } else {
      ctx.fillStyle = '#141E2E';
    }
    ctx.fill();

    // Continental shelf glow & crisp coastline
    ctx.strokeStyle =
      mode === 'satellite'
        ? 'rgba(56, 189, 248, 0.25)'
        : mode === 'geological'
        ? 'rgba(56, 189, 248, 0.55)'
        : 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = mode === 'geological' ? 2.2 : 1.5;
    ctx.stroke();

    // Bump & Roughness land fill
    drawPolygon(bCtx, poly.coords, width, height);
    bCtx.fillStyle = poly.biome === 'ice' ? '#909090' : '#6A6A6A';
    bCtx.fill();

    drawPolygon(rCtx, poly.coords, width, height);
    rCtx.fillStyle = poly.biome === 'ice' ? '#A8A8A8' : '#D8D8D8';
    rCtx.fill();
  }

  // Geographic Climate & Biome Shading Overlays (Satellite mode)
  if (mode === 'satellite') {
    const biomePatches: { lng: number; lat: number; rx: number; ry: number; color: string; elev?: boolean }[] = [
      // Sahara & Arabian sand belts
      { lng: 12, lat: 23, rx: 190, ry: 70, color: 'rgba(196, 152, 92, 0.65)' },
      { lng: 46, lat: 22, rx: 95, ry: 55, color: 'rgba(196, 148, 88, 0.65)' },
      // Gobi & Tibetan Highlands
      { lng: 102, lat: 42, rx: 100, ry: 40, color: 'rgba(170, 138, 92, 0.55)' },
      { lng: 86, lat: 32, rx: 110, ry: 45, color: 'rgba(205, 218, 232, 0.72)', elev: true },
      // Amazon & Congo Rainforests
      { lng: -62, lat: -4, rx: 120, ry: 70, color: 'rgba(22, 92, 54, 0.7)' },
      { lng: 22, lat: 0, rx: 85, ry: 50, color: 'rgba(24, 90, 56, 0.68)' },
      // Australian Outback
      { lng: 133, lat: -25, rx: 110, ry: 55, color: 'rgba(176, 114, 72, 0.6)' },
      // Andes & Rockies high ridges
      { lng: -70, lat: -22, rx: 28, ry: 150, color: 'rgba(180, 175, 165, 0.55)', elev: true },
      { lng: -108, lat: 43, rx: 45, ry: 110, color: 'rgba(155, 162, 168, 0.5)', elev: true },
      // Siberian / Boreal greens
      { lng: 95, lat: 60, rx: 240, ry: 65, color: 'rgba(38, 74, 58, 0.55)' },
    ];

    for (const p of biomePatches) {
      const [px, py] = projectLngLat(p.lng, p.lat, width, height);
      const grad = ctx.createRadialGradient(px, py, 8, px, py, Math.max(p.rx, p.ry));
      grad.addColorStop(0, p.color);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.save();
      ctx.translate(px, py);
      ctx.scale(1, p.ry / p.rx);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, p.rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      if (p.elev) {
        const bGrad = bCtx.createRadialGradient(px, py, 5, px, py, Math.max(p.rx, p.ry));
        bGrad.addColorStop(0, 'rgba(245,245,245,0.85)');
        bGrad.addColorStop(1, 'rgba(110,110,110,0)');
        bCtx.fillStyle = bGrad;
        bCtx.beginPath();
        bCtx.arc(px, py, p.rx, 0, Math.PI * 2);
        bCtx.fill();
      }
    }
  }

  // Tectonic Plate Boundaries (Geological mode + subtle in heatmap)
  if (mode === 'geological' || mode === 'heatmap') {
    for (const plate of TECTONIC_PLATES) {
      ctx.beginPath();
      plate.path.forEach(([lng, lat], i) => {
        const [x, y] = projectLngLat(lng, lat, width, height);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.strokeStyle =
        plate.type === 'Subduction'
          ? 'rgba(239, 68, 68, 0.78)'
          : 'rgba(245, 158, 11, 0.72)';
      ctx.lineWidth = mode === 'geological' ? 3.0 : 1.6;
      if (plate.type === 'Divergent') ctx.setLineDash([8, 6]);
      else ctx.setLineDash([]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  // Global Risk Heatmap Overlay
  if (mode === 'heatmap') {
    for (const f of FORMATIONS) {
      const [fx, fy] = projectLngLat(f.lng, f.lat, width, height);
      const radius = 55 + (f.baselineScores.overall / 100) * 65;
      const g = ctx.createRadialGradient(fx, fy, 4, fx, fy, radius);
      if (f.overallTier === 'EXTREME') {
        g.addColorStop(0, 'rgba(239, 68, 68, 0.78)');
        g.addColorStop(0.5, 'rgba(245, 158, 11, 0.35)');
      } else if (f.overallTier === 'HIGH') {
        g.addColorStop(0, 'rgba(245, 158, 11, 0.72)');
        g.addColorStop(0.5, 'rgba(245, 158, 11, 0.25)');
      } else {
        g.addColorStop(0, 'rgba(16, 185, 129, 0.55)');
        g.addColorStop(0.5, 'rgba(6, 182, 212, 0.2)');
      }
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(fx, fy, radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 4. Procedural Atmospheric Cloud Veil
  const cloudCanvas = document.createElement('canvas');
  cloudCanvas.width = 1024;
  cloudCanvas.height = 512;
  const cCtx = cloudCanvas.getContext('2d')!;
  cCtx.clearRect(0, 0, 1024, 512);
  for (let i = 0; i < 240; i++) {
    const cx = ((i * 4999) % 1024);
    const cy = ((i * 2311) % 512);
    const rx = 28 + (i % 70);
    const ry = 8 + (i % 18);
    const cg = cCtx.createRadialGradient(cx, cy, 2, cx, cy, rx);
    cg.addColorStop(0, 'rgba(240, 248, 255, 0.22)');
    cg.addColorStop(1, 'rgba(240, 248, 255, 0)');
    cCtx.save();
    cCtx.translate(cx, cy);
    cCtx.scale(1, ry / rx);
    cCtx.fillStyle = cg;
    cCtx.beginPath();
    cCtx.arc(0, 0, rx, 0, Math.PI * 2);
    cCtx.fill();
    cCtx.restore();
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.anisotropy = maxAnisotropy;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.anisotropy = maxAnisotropy;

  const cloudMap = new THREE.CanvasTexture(cloudCanvas);
  cloudMap.colorSpace = THREE.SRGBColorSpace;
  cloudMap.anisotropy = maxAnisotropy;

  return { map, bumpMap, roughnessMap, cloudMap };
}
