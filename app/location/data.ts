import type { LngLat } from '../map/geo';

/** Where the map goes. Each new object moves it, even to the same place. */
export type Target = { at: LngLat; zoom: number };

/** The place under the figure. */
export type Spot = { at: LngLat; zoom: number; name: string | null };

/** The first view, before anyone has said where they are. */
export const START: Target = { at: [79.5, 21.5], zoom: 3.9 };

/** Close enough to see single streets. A spot counts only from this zoom. */
export const STREET_ZOOM = 14.5;
export const CLOSE_ZOOM = 16.4;
export const CITY_ZOOM = 12;

/** A fix less exact than this gets a note, in metres. */
export const ROUGH = 100;

/** Places to start from when someone chooses their spot by hand. */
export const CITIES: Record<string, LngLat> = {
  Ahmedabad: [72.5714, 23.0225], Bengaluru: [77.5946, 12.9716], Bhopal: [77.4126, 23.2599],
  Bhubaneswar: [85.8245, 20.2961], Chandigarh: [76.7794, 30.7333], Chennai: [80.2707, 13.0827],
  Coimbatore: [76.9558, 11.0168], Dehradun: [78.0322, 30.3165], Delhi: [77.209, 28.6139],
  Guwahati: [91.7362, 26.1445], Hyderabad: [78.4867, 17.385], Indore: [75.8577, 22.7196],
  Jaipur: [75.7873, 26.9124], Kochi: [76.2673, 9.9312], Kolkata: [88.3639, 22.5726],
  Lucknow: [80.9462, 26.8467], Madurai: [78.1198, 9.9252], Mumbai: [72.8777, 19.076],
  Mysuru: [76.6394, 12.2958], Nagpur: [79.0882, 21.1458], Patna: [85.1376, 25.5941],
  Pune: [73.8567, 18.5204], Raipur: [81.6296, 21.2514], Ranchi: [85.3096, 23.3441],
  Surat: [72.8311, 21.1702], Thiruvananthapuram: [76.9366, 8.5241], Vadodara: [73.1812, 22.3072],
  Varanasi: [82.9739, 25.3176], Visakhapatnam: [83.2185, 17.6868],
};
