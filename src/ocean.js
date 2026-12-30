import * as THREE from 'three';
import { BRIDGE_WIDTH } from './config.js';

function getOceanPalette(theme, timeOfDay = 'day', weather = 'clear') {
  const id = theme?.id || 'highway';
  const isWinter = Boolean(theme?.isWinter || id === 'winter');
  const isSunset = id === 'sunset';

  let palette;

  if (isWinter) {
    palette = {
      deepColor: new THREE.Color(0x0b3d5c),
      shallowColor: new THREE.Color(0x1d6f8f),
      crestColor: new THREE.Color(0x67c6e3),
      foamColor: new THREE.Color(0xf8fdff),
      specColor: new THREE.Color(0xe6f7ff),
      fogColor: new THREE.Color(0x2a6d99),
      sunDir: new THREE.Vector3(0.36, 0.58, -0.73).normalize(),
      causticStrength: 0.28,
      sparkleStrength: 1.25,
      waveAmp: 0.9
    };
  } else if (isSunset) {
    palette = {
      deepColor: new THREE.Color(0x0a2f4a),
      shallowColor: new THREE.Color(0x166b7d),
      crestColor: new THREE.Color(0xf59e0b),
      foamColor: new THREE.Color(0xfff1dc),
      specColor: new THREE.Color(0xffca6b),
      fogColor: new THREE.Color(0x7c4a55),
      sunDir: new THREE.Vector3(0.24, 0.28, -0.93).normalize(),
      causticStrength: 0.28,
      sparkleStrength: 1.5,
      waveAmp: 1.0
    };
  } else if (id === 'volcano') {
    palette = {
      deepColor: new THREE.Color(0x1c0805),
      shallowColor: new THREE.Color(0x991b1b),
      crestColor: new THREE.Color(0xf97316),
      foamColor: new THREE.Color(0xfef08a),
      specColor: new THREE.Color(0xfdba74),
      fogColor: new THREE.Color(0x5c1d18),
      sunDir: new THREE.Vector3(0.32, 0.42, -0.85).normalize(),
      causticStrength: 0.58,
      sparkleStrength: 0.95,
      waveAmp: 0.85,
      isEmissiveBiome: true
    };
  } else if (id === 'desert') {
    palette = {
      deepColor: new THREE.Color(0x78350f),
      shallowColor: new THREE.Color(0xb45309),
      crestColor: new THREE.Color(0xd97706),
      foamColor: new THREE.Color(0xfde68a),
      specColor: new THREE.Color(0xfef3c7),
      fogColor: new THREE.Color(0xe89973),
      sunDir: new THREE.Vector3(0.45, 0.56, -0.69).normalize(),
      causticStrength: 0.16,
      sparkleStrength: 0.28,
      waveAmp: 0.45
    };
  } else if (id === 'city') {
    palette = {
      deepColor: new THREE.Color(0x0f172a),
      shallowColor: new THREE.Color(0x1e293b),
      crestColor: new THREE.Color(0x334155),
      foamColor: new THREE.Color(0x64748b),
      specColor: new THREE.Color(0x94a3b8),
      fogColor: new THREE.Color(0x334155),
      sunDir: new THREE.Vector3(0.30, 0.48, -0.82).normalize(),
      causticStrength: 0.20,
      sparkleStrength: 0.78,
      waveAmp: 0.85
    };
  } else if (id === 'cyber') {
    palette = {
      deepColor: new THREE.Color(0x050816),
      shallowColor: new THREE.Color(0x1e1b4b),
      crestColor: new THREE.Color(0x06b6d4),
      foamColor: new THREE.Color(0xe879f9),
      specColor: new THREE.Color(0x22d3ee),
      fogColor: new THREE.Color(0x1e1b4b),
      sunDir: new THREE.Vector3(0.28, 0.52, -0.81).normalize(),
      causticStrength: 0.62,
      sparkleStrength: 1.45,
      waveAmp: 0.95,
      isEmissiveBiome: true
    };
  } else if (id === 'jungle') {
    palette = {
      deepColor: new THREE.Color(0x064e3b),
      shallowColor: new THREE.Color(0x059669),
      crestColor: new THREE.Color(0x34d399),
      foamColor: new THREE.Color(0xd1fae5),
      specColor: new THREE.Color(0xfef9c3),
      fogColor: new THREE.Color(0x155e4d),
      sunDir: new THREE.Vector3(0.40, 0.64, -0.65).normalize(),
      causticStrength: 0.42,
      sparkleStrength: 1.15,
      waveAmp: 0.8
    };
  } else if (id === 'industrial') {
    palette = {
      deepColor: new THREE.Color(0x0f1c24),
      shallowColor: new THREE.Color(0x1f3640),
      crestColor: new THREE.Color(0x476570),
      foamColor: new THREE.Color(0x94a3b8),
      specColor: new THREE.Color(0xfbbf24),
      fogColor: new THREE.Color(0x33414a),
      sunDir: new THREE.Vector3(0.34, 0.48, -0.80).normalize(),
      causticStrength: 0.22,
      sparkleStrength: 0.85,
      waveAmp: 0.9
    };
  } else if (id === 'harbor') {
    palette = {
      deepColor: new THREE.Color(0x082840),
      shallowColor: new THREE.Color(0x0e5678),
      crestColor: new THREE.Color(0x38a3c7),
      foamColor: new THREE.Color(0xe2f4fc),
      specColor: new THREE.Color(0xfff4d4),
      fogColor: new THREE.Color(0x286082),
      sunDir: new THREE.Vector3(0.38, 0.56, -0.73).normalize(),
      causticStrength: 0.30,
      sparkleStrength: 1.25,
      waveAmp: 1.05
    };
  } else if (id === 'swamp') {
    palette = {
      deepColor: new THREE.Color(0x0c1f0a),
      shallowColor: new THREE.Color(0x1a4d18),
      crestColor: new THREE.Color(0x65a30d),
      foamColor: new THREE.Color(0xbef264),
      specColor: new THREE.Color(0xa3e635),
      fogColor: new THREE.Color(0x264020),
      sunDir: new THREE.Vector3(0.30, 0.50, -0.81).normalize(),
      causticStrength: 0.55,
      sparkleStrength: 0.72,
      waveAmp: 0.55,
      isEmissiveBiome: true
    };
  } else if (id === 'alpine') {
    palette = {
      deepColor: new THREE.Color(0x0c385c),
      shallowColor: new THREE.Color(0x18749c),
      crestColor: new THREE.Color(0x67d4f0),
      foamColor: new THREE.Color(0xf0faff),
      specColor: new THREE.Color(0xe0f7ff),
      fogColor: new THREE.Color(0x4b82a8),
      sunDir: new THREE.Vector3(0.38, 0.62, -0.68).normalize(),
      causticStrength: 0.34,
      sparkleStrength: 1.35,
      waveAmp: 0.85
    };
  } else if (id === 'canyon_red') {
    palette = {
      deepColor: new THREE.Color(0x451208),
      shallowColor: new THREE.Color(0x8a2c14),
      crestColor: new THREE.Color(0xc2410c),
      foamColor: new THREE.Color(0xfdba74),
      specColor: new THREE.Color(0xfed7aa),
      fogColor: new THREE.Color(0x9a3d24),
      sunDir: new THREE.Vector3(0.44, 0.52, -0.73).normalize(),
      causticStrength: 0.14,
      sparkleStrength: 0.24,
      waveAmp: 0.40
    };
  } else if (id === 'spaceport') {
    palette = {
      deepColor: new THREE.Color(0x061024),
      shallowColor: new THREE.Color(0x102a54),
      crestColor: new THREE.Color(0x38bdf8),
      foamColor: new THREE.Color(0xbae6fd),
      specColor: new THREE.Color(0xe0f2fe),
      fogColor: new THREE.Color(0x162d54),
      sunDir: new THREE.Vector3(0.32, 0.56, -0.76).normalize(),
      causticStrength: 0.38,
      sparkleStrength: 1.35,
      waveAmp: 0.75
    };
  } else if (id === 'lunar') {
    palette = {
      deepColor: new THREE.Color(0x05070e),
      shallowColor: new THREE.Color(0x111827),
      crestColor: new THREE.Color(0x334155),
      foamColor: new THREE.Color(0x94a3b8),
      specColor: new THREE.Color(0xcbd5e1),
      fogColor: new THREE.Color(0x0a0f1c),
      sunDir: new THREE.Vector3(0.36, 0.52, -0.77).normalize(),
      causticStrength: 0.12,
      sparkleStrength: 0.65,
      waveAmp: 0.22
    };
  } else if (id === 'ruins') {
    palette = {
      deepColor: new THREE.Color(0x6e3b12),
      shallowColor: new THREE.Color(0x0f766e),
      crestColor: new THREE.Color(0xd4a056),
      foamColor: new THREE.Color(0xfef3c7),
      specColor: new THREE.Color(0xfde68a),
      fogColor: new THREE.Color(0xb88248),
      sunDir: new THREE.Vector3(0.42, 0.58, -0.69).normalize(),
      causticStrength: 0.32,
      sparkleStrength: 1.10,
      waveAmp: 0.65
    };
  } else if (id === 'glacier') {
    palette = {
      deepColor: new THREE.Color(0x083b54),
      shallowColor: new THREE.Color(0x0ea5c6),
      crestColor: new THREE.Color(0x67e8f9),
      foamColor: new THREE.Color(0xecfeff),
      specColor: new THREE.Color(0xffffff),
      fogColor: new THREE.Color(0x3b96b8),
      sunDir: new THREE.Vector3(0.36, 0.60, -0.71).normalize(),
      causticStrength: 0.45,
      sparkleStrength: 1.55,
      waveAmp: 0.75
    };
  } else if (id === 'neon_tokyo') {
    palette = {
      deepColor: new THREE.Color(0x070a1a),
      shallowColor: new THREE.Color(0x1b1540),
      crestColor: new THREE.Color(0xec4899),
      foamColor: new THREE.Color(0x67e8f9),
      specColor: new THREE.Color(0xf472b6),
      fogColor: new THREE.Color(0x1c1438),
      sunDir: new THREE.Vector3(0.28, 0.44, -0.85).normalize(),
      causticStrength: 0.64,
      sparkleStrength: 1.60,
      waveAmp: 0.90,
      isEmissiveBiome: true
    };
  } else if (id === 'citadel_omega') {
    palette = {
      deepColor: new THREE.Color(0x14040a),
      shallowColor: new THREE.Color(0x5c0a18),
      crestColor: new THREE.Color(0xdc2626),
      foamColor: new THREE.Color(0xfca5a5),
      specColor: new THREE.Color(0xf87171),
      fogColor: new THREE.Color(0x360812),
      sunDir: new THREE.Vector3(0.28, 0.40, -0.87).normalize(),
      causticStrength: 0.66,
      sparkleStrength: 1.35,
      waveAmp: 0.95,
      isEmissiveBiome: true
    };
  } else {
    // Default / highway theme: vivid deep sapphire-turquoise ocean with crisp sunlit crests
    palette = {
      deepColor: new THREE.Color(0x063d5c),
      shallowColor: new THREE.Color(0x0e8aa8),
      crestColor: new THREE.Color(0x38d9e8),
      foamColor: new THREE.Color(0xf8fdff),
      specColor: new THREE.Color(0xfff6d6),
      fogColor: new THREE.Color(0x1e6fa8),
      sunDir: new THREE.Vector3(0.42, 0.64, -0.64).normalize(),
      causticStrength: 0.34,
      sparkleStrength: 1.35,
      waveAmp: 1.0
    };
  }

  // --- Modulate by timeOfDay ---
  const tod = timeOfDay || 'day';
  if (tod === 'dawn') {
    const roseTint = new THREE.Color(0xf9a88b);
    palette.crestColor.lerp(roseTint, 0.28);
    palette.specColor.lerp(new THREE.Color(0xffd5b5), 0.55);
    palette.fogColor.lerp(roseTint, 0.32);
    palette.sunDir.set(0.26, 0.32, -0.91).normalize();
    palette.sparkleStrength *= 1.12;
  } else if (tod === 'golden') {
    const goldTint = new THREE.Color(0xf59e0b);
    palette.crestColor.lerp(goldTint, 0.36);
    palette.specColor.lerp(new THREE.Color(0xffd073), 0.68);
    palette.foamColor.lerp(new THREE.Color(0xffedd5), 0.35);
    palette.fogColor.lerp(new THREE.Color(0xc26a3d), 0.38);
    palette.sunDir.set(0.24, 0.28, -0.93).normalize();
    palette.sparkleStrength *= 1.25;
  } else if (tod === 'dusk') {
    const duskMul = palette.isEmissiveBiome ? 0.85 : 0.68;
    palette.deepColor.multiplyScalar(duskMul);
    palette.shallowColor.multiplyScalar(duskMul + 0.06);
    palette.fogColor.lerp(new THREE.Color(0x311b4f), 0.45);
    if (!palette.isEmissiveBiome) {
      palette.specColor.lerp(new THREE.Color(0xe879f9), 0.38);
    }
    palette.sunDir.set(0.22, 0.26, -0.94).normalize();
    palette.sparkleStrength *= 1.2;
  } else if (tod === 'night') {
    const nightMul = palette.isEmissiveBiome ? 0.78 : 0.44;
    palette.deepColor.multiplyScalar(nightMul);
    palette.shallowColor.multiplyScalar(palette.isEmissiveBiome ? 0.84 : 0.52);
    palette.fogColor.multiplyScalar(palette.isEmissiveBiome ? 0.68 : 0.40);
    palette.fogColor.lerp(new THREE.Color(0x0a1328), 0.45);
    if (!palette.isEmissiveBiome) {
      palette.crestColor.multiplyScalar(0.68);
      palette.foamColor.lerp(new THREE.Color(0xcbd5e1), 0.45);
      palette.specColor.lerp(new THREE.Color(0xdbeafe), 0.72);
    }
    palette.sunDir.set(0.20, 0.46, -0.86).normalize();
    palette.sparkleStrength *= 1.32;
  } else if (tod === 'blood_moon') {
    const bloodRed = new THREE.Color(0xdc2626);
    const bloodGlow = new THREE.Color(0xf87171);
    palette.deepColor.multiplyScalar(0.45);
    palette.deepColor.lerp(new THREE.Color(0x28060a), 0.45);
    palette.shallowColor.multiplyScalar(0.55);
    palette.shallowColor.lerp(new THREE.Color(0x7f1d1d), 0.42);
    palette.crestColor.lerp(bloodRed, 0.52);
    palette.foamColor.lerp(new THREE.Color(0xfecaca), 0.45);
    palette.specColor.lerp(bloodGlow, 0.75);
    palette.fogColor.lerp(new THREE.Color(0x4a0d14), 0.58);
    palette.sunDir.set(0.22, 0.38, -0.90).normalize();
    palette.sparkleStrength *= 1.25;
  }

  // --- Modulate by weather ---
  const w = weather || 'clear';
  if (w === 'rain') {
    palette.deepColor.multiplyScalar(0.84);
    palette.shallowColor.multiplyScalar(0.86);
    palette.fogColor.lerp(new THREE.Color(0x334155), 0.32);
    palette.sparkleStrength *= 0.75;
    palette.waveAmp *= 1.18;
  } else if (w === 'storm') {
    palette.deepColor.multiplyScalar(0.66);
    palette.shallowColor.multiplyScalar(0.72);
    palette.crestColor.lerp(new THREE.Color(0x475569), 0.35);
    palette.foamColor.lerp(new THREE.Color(0xe2e8f0), 0.4);
    palette.fogColor.lerp(new THREE.Color(0x1e293b), 0.52);
    palette.sparkleStrength *= 0.62;
    palette.waveAmp *= 1.48;
  } else if (w === 'snow') {
    palette.crestColor.lerp(new THREE.Color(0xbae6fd), 0.34);
    palette.foamColor.lerp(new THREE.Color(0xf8fafc), 0.55);
    palette.fogColor.lerp(new THREE.Color(0xcbd5e1), 0.28);
    palette.waveAmp *= 0.95;
  } else if (w === 'blizzard') {
    palette.crestColor.lerp(new THREE.Color(0xe0f2fe), 0.52);
    palette.foamColor.lerp(new THREE.Color(0xffffff), 0.72);
    palette.fogColor.lerp(new THREE.Color(0xdbeafe), 0.52);
    palette.sparkleStrength *= 0.75;
    palette.waveAmp *= 1.25;
  } else if (w === 'fog') {
    palette.fogColor.lerp(new THREE.Color(0xcbd5e1), 0.42);
    palette.sparkleStrength *= 0.60;
    palette.waveAmp *= 0.82;
  } else if (w === 'sand_ash') {
    const dustColor = id === 'volcano' || id === 'citadel_omega'
      ? new THREE.Color(0x442a22)
      : new THREE.Color(0xc28a56);
    palette.fogColor.lerp(dustColor, 0.46);
    palette.foamColor.lerp(new THREE.Color(0xfde68a), 0.35);
    palette.sparkleStrength *= 0.55;
  }

  return palette;
}

const VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uBridgeHalfWidth;
  uniform float uWaveAmp;

  varying vec3 vWorldPos;
  varying vec3 vNormal;
  varying float vWaveHeight;
  varying float vViewDist;

  // Evaluates 4 layered directional wave swells and accumulates partial derivatives
  // in world XZ space so waves stay anchored in the ocean as the mesh follows the player.
  void evaluateWaves(vec2 p, float t, out float h, out float dhdx, out float dhdz) {
    h = 0.0;
    dhdx = 0.0;
    dhdz = 0.0;

    // Wave 1: broad diagonal swell
    {
      vec2 d = normalize(vec2(0.82, 0.57));
      float freq = 0.145;
      float speed = 1.25;
      float amp = 0.34;
      float phase = dot(p, d) * freq + t * speed;
      float s = sin(phase);
      float c = cos(phase);
      h += s * amp;
      dhdx += c * amp * freq * d.x;
      dhdz += c * amp * freq * d.y;
    }

    // Wave 2: counter-diagonal mid swell
    {
      vec2 d = normalize(vec2(-0.68, 0.73));
      float freq = 0.21;
      float speed = 1.65;
      float amp = 0.22;
      float phase = dot(p, d) * freq + t * speed;
      float s = sin(phase);
      float c = cos(phase);
      h += s * amp;
      dhdx += c * amp * freq * d.x;
      dhdz += c * amp * freq * d.y;
    }

    // Wave 3: cross chop along bridge axis
    {
      vec2 d = normalize(vec2(0.32, -0.95));
      float freq = 0.36;
      float speed = 2.15;
      float amp = 0.12;
      float phase = dot(p, d) * freq + t * speed;
      float s = sin(phase);
      float c = cos(phase);
      h += s * amp;
      dhdx += c * amp * freq * d.x;
      dhdz += c * amp * freq * d.y;
    }

    // Wave 4: brisk surface ripple
    {
      vec2 d = normalize(vec2(-0.92, -0.39));
      float freq = 0.58;
      float speed = 2.85;
      float amp = 0.065;
      float phase = dot(p, d) * freq + t * speed;
      float s = sin(phase);
      float c = cos(phase);
      h += s * amp;
      dhdx += c * amp * freq * d.x;
      dhdz += c * amp * freq * d.y;
    }
  }

  void main() {
    vec4 worldBase = modelMatrix * vec4(position, 1.0);

    float waveH;
    float dhdx;
    float dhdz;
    evaluateWaves(worldBase.xz, uTime, waveH, dhdx, dhdz);

    // Gently calm vertical wave amplitude right next to the concrete dam walls
    // so water laps cleanly against the bridge without clipping through the deck.
    float edgeDist = abs(worldBase.x) - uBridgeHalfWidth;
    float damp = mix(0.35, 1.0, smoothstep(-0.5, 3.2, edgeDist)) * uWaveAmp;

    worldBase.y += waveH * damp;

    vec3 analyticalNormal = normalize(vec3(-dhdx * damp, 1.0, -dhdz * damp));

    vWorldPos = worldBase.xyz;
    vNormal = analyticalNormal;
    vWaveHeight = clamp((waveH * uWaveAmp) / 0.65, -1.0, 1.0);

    vec4 mvPos = viewMatrix * worldBase;
    vViewDist = length(mvPos.xyz);

    gl_Position = projectionMatrix * mvPos;
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uBridgeHalfWidth;
  uniform vec3 uDeepColor;
  uniform vec3 uShallowColor;
  uniform vec3 uCrestColor;
  uniform vec3 uFoamColor;
  uniform vec3 uSpecColor;
  uniform vec3 uFogColor;
  uniform vec3 uSunDir;
  uniform float uCausticStrength;
  uniform float uSparkleStrength;

  varying vec3 vWorldPos;
  varying vec3 vNormal;
  varying float vWaveHeight;
  varying float vViewDist;

  // Fast procedural 2D hash
  vec2 hash22(vec2 p) {
    p = vec2(
      dot(p, vec2(127.1, 311.7)),
      dot(p, vec2(269.5, 183.3))
    );
    return fract(sin(p) * 43758.5453123);
  }

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  // Smooth value noise
  float valueNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);

    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));

    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  // Lightweight 3-octave FBM for organic foam and wave breakup
  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
    for (int i = 0; i < 3; i++) {
      v += a * valueNoise(p);
      p = rot * p * 2.07 + vec2(13.1, 7.7);
      a *= 0.5;
    }
    return v;
  }

  // Animated Voronoi cellular ridge pattern for crisp stylized water caustics
  float voronoiCaustics(vec2 p, float t) {
    vec2 n = floor(p);
    vec2 f = fract(p);

    float minDist1 = 8.0;
    float minDist2 = 8.0;

    for (int j = -1; j <= 1; j++) {
      for (int i = -1; i <= 1; i++) {
        vec2 g = vec2(float(i), float(j));
        vec2 o = hash22(n + g);
        o = 0.5 + 0.42 * sin(t * 1.15 + 6.28318 * o);
        vec2 r = g + o - f;
        float d = dot(r, r);
        if (d < minDist1) {
          minDist2 = minDist1;
          minDist1 = d;
        } else if (d < minDist2) {
          minDist2 = d;
        }
      }
    }

    float edge = sqrt(minDist2) - sqrt(minDist1);
    return 1.0 - smoothstep(0.0, 0.24, edge);
  }

  void main() {
    vec2 wp = vWorldPos.xz;
    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 L = normalize(uSunDir);

    // Distance attenuation to keep distant water clean and free of aliasing shimmer
    float detailFade = 1.0 - smoothstep(26.0, 115.0, vViewDist);

    // Fine animated micro-ripples perturbed into the analytical wave normal
    vec2 rippleUV1 = wp * 0.55 + vec2(uTime * 0.52, -uTime * 0.38);
    vec2 rippleUV2 = wp * 0.92 + vec2(-uTime * 0.44, uTime * 0.61);
    float r1 = valueNoise(rippleUV1);
    float r2 = valueNoise(rippleUV2);
    float r3 = valueNoise(wp * 1.65 + vec2(uTime * 0.85, uTime * 0.42));

    vec3 microPerturb = vec3(
      (r1 - 0.5) * 0.22 + (r3 - 0.5) * 0.12,
      0.0,
      (r2 - 0.5) * 0.22 - (r3 - 0.5) * 0.12
    ) * detailFade;

    vec3 N = normalize(vNormal + microPerturb);

    // --- 1. Rich ocean color gradient (deep -> shallow near bridge & wave tops) ---
    float edgeDist = abs(wp.x) - uBridgeHalfWidth;
    float nearBridge = 1.0 - smoothstep(0.0, 18.0, max(edgeDist, 0.0));
    float heightFactor = clamp(vWaveHeight * 0.5 + 0.5, 0.0, 1.0);

    float shallowMix = clamp(heightFactor * 0.55 + nearBridge * 0.48, 0.0, 1.0);
    vec3 waterColor = mix(uDeepColor, uShallowColor, shallowMix);

    // Subsurface scattering glow on illuminated wave crests
    float sss = pow(max(heightFactor, 0.0001), 2.2) * (0.45 + 0.55 * max(dot(N, L), 0.0));
    waterColor = mix(waterColor, uCrestColor, sss * 0.34);

    // Subtle diffuse shading from the sun so 3D waves read clearly
    float NdotL = max(dot(N, L), 0.0);
    waterColor *= 0.84 + 0.28 * NdotL;

    // --- 2. Stylized animated caustics / wave lattice ---
    vec2 causticUV1 = wp * 0.23 + vec2(uTime * 0.14, uTime * 0.11);
    vec2 causticUV2 = wp * 0.31 - vec2(uTime * 0.12, -uTime * 0.15);
    float c1 = voronoiCaustics(causticUV1, uTime);
    float c2 = voronoiCaustics(causticUV2, uTime * 0.85 + 2.1);
    float caustics = pow(max(clamp(c1 * 0.65 + c2 * 0.55, 0.0, 1.0), 0.0001), 1.45);
    float causticMask = (0.45 + 0.55 * nearBridge) * (0.55 + 0.45 * heightFactor) * detailFade;
    waterColor += mix(uShallowColor, uCrestColor, 0.65) * caustics * uCausticStrength * causticMask;

    // --- 3. Crisp Fresnel sky sheen without washing out deep ocean contrast ---
    float fresnel = pow(max(1.0 - max(dot(N, V), 0.0), 0.0001), 3.6);
    waterColor = mix(waterColor, uFogColor, clamp(fresnel * 0.24, 0.0, 0.28));

    // --- 4. Animated white wave crests (whitecaps) on highest wave peaks ---
    float capNoise = fbm(wp * 0.38 + vec2(uTime * 0.28, -uTime * 0.22));
    float whitecap = smoothstep(0.42, 0.80, vWaveHeight + (capNoise - 0.48) * 0.65);
    whitecap *= smoothstep(1.2, 4.5, max(edgeDist, 0.0)) * detailFade;
    waterColor = mix(waterColor, uFoamColor, whitecap * 0.78);

    // --- 5. Crisp specular sheen & sparkling sunlit glints ---
    vec3 H = normalize(L + V);
    float NdotH = max(dot(N, H), 0.0);
    float safeNdotH = max(NdotH, 0.0001);
    float broadSpec = pow(safeNdotH, 48.0) * 0.42;
    float tightSpec = pow(safeNdotH, 260.0) * 1.15;

    // Shimmering point sparkles along the sun reflection path
    vec2 spUV1 = wp * 1.45 + vec2(uTime * 0.72, -uTime * 0.51);
    vec2 spUV2 = wp * 2.15 - vec2(uTime * 0.58, uTime * 0.83);
    float spCell = valueNoise(spUV1) * valueNoise(spUV2);
    float sparkle = smoothstep(0.62, 0.88, spCell) * pow(safeNdotH, 16.0) * uSparkleStrength * detailFade;

    waterColor += uSpecColor * (broadSpec + tightSpec + sparkle);

    // --- 6. Animated pulsing white foam lapping against the bridge dam walls ---
    // Active zone: BRIDGE_WIDTH * 0.5 .. BRIDGE_WIDTH * 0.5 + 2.6
    // Note: wp = vWorldPos.xz, so wp.x is world X and wp.y is world Z.
    float foamNoise = fbm(vec2(wp.y * 0.42 + uTime * 0.35, wp.x * 0.65));
    float waveWobble = sin(wp.y * 0.55 + uTime * 2.2) * 0.28
                     + sin(wp.y * 1.15 - uTime * 1.7) * 0.16
                     + (foamNoise - 0.5) * 0.85;

    // Distorted distance from the concrete wall (0 at wall, ~2.6 at outer foam edge)
    float dFoam = edgeDist + waveWobble * 0.65;

    // Dense frothy surge right along the dam wall
    float innerWallFoam = 1.0 - smoothstep(0.05, 0.78, dFoam);

    // Pulsing animated foam ribbons rolling outward from the wall
    float pulseWave = sin(edgeDist * 4.6 - uTime * 3.6 + foamNoise * 5.2) * 0.5 + 0.5;
    float outerZone = (1.0 - smoothstep(0.2, 2.6, dFoam)) * smoothstep(-0.35, 0.02, edgeDist);
    float ribbonFoam = smoothstep(0.38, 0.78, pulseWave * outerZone + foamNoise * 0.35 * outerZone);

    // Fine lacy seafoam edge breakup
    float laceFoam = smoothstep(0.52, 0.78, foamNoise) * (1.0 - smoothstep(0.4, 2.6, edgeDist));

    float bridgeFoam = clamp(max(innerWallFoam, max(ribbonFoam * 0.88, laceFoam * 0.65)), 0.0, 1.0);
    bridgeFoam *= smoothstep(-0.4, 0.0, edgeDist);
    bridgeFoam *= mix(0.55, 1.0, detailFade);

    waterColor = mix(waterColor, uFoamColor, bridgeFoam * 0.92);

    // --- 7. Soft far-horizon blend (keeps mid/near ocean deep and vivid) ---
    float distFog = smoothstep(78.0, 185.0, vViewDist);
    float sideFog = smoothstep(82.0, 128.0, abs(wp.x));
    float fogFactor = clamp(max(distFog, sideFog), 0.0, 1.0) * 0.68;

    vec3 finalColor = mix(waterColor, uFogColor, fogFactor);

    gl_FragColor = vec4(finalColor, 1.0);

    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function createOceanMesh(theme, timeOfDay = 'day', weather = 'clear') {
  const palette = getOceanPalette(theme, timeOfDay, weather);

  const geometry = new THREE.PlaneGeometry(240, 260, 72, 72);
  geometry.rotateX(-Math.PI / 2);

  const material = new THREE.ShaderMaterial({
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
    uniforms: {
      uTime: { value: 0 },
      uBridgeHalfWidth: { value: BRIDGE_WIDTH * 0.5 },
      uWaveAmp: { value: palette.waveAmp ?? 1.0 },
      uDeepColor: { value: palette.deepColor },
      uShallowColor: { value: palette.shallowColor },
      uCrestColor: { value: palette.crestColor },
      uFoamColor: { value: palette.foamColor },
      uSpecColor: { value: palette.specColor },
      uFogColor: { value: palette.fogColor },
      uSunDir: { value: palette.sunDir },
      uCausticStrength: { value: palette.causticStrength },
      uSparkleStrength: { value: palette.sparkleStrength }
    },
    depthWrite: true,
    side: THREE.FrontSide
  });

  const oceanMesh = new THREE.Mesh(geometry, material);
  oceanMesh.name = 'ocean';
  oceanMesh.position.set(0, -1.65, -40);
  oceanMesh.frustumCulled = false;

  return oceanMesh;
}

export function updateOcean(oceanMesh, time, playerZ) {
  if (!oceanMesh) return;
  const uniforms = oceanMesh.material?.uniforms;
  if (uniforms?.uTime) {
    uniforms.uTime.value = time;
  }
  oceanMesh.position.z = playerZ - 40;
}
