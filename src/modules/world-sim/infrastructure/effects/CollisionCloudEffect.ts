/**
 * @fileoverview Collision Cloud Effect — Länsihenki × Itähenki Impact Visual
 * @description Multi-layer collision visual driven by a phase-time state
 *   machine.
 *
 * @module modules/world-sim/infrastructure/effects/CollisionCloudEffect
 * @version 3.0.0
 * @author Typeir
 * @since 2026-05-21
 */

import {
  BufferGeometry,
  Group,
  Mesh,
  Points,
  PointsMaterial,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
} from 'three';
import {
  APEX_TIME,
  COLLISION_ROTATION_AXIS_DAMPING,
  CORE_BASE_DISPLACEMENT,
  CORE_RADIUS_SCALE,
  CORONA_FADE_DURATION,
  CORONA_RADIUS_SCALE,
  DEBRIS_RADIUS_SCALE,
  DEBRIS_ROTATION_AXIS_DAMPING,
  DEBRIS_ROTATION_SPEED,
  FADE_DURATION,
  GROWTH_RATE,
  NOISE_TIME_SCALE,
  OUTER_SHELL_CONFIGS,
  ROTATION_BASE_SPIN,
  TRIGGER_GAP_SCALE,
  createCoreLayer,
  createCoronaLayer,
  createDebrisLayer,
  createOuterShells,
} from '@/modules/world-sim/infrastructure/effects/collisionCloudLayers.core';
import { computePhaseEnvelope } from '@/modules/world-sim/infrastructure/effects/collisionCloudPhase';

/**
 * Per-frame update parameters for `CollisionCloudEffect.update`.
 *
 * @interface CollisionCloudUpdateParams
 * @property {Vector3} bodyAPosition - Current world position of body A
 * @property {Vector3} bodyBPosition - Current world position of body B
 * @property {number} bodyARadius - Surface radius of body A (world units)
 * @property {number} bodyBRadius - Surface radius of body B (world units)
 * @property {number} time - Elapsed simulation time in seconds (drives shader noise + jitter)
 * @property {number} deltaTime - Frame delta in seconds (drives phase clock + tumble)
 */
export interface CollisionCloudUpdateParams {
  bodyAPosition: Vector3;
  bodyBPosition: Vector3;
  bodyARadius: number;
  bodyBRadius: number;
  time: number;
  deltaTime: number;
}

/**
 * Proximity-driven multi-layer collision cloud centered between two bodies.
 *
 * @class CollisionCloudEffect
 */
export class CollisionCloudEffect {
  /** @property {Group} group - Root group */
  private group: Group;
  /** @property {Points} debrisMesh - Debris particles */
  private debrisMesh: Points;
  /** @property {PointsMaterial} debrisMaterial - Debris material */
  private debrisMaterial: PointsMaterial;
  /** @property {Mesh} coreMesh - Opaque core (depth-writing anchor) */
  private coreMesh: Mesh;
  /** @property {ShaderMaterial} coreMaterial - Core shader */
  private coreMaterial: ShaderMaterial;
  /** @property {Mesh[]} shellMeshes - Russian-doll shells */
  private shellMeshes: Mesh[] = [];
  /** @property {ShaderMaterial[]} shellMaterials - Shell shaders */
  private shellMaterials: ShaderMaterial[] = [];
  /** @property {Mesh} coronaNearMesh - Front-facing corona pass (rim glow) */
  private coronaNearMesh: Mesh;
  /** @property {ShaderMaterial} coronaNearMaterial - Front-facing corona shader */
  private coronaNearMaterial: ShaderMaterial;
  /** @property {Mesh} coronaFarMesh - Back-facing corona pass (depthTest:false halo) */
  private coronaFarMesh: Mesh;
  /** @property {ShaderMaterial} coronaFarMaterial - Back-facing corona shader */
  private coronaFarMaterial: ShaderMaterial;
  /** @property {BufferGeometry} debrisGeometry - Debris geometry */
  private debrisGeometry: BufferGeometry;
  /** @property {SphereGeometry} coreGeometry - Core geometry */
  private coreGeometry: SphereGeometry;
  /** @property {SphereGeometry[]} shellGeometries - Shell geometries */
  private shellGeometries: SphereGeometry[] = [];
  /** @property {SphereGeometry} coronaGeometry - Corona geometry */
  private coronaGeometry: SphereGeometry;
  /** @property {number} phaseTime - Seconds since the current explosion phase was triggered. */
  private phaseTime = 0;
  /** @property {boolean} phaseActive - Whether an explosion phase is currently animating. */
  private phaseActive = false;
  /** @property {boolean} wasOutOfProximity - True once the planets have separated since the last trigger; prevents re-triggering while they remain in contact. */
  private wasOutOfProximity = true;
  /** @property {number[]} shellBaseDisplacements - Cached per-shell apex displacement values. */
  private shellBaseDisplacements: number[] = [];

