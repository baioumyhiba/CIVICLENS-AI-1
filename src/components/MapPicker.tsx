import { useState, useCallback } from "react";
import { GoogleMap, useJsApiLoader, Marker } from "@react-google-maps/api";
import { MapPin, Loader2 } from "lucide-react";
import type { Location } from "@/types/issue";

interface MapPickerProps {
  location: Location | null;
  onLocationChange: (location: Location) => void;
  readonly?: boolean;
  className?: string;
}

const containerStyle = {
  width: "100%",
  height: "100%",
};

// Default geographic center of Morocco
const MOROCCO_CENTER = {
  lat: 31.7917,
  lng: -7.0926,
};

const MOROCCO_DEFAULT_ZOOM = 6;

const MOROCCAN_CITIES = [
  { name: "Rabat", lat: 34.0209, lng: -6.8416 },
  { name: "Casablanca", lat: 33.5731, lng: -7.5898 },
  { name: "Marrakech", lat: 31.6295, lng: -7.9811 },
  { name: "Fès", lat: 34.0181, lng: -5.0078 },
  { name: "Tanger", lat: 35.7595, lng: -5.834 },
  { name: "Agadir", lat: 30.4278, lng: -9.5981 },
  { name: "Meknès", lat: 33.8935, lng: -5.5473 },
  { name: "Oujda", lat: 34.6814, lng: -1.9086 },
] as const;

export const MapPicker = ({
  location,
  onLocationChange,
  readonly = false,
  className,
}: MapPickerProps) => {
  const [map, setMap] = useState<google.maps.Map | null>(null);

  const { isLoaded, loadError } = useJsApiLoader({
    id: "google-map-script",
    googleMapsApiKey: import.meta.env.VITE_GOOGLE_MAPS_API_KEY || "",
  });

  const onLoad = useCallback((mapInstance: google.maps.Map) => {
    setMap(mapInstance);
  }, []);

  const onUnmount = useCallback(() => {
    setMap(null);
  }, []);

  const handleClick = useCallback(
    (e: google.maps.MapMouseEvent) => {
      if (readonly || !e.latLng) return;

      const lat = e.latLng.lat();
      const lng = e.latLng.lng();

      const geocoder = new google.maps.Geocoder();
      geocoder.geocode({ location: { lat, lng } }, (results, status) => {
        const address =
          status === "OK" && results?.[0]
            ? results[0].formatted_address
            : undefined;
        onLocationChange({ lat, lng, address });
      });
    },
    [onLocationChange, readonly]
  );

  const jumpToCity = (lat: number, lng: number) => {
    if (!map) return;
    map.panTo({ lat, lng });
    map.setZoom(12);
  };

  if (loadError) {
    return (
      <div
        className={`flex items-center justify-center rounded-xl border border-border bg-muted/60 ${className}`}
      >
        <div className="p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-border bg-card shadow-sm">
            <MapPin className="h-6 w-6 text-accent" />
          </div>
          <p className="mt-3 text-sm font-medium text-foreground">
            Interactive map unavailable
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Check your Google Maps API key configuration or use live GPS
            coordinates.
          </p>
        </div>
      </div>
    );
  }

  if (!isLoaded) {
    return (
      <div
        className={`flex items-center justify-center rounded-xl border border-border bg-muted/40 ${className}`}
      >
        <div className="flex flex-col items-center gap-2">
          <Loader2 className="h-7 w-7 animate-spin text-accent" />
          <span className="text-xs font-medium text-muted-foreground">
            Loading Morocco map canvas...
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      {!readonly && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Quick Jump:
          </span>
          {MOROCCAN_CITIES.map((city) => (
            <button
              key={city.name}
              type="button"
              onClick={() => jumpToCity(city.lat, city.lng)}
              className="rounded-md border border-border bg-card px-2 py-0.5 text-xs font-medium text-foreground transition-colors hover:border-accent/50 hover:bg-secondary"
            >
              {city.name}
            </button>
          ))}
        </div>
      )}

      <div
        className={`relative overflow-hidden rounded-xl border border-border shadow-sm ${className}`}
      >
        <GoogleMap
          mapContainerStyle={containerStyle}
          center={location || MOROCCO_CENTER}
          zoom={location ? 15 : MOROCCO_DEFAULT_ZOOM}
          onLoad={onLoad}
          onUnmount={onUnmount}
          onClick={handleClick}
          options={{
            streetViewControl: false,
            mapTypeControl: false,
            fullscreenControl: true,
            zoomControl: true,
            gestureHandling: "greedy",
            styles: [
              {
                featureType: "poi",
                elementType: "labels",
                stylers: [{ visibility: "off" }],
              },
            ],
          }}
        >
          {location && (
            <Marker
              position={{ lat: location.lat, lng: location.lng }}
              animation={google.maps.Animation.DROP}
            />
          )}
        </GoogleMap>

        {!readonly && !location && (
          <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center px-3">
            <div className="rounded-lg border border-border bg-card/95 px-3.5 py-2 shadow-md backdrop-blur-sm">
              <p className="flex items-center gap-2 text-xs font-semibold text-foreground">
                <MapPin className="h-3.5 w-3.5 text-accent" />
                Click anywhere on the Morocco map to pin the issue location
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
