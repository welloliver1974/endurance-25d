/** High-frequency effects bus (read by the renderer, written by the simulation). */
export const fx = {
  shake: 0,
  collision: 0,
  spark: 0,
  sparkX: 0,
  sparkZ: 0,
  smoke: 0,
  smokeX: 0,
  smokeZ: 0,
  pass: 0,
  curve: 0, // Current road curve (-1 to 1)
  surface: 'road' as 'road' | 'offroad' | 'ice' | 'wet', // Current surface type
};
