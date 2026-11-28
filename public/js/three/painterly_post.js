// ============================================================================
// Shared Painterly Lighting Rig, Camera Rig & Post-Processing Stack
// Consumed by both live ThreeRenderer and Art & Combat Lab 2.0.
// ============================================================================
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { FXAAShader } from 'three/addons/shaders/FXAAShader.js';

const DEG2RAD = Math.PI / 180;

export const PainterlyGradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uContrast: { value: 1.03 },
    uSaturation: { value: 1.03 },
    uTemperature: { value: 0.08 },
    uTint: { value: 0.01 },
    uLift: { value: new THREE.Color('#040206') },
    uGain: { value: new THREE.Color('#fffcf5') },
    uAoStrength: { value: 0.14 },
    uVignette: { value: 0.18 },
    uTexel: { value: new THREE.Vector2(1 / 1280, 1 / 720) }
  },
  vertexShader: /* glsl */`
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse;
    uniform float uContrast;
    uniform float uSaturation;
    uniform float uTemperature;
    uniform float uTint;
    uniform vec3 uLift;
    uniform vec3 uGain;
    uniform float uAoStrength;
    uniform float uVignette;
    uniform vec2 uTexel;
    varying vec2 vUv;

    void main() {
      vec4 c = texture2D(tDiffuse, vUv);
      vec3 col = c.rgb;

      // Subtle screen-space micro-contrast / soft local AO around painted crevices
      if (uAoStrength > 0.005) {
        vec3 n1 = texture2D(tDiffuse, vUv + vec2(uTexel.x * 2.0, 0.0)).rgb;
        vec3 n2 = texture2D(tDiffuse, vUv - vec2(uTexel.x * 2.0, 0.0)).rgb;
        vec3 n3 = texture2D(tDiffuse, vUv + vec2(0.0, uTexel.y * 2.0)).rgb;
        vec3 n4 = texture2D(tDiffuse, vUv - vec2(0.0, uTexel.y * 2.0)).rgb;
        float centerL = dot(col, vec3(0.299, 0.587, 0.114));
        float avgL = dot((n1 + n2 + n3 + n4) * 0.25, vec3(0.299, 0.587, 0.114));
        float diff = max(0.0, avgL - centerL);
        col *= 1.0 - clamp(diff * 2.2, 0.0, 0.35) * uAoStrength;
      }

      // Color temperature & green-magenta tint
      col.r *= 1.0 + uTemperature * 0.14;
      col.b *= 1.0 - uTemperature * 0.14;
      col.g *= 1.0 + uTint * 0.10;

      // Saturation
      float lum = dot(col, vec3(0.299, 0.587, 0.114));
      col = mix(vec3(lum), col, uSaturation);

      // Contrast around perceptual mid-gray
      col = (col - 0.5) * uContrast + 0.5;

      // Subtle lift & gain color grading
      col = col * uGain + uLift * (1.0 - clamp(col, 0.0, 1.0));

      // Gentle storybook vignette
      vec2 d = vUv - 0.5;
      col *= clamp(1.0 - dot(d, d) * uVignette * 1.85, 0.0, 1.0);

      gl_FragColor = vec4(clamp(col, 0.0, 1.0), c.a);
    }
  `
};

export class PainterlyLightingRig {
  constructor(scene) {
    this.scene = scene;
    this.ambient = new THREE.AmbientLight('#d9e3f2', 0.28);
    this.hemi = new THREE.HemisphereLight('#f6efe0', '#869ea3', 1.04);
    this.sun = new THREE.DirectionalLight('#fff2d6', 1.52);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024);
    Object.assign(this.sun.shadow.camera, {
      left: -18,
      right: 18,
      top: 18,
      bottom: -18,
      near: 1,
      far: 80
    });
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.03;
    this.sun.shadow.radius = 2.2;

    this.bounce = new THREE.DirectionalLight('#dfcba8', 0.36);
    this.bounce.castShadow = false;

