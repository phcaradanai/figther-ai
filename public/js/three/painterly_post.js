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

export const PainterlyDepthAoShader = {
  uniforms: {
    tDiffuse: { value: null },
    tDepth: { value: null },
    uAoStrength: { value: 0.24 },
    uTexel: { value: new THREE.Vector2(1 / 1280, 1 / 720) },
    uCameraNear: { value: 0.5 },
    uCameraFar: { value: 180.0 },
    uIsOrtho: { value: 0.0 }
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
    uniform sampler2D tDepth;
    uniform float uAoStrength;
    uniform vec2 uTexel;
    uniform float uCameraNear;
    uniform float uCameraFar;
    uniform float uIsOrtho;
    varying vec2 vUv;

    float linearizeDepth(float d) {
      if (uIsOrtho > 0.5) {
        return mix(uCameraNear, uCameraFar, d);
      }
      float zNdc = d * 2.0 - 1.0;
      return (2.0 * uCameraNear * uCameraFar) / max(0.0001, (uCameraFar + uCameraNear - zNdc * (uCameraFar - uCameraNear)));
    }

    void main() {
      vec4 c = texture2D(tDiffuse, vUv);
      vec3 col = c.rgb;
      if (uAoStrength > 0.005) {
        float rawD = texture2D(tDepth, vUv).r;
        if (rawD < 0.9999) {
          float centerD = linearizeDepth(rawD);
          float occ = 0.0;
          vec2 dirs[4];
          dirs[0] = vec2(1.0, 0.0);
          dirs[1] = vec2(-1.0, 0.0);
          dirs[2] = vec2(0.0, 1.0);
          dirs[3] = vec2(0.0, -1.0);
          for (int i = 0; i < 4; i++) {
            float dNear = linearizeDepth(texture2D(tDepth, clamp(vUv + dirs[i] * uTexel * 2.0, 0.0, 1.0)).r);
            float dFar  = linearizeDepth(texture2D(tDepth, clamp(vUv + dirs[i] * uTexel * 4.5, 0.0, 1.0)).r);
            float diff1 = centerD - dNear;
            float diff2 = centerD - dFar;
            float w1 = smoothstep(0.03, 0.42, diff1) * (1.0 - smoothstep(0.12, 1.35, abs(diff1)));
            float w2 = smoothstep(0.04, 0.55, diff2) * (1.0 - smoothstep(0.16, 1.55, abs(diff2)));
            occ += w1 * 0.6 + w2 * 0.4;
          }
          occ = clamp(occ / 4.0, 0.0, 1.0);
          col = mix(col, col * vec3(0.42, 0.44, 0.56), occ * uAoStrength * 1.15);
        }
      }
      gl_FragColor = vec4(col, c.a);
    }
  `
};

export const PainterlyGradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uContrast: { value: 1.03 },
    uSaturation: { value: 1.03 },
    uTemperature: { value: 0.06 },
    uTint: { value: 0.01 },
    uLift: { value: new THREE.Color('#040206') },
    uGain: { value: new THREE.Color('#fffcf5') },
    uVignette: { value: 0.14 },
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
    uniform float uVignette;
    varying vec2 vUv;

    void main() {
      vec4 c = texture2D(tDiffuse, vUv);
      vec3 col = c.rgb;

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
    this.depthTex1 = new THREE.DepthTexture(1280, 720, THREE.UnsignedShortType);
    this.depthTex2 = new THREE.DepthTexture(1280, 720, THREE.UnsignedShortType);
    const rtInit = new THREE.WebGLRenderTarget(1280, 720, {
      type: THREE.HalfFloatType,
      depthTexture: this.depthTex1
    });
    this.composer = new EffectComposer(renderer, rtInit);
    this.composer.renderTarget2.depthTexture = this.depthTex2;
    this.renderPass = new RenderPass(scene, camera);
    this.lastSceneCalls = 0;
    this.lastSceneTris = 0;
    this.lastDepthTexture = null;
    const origRenderPass = this.renderPass.render.bind(this.renderPass);
    this.renderPass.render = (r, writeBuf, readBuf, dt, maskActive) => {
      origRenderPass(r, writeBuf, readBuf, dt, maskActive);
      this.lastSceneCalls = r.info.render.calls;
      this.lastSceneTris = r.info.render.triangles;
      this.lastDepthTexture = readBuf?.depthTexture || null;
      this.depthAoPass.uniforms.tDepth.value = this.lastDepthTexture;
      this.depthAoPass.uniforms.uCameraNear.value = this.camera?.near ?? 0.5;
      this.depthAoPass.uniforms.uCameraFar.value = this.camera?.far ?? 180.0;
      this.depthAoPass.uniforms.uIsOrtho.value = this.camera?.isOrthographicCamera ? 1.0 : 0.0;
    };
    this.bloomPass = new UnrealBloomPass(new THREE.Vector2(1280, 720), 0.06, 0.38, 0.95);
    this.depthAoPass = new ShaderPass(PainterlyDepthAoShader);
    this.outputPass = new OutputPass();
    this.gradePass = new ShaderPass(PainterlyGradeShader);
    this.fxaaPass = new ShaderPass(FXAAShader);

    this.composer.addPass(this.renderPass);
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(this.depthAoPass);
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
    const tx = 1 / (safeW * dpr);
    const ty = 1 / (safeH * dpr);
    this.depthAoPass.uniforms.uTexel.value.set(tx, ty);
    this.gradePass.uniforms.uTexel.value.set(tx, ty);
    this.fxaaPass.uniforms.resolution.value.set(tx, ty);
  }

  apply(postCfg) {
    if (!postCfg) return;
    this.renderer.toneMappingExposure = postCfg.exposure ?? 1.0;
    this.enabled = !!postCfg.enabled;

    const bloomStr = postCfg.bloomStrength ?? 0;
    this.bloomPass.enabled = this.enabled && bloomStr > 0.005;
    this.bloomPass.strength = bloomStr;
    this.bloomPass.threshold = postCfg.bloomThreshold ?? 0.95;
    this.bloomPass.radius = postCfg.bloomRadius ?? 0.38;

    const aoStr = postCfg.aoStrength ?? 0.24;
    this.depthAoPass.enabled = this.enabled && aoStr > 0.005;
    this.depthAoPass.uniforms.uAoStrength.value = aoStr;

    const u = this.gradePass.uniforms;
    u.uContrast.value = postCfg.contrast ?? 1.03;
    u.uSaturation.value = postCfg.saturation ?? 1.03;
    u.uTemperature.value = postCfg.temperature ?? 0.06;
    u.uTint.value = postCfg.tint ?? 0.01;
    u.uLift.value.set(postCfg.gradeLift || '#040206');
    u.uGain.value.set(postCfg.gradeGain || '#fffcf5');
    u.uVignette.value = postCfg.vignette ?? 0.14;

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
    this.depthTex1?.dispose?.();
    this.depthTex2?.dispose?.();
    this.bloomPass.dispose?.();
    this.composer.dispose?.();
  }
}
