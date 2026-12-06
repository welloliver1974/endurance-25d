'use client';

import { CameraRig } from './CameraRig';
import { Coast } from './Coast';
import { Effects } from './Effects';
import { Lighting } from './Lighting';
import { PlayerCar } from './PlayerCar';
import { RoadWorld } from './RoadWorld';
import { Scenery } from './Scenery';
import { Simulation } from './Simulation';
import { Sky } from './Sky';
import { TrackDetails } from './TrackDetails';
import { Traffic } from './Traffic';
import { Weather } from './Weather';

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
      <PlayerCar />
      <Traffic />
      <Weather />
      <Effects />
      <CameraRig />
    </>
  );
}