    scene.add(this.ambient, this.hemi, this.sun, this.sun.target, this.bounce, this.bounce.target);
    this._dir = new THREE.Vector3();
  }

  apply(lightingCfg, target = null) {
    if (!lightingCfg) return;
    this.ambient.color.set(lightingCfg.ambientColor || '#d9e3f2');
    this.ambient.intensity = lightingCfg.ambientIntensity ?? 0.28;

    this.hemi.color.set(lightingCfg.hemiSkyColor || '#f6efe0');
    this.hemi.groundColor.set(lightingCfg.hemiGroundColor || '#869ea3');
    this.hemi.intensity = lightingCfg.hemiIntensity ?? 1.04;

    this.sun.color.set(lightingCfg.sunColor || '#fff2d6');
    this.sun.intensity = lightingCfg.sunIntensity ?? 1.52;
    this.sun.shadow.radius = lightingCfg.shadowSoftness ?? 2.2;

    this.bounce.color.set(lightingCfg.bounceColor || '#dfcba8');
    this.bounce.intensity = lightingCfg.bounceIntensity ?? 0.36;

    if (this.scene) {
      this.scene.environmentIntensity = lightingCfg.envIntensity ?? 0.30;
    }

    const tx = target ? target.x : 0;
    const ty = target ? target.y : 0;
    const tz = target ? target.z : 0;
    const az = (lightingCfg.sunAzimuth ?? 132) * DEG2RAD;
    const el = Math.max(8, Math.min(86, lightingCfg.sunElevation ?? 42)) * DEG2RAD;
    const dist = 28;
    const horiz = Math.cos(el) * dist;
    this.sun.position.set(
      tx + Math.cos(az) * horiz,
      ty + Math.sin(el) * dist,
      tz + Math.sin(az) * horiz
    );
    this.sun.target.position.set(tx, ty, tz);
    this.sun.target.updateMatrixWorld();

    // Ground bounce shines subtly from opposite lower hemisphere
    this.bounce.position.set(
      tx - Math.cos(az) * 10,
      ty - 8,
      tz - Math.sin(az) * 10
    );
    this.bounce.target.position.set(tx, ty + 0.8, tz);
    this.bounce.target.updateMatrixWorld();
  }

  dispose() {
    this.ambient.removeFromParent();
    this.hemi.removeFromParent();
    this.sun.target.removeFromParent();
    this.sun.removeFromParent();
    this.bounce.target.removeFromParent();
    this.bounce.removeFromParent();
  }
}

export class PainterlyCameraRig {
  constructor(fov = 22, aspect = 16 / 9) {
    this.perspective = new THREE.PerspectiveCamera(fov, aspect, 0.5, 300);
    this.orthographic = new THREE.OrthographicCamera(-10 * aspect, 10 * aspect, 10, -10, 0.5, 300);
    this.projection = 'perspective';
  }

  getActive(cameraCfg = null) {
    const mode = cameraCfg?.projection || this.projection;
    return mode === 'orthographic' ? this.orthographic : this.perspective;
  }

  update(cameraCfg, target, aspect, { punch = 0, shakeX = 0, shakeY = 0, shakeZ = 0 } = {}) {
    const cfg = cameraCfg || {};
    this.projection = cfg.projection || 'perspective';
    const fov = Math.max(10, Math.min(75, cfg.fov ?? 22));
    const distance = Math.max(4, Math.min(90, cfg.distance ?? 41)) * (1 - 0.045 * punch);
    const elev = Math.max(5, Math.min(82, cfg.elevation ?? 35.5)) * DEG2RAD;
    const azim = (cfg.azimuth ?? 45) * DEG2RAD;
    const orthoZoom = Math.max(0.25, Math.min(4.0, cfg.orthoZoom ?? 1.0));
    const safeAspect = Math.max(0.1, aspect || 1);

    const tx = target.x;
    const ty = target.y + (cfg.targetOffsetY ?? 0.35);
    const tz = target.z;
    const horiz = distance * Math.cos(elev);
    const vert = distance * Math.sin(elev);
    const cx = tx + horiz * Math.cos(azim) + shakeX;
    const cy = ty + vert + shakeY;
    const cz = tz + horiz * Math.sin(azim) + shakeZ;

    this.perspective.fov = fov;
    this.perspective.aspect = safeAspect;
    this.perspective.updateProjectionMatrix();
    this.perspective.position.set(cx, cy, cz);
    this.perspective.lookAt(tx, ty, tz);

    const halfH = (distance * Math.tan((fov * DEG2RAD) / 2)) / orthoZoom;
    const halfW = halfH * safeAspect;
    this.orthographic.left = -halfW;
    this.orthographic.right = halfW;
    this.orthographic.top = halfH;
    this.orthographic.bottom = -halfH;
    this.orthographic.updateProjectionMatrix();
    this.orthographic.position.set(cx, cy, cz);
    this.orthographic.lookAt(tx, ty, tz);

    return this.getActive();
  }

