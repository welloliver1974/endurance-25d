import type { DayConfig, WeatherEvent } from './types';

/**
 * Weather director: deterministic per day seed. Events are generated once when
 * the day starts — never per frame — so retrying a day gives the same weather.
 */
export function createWeatherPlan(config: DayConfig, rng: () => number): WeatherEvent[] {
  const events: WeatherEvent[] = [];
  const duration = config.duration;

  if (config.fogEnabled) {
    const [a, b] = config.fogWindow;
    const [dmin, dmax] = config.fogDuration;
    const start = (a + rng() * Math.max(0, b - a)) * duration;
    const length = dmin + rng() * Math.max(0, dmax - dmin);
    events.push({
      kind: 'fog',
      start: Math.round(start * 10) / 10,
      end: Math.round(Math.min(duration - 1, start + length) * 10) / 10,
      intensity: config.fogIntensity,
    });
  }

  if (config.snowEnabled) {
    const [a, b] = config.snowWindow;
    const [dmin, dmax] = config.snowDuration;
    const start = (a + rng() * Math.max(0, b - a)) * duration;
    const length = dmin + rng() * Math.max(0, dmax - dmin);
    events.push({
      kind: 'snow',
      start: Math.round(start * 10) / 10,
      end: Math.round(Math.min(duration - 1, start + length) * 10) / 10,
      intensity: config.snowIntensity,
    });
  }

  return events.sort((x, y) => x.start - y.start);
}

export function weatherAt(events: WeatherEvent[], elapsed: number): { fog: number; snow: number } {
  let fog = 0;
  let snow = 0;
  for (const event of events) {
    if (elapsed >= event.start && elapsed <= event.end) {
      if (event.kind === 'fog') fog = Math.max(fog, event.intensity);
      else snow = Math.max(snow, event.intensity);
    }
  }
  return { fog, snow };
}
