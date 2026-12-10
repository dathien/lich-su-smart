import * as THREE from 'three';
import type { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

export type CameraPresetId = 'overview' | 'front' | 'angled' | 'top' | 'closeup';

export interface CameraPose {
  pos: THREE.Vector3;
  target: THREE.Vector3;
}

export class CameraManager {
  private center = new THREE.Vector3(0, 0.8, 0);
  private radius = 5.5;
  private goalPos: THREE.Vector3 | null = null;
  private goalTarget: THREE.Vector3 | null = null;
  private defaultPos = new THREE.Vector3(7, 5, 8);
  private defaultTarget = new THREE.Vector3(0, 0.8, 0);
  private heightAt: ((x: number, z: number) => number) | null = null;

  configureFromObject(
    root: THREE.Object3D,
    fallbackDefault: { pos: [number, number, number]; target: [number, number, number] },
    heightAt?: (x: number, z: number) => number,
  ) {
    this.heightAt = heightAt ?? null;
    const box = new THREE.Box3().setFromObject(root);
    if (!box.isEmpty()) {
      const sphere = new THREE.Sphere();
      box.getBoundingSphere(sphere);
      this.center.copy(sphere.center);
      this.center.y = Math.max(0.25, Math.min(this.center.y, box.max.y * 0.6));
      this.radius = Math.max(2.6, Math.min(sphere.radius, 9.5));
    }
    this.defaultPos.set(...fallbackDefault.pos);
    this.defaultTarget.set(...fallbackDefault.target);
  }

  getPresetPose(preset: CameraPresetId): CameraPose {
    const c = this.defaultTarget.clone();
    const d = Math.max(4.6, this.radius * 1.48);

    switch (preset) {
      case 'overview':
        return { pos: this.defaultPos.clone(), target: this.defaultTarget.clone() };
      case 'front':
        return {
          pos: new THREE.Vector3(c.x, c.y + d * 0.34, c.z + d * 1.05),
          target: c,
        };
      case 'angled':
        return {
          pos: new THREE.Vector3(c.x - d * 0.78, c.y + d * 0.48, c.z + d * 0.76),
          target: c,
        };
      case 'top':
        return {
          pos: new THREE.Vector3(c.x, c.y + d * 1.25, c.z + d * 0.24),
          target: c,
        };
      case 'closeup':
        return {
          pos: new THREE.Vector3(c.x + d * 0.42, c.y + d * 0.3, c.z + d * 0.46),
          target: c,
        };
    }
  }

  flyTo(pos: [number, number, number] | THREE.Vector3, target: [number, number, number] | THREE.Vector3) {
    this.goalPos = pos instanceof THREE.Vector3 ? pos.clone() : new THREE.Vector3(...pos);
    this.goalTarget = target instanceof THREE.Vector3 ? target.clone() : new THREE.Vector3(...target);
  }

  flyToPreset(preset: CameraPresetId) {
    const pose = this.getPresetPose(preset);
    this.goalPos = pose.pos;
    this.goalTarget = pose.target;
  }

  cancelTransition() {
    this.goalPos = null;
    this.goalTarget = null;
  }

  /** Smoothly dolly camera closer (factor < 1) or farther (factor > 1) relative to OrbitControls target */
  zoomBy(camera: THREE.PerspectiveCamera, controls: OrbitControls, factor: number) {
    const target = (this.goalTarget ?? controls.target).clone();
    const currentPos = (this.goalPos ?? camera.position).clone();
    const offset = currentPos.sub(target);
    const currentDist = offset.length();
    if (currentDist < 0.001) return;

    const minDist = controls.minDistance || 2.0;
    const maxDist = controls.maxDistance || 24.0;
    const nextDist = THREE.MathUtils.clamp(currentDist * factor, minDist, maxDist);
    offset.setLength(nextDist);

    this.goalTarget = target;
    this.goalPos = target.clone().add(offset);
  }

  update(camera: THREE.PerspectiveCamera, controls: OrbitControls, dt: number) {
    if (this.goalPos && this.goalTarget) {
      const lambda = 4.6;
      camera.position.x = THREE.MathUtils.damp(camera.position.x, this.goalPos.x, lambda, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, this.goalPos.y, lambda, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, this.goalPos.z, lambda, dt);
      controls.target.x = THREE.MathUtils.damp(controls.target.x, this.goalTarget.x, lambda, dt);
      controls.target.y = THREE.MathUtils.damp(controls.target.y, this.goalTarget.y, lambda, dt);
      controls.target.z = THREE.MathUtils.damp(controls.target.z, this.goalTarget.z, lambda, dt);
      if (
        camera.position.distanceTo(this.goalPos) < 0.05 &&
        controls.target.distanceTo(this.goalTarget) < 0.05
      ) {
        this.goalPos = null;
        this.goalTarget = null;
      }
    }

    controls.update();

    // Prevent camera from clipping below natural terrain or plinth floor
    const minGroundY = this.heightAt ? this.heightAt(camera.position.x, camera.position.z) + 0.65 : 0.45;
    if (camera.position.y < minGroundY) {
      camera.position.y = minGroundY;
    }
  }
}