  transformInputByCamera(ix, iz, azimuthDeg = 45) {
    if (ix === 0 && iz === 0) return { mx: 0, mz: 0 };
    const az = azimuthDeg * DEG2RAD;
    // Forward direction on XZ pointing away from camera toward target: (-cos(az), -sin(az))
    // Right direction on XZ: (sin(az), -cos(az))
    const fwdX = -Math.cos(az);
    const fwdZ = -Math.sin(az);
    const rightX = Math.sin(az);
    const rightZ = -Math.cos(az);
    return {
      mx: ix * rightX - iz * fwdX,
      mz: ix * rightZ - iz * fwdZ
    };
  }
}

export class PainterlyPostStack {
  constructor(renderer, scene, camera) {
    this.renderer = renderer;
    this.scene = scene;
    this.camera = camera;
    this.enabled = false;
    this.composer = new EffectComposer(renderer);
    this.renderPass = new RenderPass(scene, camera);
    this.lastSceneCalls = 0;
    this.lastSceneTris = 0;
    const origRenderPass = this.renderPass.render.bind(this.renderPass);
    this.renderPass.render = (r, writeBuf, readBuf, dt, maskActive) => {
      origRenderPass(r, writeBuf, readBuf, dt, maskActive);
      this.lastSceneCalls = r.info.render.calls;
      this.lastSceneTris = r.info.render.triangles;
    };
    this.bloomPass = new UnrealBloomPass(new THREE.Vector2(1280, 720), 0.09, 0.42, 0.90);
    this.outputPass = new OutputPass();
    this.gradePass = new ShaderPass(PainterlyGradeShader);
    this.fxaaPass = new ShaderPass(FXAAShader);

    this.composer.addPass(this.renderPass);
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(this.outputPass);
    this.composer.addPass(this.gradePass);
    this.composer.addPass(this.fxaaPass);
  }

  setCamera(camera) {
    this.camera = camera;
    this.renderPass.camera = camera;
  }

  setSize(w, h, dpr = 1) {
    const safeW = Math.max(1, w);
    const safeH = Math.max(1, h);
    this.composer.setPixelRatio(dpr);
    this.composer.setSize(safeW, safeH);
    this.bloomPass.setSize(safeW, safeH);
    this.gradePass.uniforms.uTexel.value.set(1 / (safeW * dpr), 1 / (safeH * dpr));
    this.fxaaPass.uniforms.resolution.value.set(1 / (safeW * dpr), 1 / (safeH * dpr));
  }

  apply(postCfg) {
    if (!postCfg) return;
    this.renderer.toneMappingExposure = postCfg.exposure ?? 1.0;
    this.enabled = !!postCfg.enabled;

    const bloomStr = postCfg.bloomStrength ?? 0;
    this.bloomPass.enabled = this.enabled && bloomStr > 0.005;
    this.bloomPass.strength = bloomStr;
    this.bloomPass.threshold = postCfg.bloomThreshold ?? 0.90;
    this.bloomPass.radius = postCfg.bloomRadius ?? 0.42;

    const u = this.gradePass.uniforms;
    u.uContrast.value = postCfg.contrast ?? 1.03;
    u.uSaturation.value = postCfg.saturation ?? 1.03;
    u.uTemperature.value = postCfg.temperature ?? 0.08;
    u.uTint.value = postCfg.tint ?? 0.01;
    u.uLift.value.set(postCfg.gradeLift || '#040206');
    u.uGain.value.set(postCfg.gradeGain || '#fffcf5');
    u.uAoStrength.value = postCfg.aoStrength ?? 0.14;
    u.uVignette.value = postCfg.vignette ?? 0.18;

    this.fxaaPass.enabled = this.enabled && postCfg.antialias !== false;
  }

  render(dt = 0.016) {
    if (this.enabled) {
      this.composer.render(dt);
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  dispose() {
    this.bloomPass.dispose?.();
    this.composer.dispose?.();
  }
}
