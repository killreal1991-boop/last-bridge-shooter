import * as THREE from 'three';
import { BRIDGE_WIDTH } from './config.js';

function getOceanPalette(theme) {
  const id = theme?.id || 'highway';
  const isWinter = Boolean(theme?.isWinter || id === 'winter');
  const isSunset = id === 'sunset';

  if (isWinter) {
    return {
      deepColor: new THREE.Color(0x0b3d5c),
      shallowColor: new THREE.Color(0x1d6f8f),
      crestColor: new THREE.Color(0x67c6e3),
      foamColor: new THREE.Color(0xf8fdff),
      specColor: new THREE.Color(0xe6f7ff),
      fogColor: new THREE.Color(0x2a6d99),
      sunDir: new THREE.Vector3(0.36, 0.58, -0.73).normalize(),
      causticStrength: 0.28,
      sparkleStrength: 1.25
    };
  }

  if (isSunset) {
    return {
      deepColor: new THREE.Color(0x0a2f4a),
      shallowColor: new THREE.Color(0x166b7d),
      crestColor: new THREE.Color(0xf59e0b),
      foamColor: new THREE.Color(0xfff1dc),
      specColor: new THREE.Color(0xffca6b),
      fogColor: new THREE.Color(0x7c4a55),
      sunDir: new THREE.Vector3(0.24, 0.28, -0.93).normalize(),
      causticStrength: 0.28,
      sparkleStrength: 1.5
    };
  }

  if (id === 'volcano') {
    return {
      deepColor: new THREE.Color(0x1c0805),
      shallowColor: new THREE.Color(0x991b1b),
      crestColor: new THREE.Color(0xf97316),
      foamColor: new THREE.Color(0xfef08a),
      specColor: new THREE.Color(0xfdba74),
      fogColor: new THREE.Color(0x5c1d18),
      sunDir: new THREE.Vector3(0.32, 0.42, -0.85).normalize(),
      causticStrength: 0.58,
      sparkleStrength: 0.95
    };
  }

  if (id === 'desert') {
    return {
      deepColor: new THREE.Color(0x78350f),
      shallowColor: new THREE.Color(0xb45309),
      crestColor: new THREE.Color(0xd97706),
      foamColor: new THREE.Color(0xfde68a),
      specColor: new THREE.Color(0xfef3c7),
      fogColor: new THREE.Color(0xe89973),
      sunDir: new THREE.Vector3(0.45, 0.56, -0.69).normalize(),
      causticStrength: 0.16,
      sparkleStrength: 0.28
    };
  }

  if (id === 'city') {
    return {
      deepColor: new THREE.Color(0x0f172a),
      shallowColor: new THREE.Color(0x1e293b),
      crestColor: new THREE.Color(0x334155),
      foamColor: new THREE.Color(0x64748b),
      specColor: new THREE.Color(0x94a3b8),
      fogColor: new THREE.Color(0x334155),
      sunDir: new THREE.Vector3(0.30, 0.48, -0.82).normalize(),
      causticStrength: 0.20,
      sparkleStrength: 0.78
    };
  }

  if (id === 'cyber') {
    return {
      deepColor: new THREE.Color(0x050816),
      shallowColor: new THREE.Color(0x1e1b4b),
      crestColor: new THREE.Color(0x06b6d4),
      foamColor: new THREE.Color(0xe879f9),
      specColor: new THREE.Color(0x22d3ee),
      fogColor: new THREE.Color(0x1e1b4b),
      sunDir: new THREE.Vector3(0.28, 0.52, -0.81).normalize(),
      causticStrength: 0.62,
      sparkleStrength: 1.45
    };
  }

  // Default / highway theme: vivid deep sapphire-turquoise ocean with crisp sunlit crests
  return {
    deepColor: new THREE.Color(0x063d5c),
    shallowColor: new THREE.Color(0x0e8aa8),
    crestColor: new THREE.Color(0x38d9e8),
    foamColor: new THREE.Color(0xf8fdff),
    specColor: new THREE.Color(0xfff6d6),
    fogColor: new THREE.Color(0x1e6fa8),
    sunDir: new THREE.Vector3(0.42, 0.64, -0.64).normalize(),
    causticStrength: 0.34,
    sparkleStrength: 1.35
  };
}

const VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uBridgeHalfWidth;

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
    float damp = mix(0.35, 1.0, smoothstep(-0.5, 3.2, edgeDist));

    worldBase.y += waveH * damp;

    vec3 analyticalNormal = normalize(vec3(-dhdx * damp, 1.0, -dhdz * damp));

    vWorldPos = worldBase.xyz;
    vNormal = analyticalNormal;
    vWaveHeight = clamp(waveH / 0.65, -1.0, 1.0);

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
    float sss = pow(clamp(heightFactor, 0.0, 1.0), 2.2) * (0.45 + 0.55 * max(dot(N, L), 0.0));
    waterColor = mix(waterColor, uCrestColor, sss * 0.34);

    // Subtle diffuse shading from the sun so 3D waves read clearly
    float NdotL = max(dot(N, L), 0.0);
    waterColor *= 0.84 + 0.28 * NdotL;

    // --- 2. Stylized animated caustics / wave lattice ---
    vec2 causticUV1 = wp * 0.23 + vec2(uTime * 0.14, uTime * 0.11);
    vec2 causticUV2 = wp * 0.31 - vec2(uTime * 0.12, -uTime * 0.15);
    float c1 = voronoiCaustics(causticUV1, uTime);
    float c2 = voronoiCaustics(causticUV2, uTime * 0.85 + 2.1);
    float caustics = pow(clamp(c1 * 0.65 + c2 * 0.55, 0.0, 1.0), 1.45);
    float causticMask = (0.45 + 0.55 * nearBridge) * (0.55 + 0.45 * heightFactor) * detailFade;
    waterColor += mix(uShallowColor, uCrestColor, 0.65) * caustics * uCausticStrength * causticMask;

    // --- 3. Crisp Fresnel sky sheen without washing out deep ocean contrast ---
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.6);
    waterColor = mix(waterColor, uFogColor, clamp(fresnel * 0.24, 0.0, 0.28));

    // --- 4. Animated white wave crests (whitecaps) on highest wave peaks ---
    float capNoise = fbm(wp * 0.38 + vec2(uTime * 0.28, -uTime * 0.22));
    float whitecap = smoothstep(0.42, 0.80, vWaveHeight + (capNoise - 0.48) * 0.65);
    whitecap *= smoothstep(1.2, 4.5, max(edgeDist, 0.0)) * detailFade;
    waterColor = mix(waterColor, uFoamColor, whitecap * 0.78);

    // --- 5. Crisp specular sheen & sparkling sunlit glints ---
    vec3 H = normalize(L + V);
    float NdotH = max(dot(N, H), 0.0);
    float broadSpec = pow(NdotH, 48.0) * 0.42;
    float tightSpec = pow(NdotH, 260.0) * 1.15;

    // Shimmering point sparkles along the sun reflection path
    vec2 spUV1 = wp * 1.45 + vec2(uTime * 0.72, -uTime * 0.51);
    vec2 spUV2 = wp * 2.15 - vec2(uTime * 0.58, uTime * 0.83);
    float spCell = valueNoise(spUV1) * valueNoise(spUV2);
    float sparkle = smoothstep(0.62, 0.88, spCell) * pow(NdotH, 16.0) * uSparkleStrength * detailFade;

    waterColor += uSpecColor * (broadSpec + tightSpec + sparkle);

    // --- 6. Animated pulsing white foam lapping against the bridge dam walls ---
    // Active zone: BRIDGE_WIDTH * 0.5 .. BRIDGE_WIDTH * 0.5 + 2.6
    float foamNoise = fbm(vec2(wp.z * 0.42 + uTime * 0.35, wp.x * 0.65));
    float waveWobble = sin(wp.z * 0.55 + uTime * 2.2) * 0.28
                     + sin(wp.z * 1.15 - uTime * 1.7) * 0.16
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

export function createOceanMesh(theme) {
  const palette = getOceanPalette(theme);

  const geometry = new THREE.PlaneGeometry(240, 260, 72, 72);
  geometry.rotateX(-Math.PI / 2);

  const material = new THREE.ShaderMaterial({
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
    uniforms: {
      uTime: { value: 0 },
      uBridgeHalfWidth: { value: BRIDGE_WIDTH * 0.5 },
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
