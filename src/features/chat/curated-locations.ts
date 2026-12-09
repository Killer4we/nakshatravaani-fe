import type { ChatEventLocation } from "@/lib/api/types";

export interface CuratedEventLocation extends ChatEventLocation {
  id: string;
  label: string;
  place: string;
  latitude: number;
  longitude: number;
  timezone: string;
  elevation_m: number;
}

/**
 * Curated table mirroring Orchestrator `app/orchestration/location_resolver.py`
 * (`_CURATED_CITIES`), guaranteeing validated coordinates and IANA timezones
 * without introducing a second independent geocoder in the frontend.
 */
export const CURATED_EVENT_LOCATIONS: readonly CuratedEventLocation[] = [
  { id: "mumbai", label: "Mumbai, India", place: "Mumbai, India", latitude: 19.076, longitude: 72.8777, timezone: "Asia/Kolkata", elevation_m: 0 },
  { id: "delhi", label: "New Delhi, India", place: "New Delhi, India", latitude: 28.6139, longitude: 77.209, timezone: "Asia/Kolkata", elevation_m: 0 },
  { id: "bengaluru", label: "Bengaluru, India", place: "Bengaluru, India", latitude: 12.9716, longitude: 77.5946, timezone: "Asia/Kolkata", elevation_m: 0 },
  { id: "hyderabad", label: "Hyderabad, India", place: "Hyderabad, India", latitude: 17.385, longitude: 78.4867, timezone: "Asia/Kolkata", elevation_m: 0 },
  { id: "chennai", label: "Chennai, India", place: "Chennai, India", latitude: 13.0827, longitude: 80.2707, timezone: "Asia/Kolkata", elevation_m: 0 },
  { id: "kolkata", label: "Kolkata, India", place: "Kolkata, India", latitude: 22.5726, longitude: 88.3639, timezone: "Asia/Kolkata", elevation_m: 0 },
  { id: "pune", label: "Pune, India", place: "Pune, India", latitude: 18.5204, longitude: 73.8567, timezone: "Asia/Kolkata", elevation_m: 0 },
  { id: "ahmedabad", label: "Ahmedabad, India", place: "Ahmedabad, India", latitude: 23.0225, longitude: 72.5714, timezone: "Asia/Kolkata", elevation_m: 0 },
  { id: "jaipur", label: "Jaipur, India", place: "Jaipur, India", latitude: 26.9124, longitude: 75.7873, timezone: "Asia/Kolkata", elevation_m: 0 },
  { id: "lucknow", label: "Lucknow, India", place: "Lucknow, India", latitude: 26.8467, longitude: 80.9462, timezone: "Asia/Kolkata", elevation_m: 0 },
  { id: "varanasi", label: "Varanasi, India", place: "Varanasi, India", latitude: 25.3176, longitude: 82.9739, timezone: "Asia/Kolkata", elevation_m: 0 },
  { id: "noida", label: "Noida, India", place: "Noida, India", latitude: 28.5355, longitude: 77.391, timezone: "Asia/Kolkata", elevation_m: 0 },
  { id: "gurugram", label: "Gurugram, India", place: "Gurugram, India", latitude: 28.4595, longitude: 77.0266, timezone: "Asia/Kolkata", elevation_m: 0 },
  { id: "chandigarh", label: "Chandigarh, India", place: "Chandigarh, India", latitude: 30.7333, longitude: 76.7794, timezone: "Asia/Kolkata", elevation_m: 0 },
  { id: "kathmandu", label: "Kathmandu, Nepal", place: "Kathmandu, Nepal", latitude: 27.7172, longitude: 85.324, timezone: "Asia/Kathmandu", elevation_m: 0 },
  { id: "colombo", label: "Colombo, Sri Lanka", place: "Colombo, Sri Lanka", latitude: 6.9271, longitude: 79.8612, timezone: "Asia/Colombo", elevation_m: 0 },
  { id: "dhaka", label: "Dhaka, Bangladesh", place: "Dhaka, Bangladesh", latitude: 23.8103, longitude: 90.4125, timezone: "Asia/Dhaka", elevation_m: 0 },
  { id: "dubai", label: "Dubai, UAE", place: "Dubai, UAE", latitude: 25.2048, longitude: 55.2708, timezone: "Asia/Dubai", elevation_m: 0 },
  { id: "singapore", label: "Singapore", place: "Singapore", latitude: 1.3521, longitude: 103.8198, timezone: "Asia/Singapore", elevation_m: 0 },
  { id: "london-uk", label: "London, UK", place: "London, UK", latitude: 51.5074, longitude: -0.1278, timezone: "Europe/London", elevation_m: 0 },
  { id: "london-ca", label: "London, Ontario, Canada", place: "London, Ontario, Canada", latitude: 42.9849, longitude: -81.2453, timezone: "America/Toronto", elevation_m: 0 },
  { id: "paris", label: "Paris, France", place: "Paris, France", latitude: 48.8566, longitude: 2.3522, timezone: "Europe/Paris", elevation_m: 0 },
  { id: "berlin", label: "Berlin, Germany", place: "Berlin, Germany", latitude: 52.52, longitude: 13.405, timezone: "Europe/Berlin", elevation_m: 0 },
  { id: "amsterdam", label: "Amsterdam, Netherlands", place: "Amsterdam, Netherlands", latitude: 52.3676, longitude: 4.9041, timezone: "Europe/Amsterdam", elevation_m: 0 },
  { id: "zurich", label: "Zurich, Switzerland", place: "Zurich, Switzerland", latitude: 47.3769, longitude: 8.5417, timezone: "Europe/Zurich", elevation_m: 0 },
  { id: "new-york", label: "New York, USA", place: "New York, USA", latitude: 40.7128, longitude: -74.006, timezone: "America/New_York", elevation_m: 0 },
  { id: "san-francisco", label: "San Francisco, USA", place: "San Francisco, USA", latitude: 37.7749, longitude: -122.4194, timezone: "America/Los_Angeles", elevation_m: 0 },
  { id: "los-angeles", label: "Los Angeles, USA", place: "Los Angeles, USA", latitude: 34.0522, longitude: -118.2437, timezone: "America/Los_Angeles", elevation_m: 0 },
  { id: "chicago", label: "Chicago, USA", place: "Chicago, USA", latitude: 41.8781, longitude: -87.6298, timezone: "America/Chicago", elevation_m: 0 },
  { id: "seattle", label: "Seattle, USA", place: "Seattle, USA", latitude: 47.6062, longitude: -122.3321, timezone: "America/Los_Angeles", elevation_m: 0 },
  { id: "boston", label: "Boston, USA", place: "Boston, USA", latitude: 42.3601, longitude: -71.0589, timezone: "America/New_York", elevation_m: 0 },
  { id: "toronto", label: "Toronto, Canada", place: "Toronto, Canada", latitude: 43.6532, longitude: -79.3832, timezone: "America/Toronto", elevation_m: 0 },
  { id: "vancouver", label: "Vancouver, Canada", place: "Vancouver, Canada", latitude: 49.2827, longitude: -123.1207, timezone: "America/Vancouver", elevation_m: 0 },
  { id: "tokyo", label: "Tokyo, Japan", place: "Tokyo, Japan", latitude: 35.6762, longitude: 139.6503, timezone: "Asia/Tokyo", elevation_m: 0 },
  { id: "sydney", label: "Sydney, Australia", place: "Sydney, Australia", latitude: -33.8688, longitude: 151.2093, timezone: "Australia/Sydney", elevation_m: 0 },
  { id: "melbourne", label: "Melbourne, Australia", place: "Melbourne, Australia", latitude: -37.8136, longitude: 144.9631, timezone: "Australia/Melbourne", elevation_m: 0 },
] as const;

export function filterCuratedLocations(query: string): readonly CuratedEventLocation[] {
  const clean = query.trim().toLowerCase();
  if (!clean) return CURATED_EVENT_LOCATIONS;
  return CURATED_EVENT_LOCATIONS.filter(
    (loc) =>
      loc.label.toLowerCase().includes(clean) ||
      loc.timezone.toLowerCase().includes(clean),
  );
}

export function toEventLocationPayload(loc: CuratedEventLocation): ChatEventLocation {
  return {
    place: loc.place,
    latitude: loc.latitude,
    longitude: loc.longitude,
    timezone: loc.timezone,
    elevation_m: loc.elevation_m,
  };
}

const MATCHING_ID_RE = /^[A-Za-z0-9_-]{1,128}$/;

export function isValidMatchingId(raw: string | null | undefined): raw is string {
  if (typeof raw !== "string") return false;
  const trimmed = raw.trim();
  return MATCHING_ID_RE.test(trimmed);
}