  /**
   * Builds the four-layer scene graph: debris points, opaque grey core,
   * russian-doll additive shells, and the corona shell.
   *
   * @remarks All child mesh scales start at zero so that even an accidental
   * visible frame before the first valid update renders nothing.
   *
   * @param {string} pairId - Collision pair identifier.
   */
  constructor(pairId: string) {
    this.group = new Group();
    this.group.name = `collisionCloud:${pairId}`;
    this.group.visible = false;

    const debris = createDebrisLayer();
    this.debrisGeometry = debris.geometry;
    this.debrisMaterial = debris.material;
    this.debrisMesh = debris.mesh;
    this.group.add(this.debrisMesh);

    const core = createCoreLayer();
    this.coreGeometry = core.geometry;
    this.coreMaterial = core.material;
    this.coreMesh = core.mesh;
    this.group.add(this.coreMesh);

    const shells = createOuterShells();
    for (const shell of shells) {
      this.shellGeometries.push(shell.geometry);
      this.shellMaterials.push(shell.material);
      this.shellMeshes.push(shell.mesh);
      this.shellBaseDisplacements.push(
        shell.material.uniforms.uDisplacementScale.value as number,
      );
      this.group.add(shell.mesh);
    }

    const corona = createCoronaLayer(OUTER_SHELL_CONFIGS.length + 1);
    this.coronaGeometry = corona.geometry;
    this.coronaNearMaterial = corona.nearMaterial;
    this.coronaNearMesh = corona.nearMesh;
    this.coronaFarMaterial = corona.farMaterial;
    this.coronaFarMesh = corona.farMesh;
    this.group.add(this.coronaFarMesh);
    this.group.add(this.coronaNearMesh);

    this.debrisMesh.scale.setScalar(0);
    this.coreMesh.scale.setScalar(0);
    this.coronaNearMesh.scale.setScalar(0);
    this.coronaFarMesh.scale.setScalar(0);
    for (const m of this.shellMeshes) {
      m.scale.setScalar(0);
    }
  }

  /**
   * Add the collision cloud group to a Three.js scene.
   *
   * @param {Scene} scene - The Three.js scene to add the group to
   */
  addToScene(scene: Scene): void {
    scene.add(this.group);
  }

  /**
   * Remove the collision cloud group from a Three.js scene.
   *
   * @param {Scene} scene - The Three.js scene to remove the group from
   */
  removeFromScene(scene: Scene): void {
    scene.remove(this.group);
  }

