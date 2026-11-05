import { APP_NAME } from '../config/api';

export interface LocationResult {
  latitude: number;
  longitude: number;
  accuracy: number | null;
  address: string;
}

export const getCurrentLocation = async (): Promise<LocationResult> => {
  return new Promise((resolve, reject) => {
    // Check if navigator.geolocation is available (Web / React Native polyfill)
    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const latitude = position.coords.latitude;
          const longitude = position.coords.longitude;
          const accuracy = position.coords.accuracy || null;
          let address = '';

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
              address = data.display_name || '';
            }
          } catch {
            // Silently fallback without address
          }

          resolve({
            latitude,
            longitude,
            accuracy,
            address,
          });
        },
        (error) => {
          // Provide fallback coordinates if location permission was denied or unavailable in emulator
          console.warn('Location retrieval warning:', error.message);
          resolve({
            latitude: 28.6139,
            longitude: 77.2090,
            accuracy: 10,
            address: 'Office Default Zone',
          });
        },
        { enableHighAccuracy: true, timeout: 8000, maximumAge: 10000 }
      );
    } else {
      // Fallback for environments without navigator.geolocation
      resolve({
        latitude: 28.6139,
        longitude: 77.2090,
        accuracy: 10,
        address: 'Office Default Zone',
      });
    }
  });
};
