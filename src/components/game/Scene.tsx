'use client';

import * as THREE from 'three';
import { CameraRig } from './CameraRig';
import { Coast } from './Coast';
import { Effects } from './Effects';
import { DynamicLight } from './DynamicLight';
import { fx } from '@/utils/fxBus';
import { calculateTurnDirection } from '@/game/v2-lighting';
import { Lighting } from './Lighting';
import { PlayerCar } from './PlayerCar';
import { RoadWorld } from './RoadWorld';
import { Scenery } from './Scenery';
import { Simulation } from './Simulation';
import { Sky } from './Sky';
import { TrackDetails } from './TrackDetails';
import { Traffic } from './Traffic';
import { Weather } from './Weather';
import { sim } from '@/utils/simBus';

export function Scene() {
  return (
    <>
      <fogExp2 attach="fog" args={['#BFE6FF', 0.0024]} />
      <Simulation />
      <Lighting />
      <Sky />
      <RoadWorld />
      <Coast />
      <TrackDetails />
      <Scenery />
      <pointLight position={[sim.playerX, 5, 0]} intensity={1.5} distance={100} decay={2} color="#ffffff" />
      <PlayerCar />
      <Traffic />
      {/* V2: dynamic headlights, one per side of the car */}
      <DynamicLight
        position={[-3, 1, -15]}
        intensity={1.4}
        color={new THREE.Color('#FFD2B8')}
        curve={fx.curve || 0}
        turnDirection={calculateTurnDirection(sim.curve, 0)}
        surface={fx.surface || 'road'}
        animationScale={2}
        showSpotlight={true}
      />
      <DynamicLight
        position={[3, 1, -15]}
        intensity={1.4}
        color={new THREE.Color('#FFD2B8')}
        curve={fx.curve || 0}
        turnDirection={calculateTurnDirection(sim.curve, 0)}
        surface={fx.surface || 'road'}
        animationScale={2}
        showSpotlight={true}
      />
      <Weather />
      <Effects />
      <CameraRig />
    </>
  );
}
