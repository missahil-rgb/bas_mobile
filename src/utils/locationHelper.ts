import { Platform } from 'react-native';
import * as Location from 'expo-location';
import { APP_NAME } from '../config/api';

export interface LocationResult {
  latitude: number;
  longitude: number;
  accuracy: number | null;
  address: string;
}

/**
 * Calculates distance in meters between two GPS coordinates using the Haversine formula.
 */
export const getDistanceInMeters = (
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number => {
  const R = 6371e3; // Earth radius in meters
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const phi1 = toRad(lat1);
  const phi2 = toRad(lat2);
  const deltaPhi = toRad(lat2 - lat1);
  const deltaLambda = toRad(lon2 - lon1);

  const a =
    Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
    Math.cos(phi1) *
      Math.cos(phi2) *
      Math.sin(deltaLambda / 2) *
      Math.sin(deltaLambda / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return Math.round(R * c);
};

/**
 * Reverse geocodes coordinates to a human-readable street address.
 */
export const reverseGeocodeCoords = async (
  latitude: number,
  longitude: number
): Promise<string> => {
  // 1. Try native Expo reverse geocoding
  try {
    const results = await Location.reverseGeocodeAsync({ latitude, longitude });
    if (results && results.length > 0) {
      const item = results[0];
      const addressParts = [
        item.streetNumber ? `${item.streetNumber} ${item.street || ''}`.trim() : item.street || item.name,
        item.district || item.subregion,
        item.city,
        item.region,
        item.postalCode,
        item.country,
      ].filter((part): part is string => typeof part === 'string' && part.trim().length > 0);

      // Remove duplicates while preserving order
      const uniqueParts = Array.from(new Set(addressParts.map((p) => p.trim())));
      if (uniqueParts.length > 0) {
        return uniqueParts.join(', ');
      }
    }
  } catch (nativeErr) {
    console.warn('Native reverse geocode warning:', nativeErr);
  }

  // 2. Fallback to OpenStreetMap Nominatim reverse geocode
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`,
      {
        headers: {
          'User-Agent': `${APP_NAME}MobileApp/1.0`,
        },
      }
    );
    if (res.ok) {
      const data = await res.json();
      if (data && data.display_name) {
        return String(data.display_name).trim();
      }
    }
  } catch {
    // Ignore fallback network error
  }

  // 3. Fallback coordinates string ensuring address is never empty (required by backend)
  return `GPS Location (${latitude.toFixed(5)}, ${longitude.toFixed(5)})`;
};

/**
 * Obtains the live GPS location of the device using expo-location.
 * Throws clear, user-friendly errors if permissions are denied or GPS is turned off.
 */
export const getCurrentLocation = async (): Promise<LocationResult> => {
  // Verify location services (GPS toggle on device)
  try {
    const isLocationServicesEnabled = await Location.hasServicesEnabledAsync();
    if (!isLocationServicesEnabled) {
      throw new Error(
        'GPS / Location Services are turned off on your device. Please turn on Location in your device settings to punch in.'
      );
    }
  } catch (err: any) {
    if (err?.message?.includes('Location Services')) {
      throw err;
    }
    // On some simulators or web, hasServicesEnabledAsync may throw, proceed to permission check
  }

  // Request foreground permission
  const { status, canAskAgain } = await Location.requestForegroundPermissionsAsync();
  if (status !== Location.PermissionStatus.GRANTED) {
    if (!canAskAgain) {
      throw new Error(
        'Location permission is permanently denied. Please enable Location permission for BAS in your device Settings.'
      );
    }
    throw new Error(
      'Location permission was denied. Location access is required to verify attendance.'
    );
  }

  // Fetch live high-accuracy GPS coordinates
  let position: Location.LocationObject | null = null;
  try {
    // Attempt high accuracy position with a timeout
    const positionPromise = Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.High,
    });
    const timeoutPromise = new Promise<null>((_, reject) =>
      setTimeout(() => reject(new Error('GPS location request timed out.')), 10000)
    );

    position = (await Promise.race([positionPromise, timeoutPromise])) as Location.LocationObject;
  } catch {
    // Fallback: Try last known recent position if fresh lock takes too long indoors
    try {
      const lastKnown = await Location.getLastKnownPositionAsync({
        maxAge: 30000,
      });
      if (lastKnown) {
        position = lastKnown;
      } else {
        // Retry once with balanced accuracy
        position = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
      }
    } catch (retryErr: any) {
      throw new Error(
        'Unable to detect your live location. Please ensure you have a clear GPS signal and try again.'
      );
    }
  }

  if (!position || !position.coords) {
    throw new Error('Unable to retrieve coordinates from device GPS.');
  }

  const { latitude, longitude, accuracy } = position.coords;

  if (
    latitude === undefined ||
    longitude === undefined ||
    Number.isNaN(latitude) ||
    Number.isNaN(longitude)
  ) {
    throw new Error('Invalid GPS coordinates received from device.');
  }

  // Reverse geocode to get actual human-readable address
  const address = await reverseGeocodeCoords(latitude, longitude);

  return {
    latitude,
    longitude,
    accuracy: accuracy !== null && !Number.isNaN(accuracy) ? Math.round(accuracy) : null,
    address,
  };
};