  /**
   * Updates the cloud each frame.
   *
   * @remarks The planets have to separate between explosions, otherwise a
   * single sustained overlap would respawn the effect the moment the previous
   * one finishes fading.
   * @remarks Each axis rotates at a constant rate (a fraction of
   * ROTATION_BASE_SPIN) so that the explosion tumbles steadily, and accumulates
   * via deltaTime so that framerate does not change the visual rate.
   * @remarks While the core is mostly opaque it anchors depth so that additive
   * shells do not z-fight each other. Once it has faded below 0.5 it stops
   * writing depth, so the shells behind it are not clipped by a near-invisible
   * plane.
   * @remarks The corona intensity multiplier is 3.2. The inward fade (uFadeT)
   * erases the outermost rim first, and noise-driven colour and alpha jitter
   * keeps it from looking uniform.
   *
   * @param {CollisionCloudUpdateParams} params - Per-frame inputs.
   */
  update(params: CollisionCloudUpdateParams): void {
    const {
      bodyAPosition: lansPos,
      bodyBPosition: itaPos,
      bodyARadius: lansRadius,
      bodyBRadius: itaRadius,
      time,
      deltaTime,
    } = params;
    const dist = lansPos.distanceTo(itaPos);
    const avgRadius = (lansRadius + itaRadius) * 0.5;
    const surfaceGap = Math.max(0, dist - lansRadius - itaRadius);
    /**
     * True when the planets are really apart (dist > 0). Both meshes reading
     * (0,0,0) would otherwise spawn the cloud at world origin, right on top of
     * Kultharja, producing a phantom "glow behind the sun".
     */
    const validPositions = dist > 1e-3;
    const inProximity =
      validPositions && surfaceGap < avgRadius * TRIGGER_GAP_SCALE;

    if (!inProximity) {
      this.wasOutOfProximity = true;
    }
    if (inProximity && this.wasOutOfProximity && !this.phaseActive) {
      this.phaseActive = true;
      this.phaseTime = 0;
      this.wasOutOfProximity = false;
    }
    if (this.phaseActive) {
      this.phaseTime += deltaTime;
    }

    const totalDuration = APEX_TIME + FADE_DURATION;
    if (!this.phaseActive || this.phaseTime >= totalDuration) {
      this.phaseActive = false;
      this.phaseTime = 0;
      this.group.visible = false;
      return;
    }

    const { opacity, sizeNorm } = computePhaseEnvelope(
      this.phaseTime,
      APEX_TIME,
      FADE_DURATION,
      GROWTH_RATE,
    );

    this.group.visible = true;
    this.group.position.lerpVectors(lansPos, itaPos, 0.5);

    this.group.rotation.x +=
      ROTATION_BASE_SPIN * COLLISION_ROTATION_AXIS_DAMPING.x * deltaTime;
    this.group.rotation.y +=
      ROTATION_BASE_SPIN * COLLISION_ROTATION_AXIS_DAMPING.y * deltaTime;
    this.group.rotation.z +=
      ROTATION_BASE_SPIN * COLLISION_ROTATION_AXIS_DAMPING.z * deltaTime;

    /**
     * Progress from apex to the end of the fade. Displacement is full at the
     * start (jagged debris) and collapses to a smooth sphere over the fade.
     * Pre-apex: 100%. Post-apex: linear ramp to 0. The core fades through alpha
     * (uOpacity), not displacement.
     */
    const postApexT =
      this.phaseTime <= APEX_TIME
        ? 0
        : Math.min(1, (this.phaseTime - APEX_TIME) / FADE_DURATION);
    const displacementEnvelope = 1 - postApexT;
    /**
     * Shader time, boosted so that all noise-driven vertex displacement scrolls
     * faster than wall-clock without affecting the phase clock.
     */
    const shaderTime = time * NOISE_TIME_SCALE;
    this.coreMesh.scale.setScalar(sizeNorm * avgRadius * CORE_RADIUS_SCALE);
    this.coreMaterial.uniforms.uTime.value = shaderTime;
    this.coreMaterial.uniforms.uDisplacementScale.value =
      CORE_BASE_DISPLACEMENT * displacementEnvelope;
    this.coreMaterial.uniforms.uOpacity.value = opacity;
    this.coreMaterial.depthWrite = opacity > 0.5;

    this.debrisMesh.scale.setScalar(sizeNorm * avgRadius * DEBRIS_RADIUS_SCALE);
    this.debrisMaterial.opacity = opacity * 0.85;
    this.debrisMesh.rotation.y +=
      DEBRIS_ROTATION_SPEED * DEBRIS_ROTATION_AXIS_DAMPING.y * deltaTime;
    this.debrisMesh.rotation.x +=
      DEBRIS_ROTATION_SPEED * DEBRIS_ROTATION_AXIS_DAMPING.x * deltaTime;

    this.coronaNearMesh.scale.setScalar(
      sizeNorm * avgRadius * CORONA_RADIUS_SCALE,
    );
    this.coronaFarMesh.scale.setScalar(
      sizeNorm * avgRadius * CORONA_RADIUS_SCALE,
    );
    /**
     * Envelope with a shorter fade window than the rest of the explosion, so
     * that the corona dissipates CORONA_FADE_LEAD seconds earlier. Recomputing
     * it gives an independent opacity curve without disturbing the master
     * timing used by core and shells.
     */
    const coronaPhase = computePhaseEnvelope(
      this.phaseTime,
      APEX_TIME,
      CORONA_FADE_DURATION,
      GROWTH_RATE,
    );
    const coronaFadeT =
      this.phaseTime <= APEX_TIME
        ? 0
        : Math.min(1, (this.phaseTime - APEX_TIME) / CORONA_FADE_DURATION);
    this.coronaNearMaterial.uniforms.uIntensity.value =
      coronaPhase.opacity * 3.2;
    this.coronaFarMaterial.uniforms.uIntensity.value =
      coronaPhase.opacity * 3.2;
    this.coronaNearMaterial.uniforms.uFadeT.value = coronaFadeT;
    this.coronaFarMaterial.uniforms.uFadeT.value = coronaFadeT;
    this.coronaNearMaterial.uniforms.uTime.value = shaderTime;
    this.coronaFarMaterial.uniforms.uTime.value = shaderTime;

    for (let i = 0; i < this.shellMeshes.length; i++) {
      const cfg = OUTER_SHELL_CONFIGS[i];
      this.shellMeshes[i].scale.setScalar(
        sizeNorm * avgRadius * cfg.radiusScale,
      );
      const mat = this.shellMaterials[i];
      mat.uniforms.uAlpha.value = opacity * cfg.opacity;
      mat.uniforms.uTime.value = shaderTime;
      mat.uniforms.uDisplacementScale.value =
        this.shellBaseDisplacements[i] * opacity;
    }
  }

  /**
   * Dispose of all GPU resources.
   */
  dispose(): void {
    this.debrisGeometry.dispose();
    this.coreGeometry.dispose();
    this.coronaGeometry.dispose();
    for (const g of this.shellGeometries) {
      g.dispose();
    }
    this.debrisMaterial.dispose();
    this.coreMaterial.dispose();
    this.coronaNearMaterial.dispose();
    this.coronaFarMaterial.dispose();
    for (const m of this.shellMaterials) {
      m.dispose();
    }
  }
}
