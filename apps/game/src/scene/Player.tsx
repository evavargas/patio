import { useFrame } from '@react-three/fiber';
import { CapsuleCollider, RigidBody, useBeforePhysicsStep, useRapier, type RapierRigidBody } from '@react-three/rapier';
import { Suspense, useEffect, useRef } from 'react';
import { Vector3, type Group } from 'three';
import { cameraState, inputState, playerMotion, playerPosition, resolveInput } from '../input/input-state';
import { markPlayable } from '../perf/perf-recorder';
import { stepPerfScript } from '../perf/perf-script';
import { Alien, HALF } from './Alien';
import { clampPitch, orbitOffset } from './camera-math';

type Controller = ReturnType<ReturnType<typeof useRapier>['world']['createCharacterController']>;

const STEP = 1 / 60;
const SPEED = 5;
const JUMP_SPEED = 7;
const GRAVITY = 20;
const RADIUS = 0.4;
// Tercera persona en 3/4: baja y cercana, con el personaje en el tercio alto para dejar libre abajo el espacio del HUD.
const CAMERA_DISTANCE = Math.hypot(2.4, 2.9, 7.4);
const LOOK_AHEAD = 3;
const LOOK_HEIGHT = 0.1;
const KEY_YAW_SPEED = 1.6; // rad/s con Q/E
const KEY_PITCH_SPEED = 0.9; // rad/s con R/F
const CAMERA_LIMIT = 13.5;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const tmp = new Vector3();
const tmp2 = new Vector3();

export function Player() {
  const { world } = useRapier();
  const body = useRef<RapierRigidBody>(null);
  const visual = useRef<Group>(null);
  const controller = useRef<Controller | null>(null);
  const vy = useRef(0);
  const grounded = useRef(false);
  const pos = useRef({ x: 0, y: 1, z: 0 });
  const frames = useRef(0);

  useEffect(() => {
    const c = world.createCharacterController(0.02);
    c.setUp({ x: 0, y: 1, z: 0 });
    c.enableAutostep(0.4, 0.2, false);
    c.enableSnapToGround(0.3);
    controller.current = c;
    return () => {
      controller.current = null;
      world.removeCharacterController(c);
    };
  }, [world]);

  useBeforePhysicsStep(() => {
    const c = controller.current;
    const b = body.current;
    const collider = b?.collider(0);
    if (!c || !b || !collider) return;
    stepPerfScript(pos.current.x, pos.current.z);
    resolveInput();
    if (grounded.current && vy.current < 0) vy.current = 0;
    if (inputState.jumpRequested && grounded.current) vy.current = JUMP_SPEED;
    inputState.jumpRequested = false;
    vy.current -= GRAVITY * STEP;
    c.computeColliderMovement(collider, {
      x: inputState.moveX * SPEED * STEP,
      y: vy.current * STEP,
      z: inputState.moveZ * SPEED * STEP,
    });
    const m = c.computedMovement();
    grounded.current = c.computedGrounded();
    playerMotion.grounded = grounded.current;
    pos.current = { x: pos.current.x + m.x, y: pos.current.y + m.y, z: pos.current.z + m.z };
    b.setNextKinematicTranslation(pos.current);
  });

  useFrame((state, delta) => {
    const v = visual.current;
    if (!v) return;
    v.getWorldPosition(tmp);
    playerPosition.x = tmp.x;
    playerPosition.y = tmp.y;
    playerPosition.z = tmp.z;
    const k = reducedMotion ? 1 : 1 - Math.exp(-6 * delta);
    // Orbita: el teclado mueve el objetivo; yaw y pitch lo siguen con inercia (directo con movimiento reducido).
    const cs = cameraState;
    cs.targetYaw += cs.keyYaw * KEY_YAW_SPEED * delta;
    cs.targetPitch = clampPitch(cs.targetPitch + cs.keyPitch * KEY_PITCH_SPEED * delta);
    const ko = reducedMotion ? 1 : 1 - Math.exp(-12 * delta);
    cs.yaw += (cs.targetYaw - cs.yaw) * ko;
    cs.pitch += (cs.targetPitch - cs.pitch) * ko;
    const [ox, oy, oz] = orbitOffset(cs.yaw, cs.pitch, CAMERA_DISTANCE);
    const cam = state.camera;
    cam.position.lerp(tmp2.set(tmp.x + ox, tmp.y + oy, tmp.z + oz), k);
    cam.position.x = Math.max(-CAMERA_LIMIT, Math.min(CAMERA_LIMIT, cam.position.x));
    cam.lookAt(tmp.x - Math.sin(cs.yaw) * LOOK_AHEAD, tmp.y + LOOK_HEIGHT, tmp.z - Math.cos(cs.yaw) * LOOK_AHEAD);
    if (++frames.current === 3 && controller.current) markPlayable(state.gl.getContext());
  });

  return (
    <RigidBody ref={body} type="kinematicPosition" colliders={false} position={[0, 1, 0]}>
      <CapsuleCollider args={[HALF - RADIUS, RADIUS]} />
      <group ref={visual}>
        <Suspense fallback={null}>
          <Alien />
        </Suspense>
      </group>
    </RigidBody>
  );
}
