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

// Default center (can be customized to your campus location)
const defaultCenter = {
  lat: 28.6139,
  lng: 77.209,
};

export const MapPicker = ({ location, onLocationChange, readonly = false, className }: MapPickerProps) => {
  const [map, setMap] = useState<google.maps.Map | null>(null);

  const { isLoaded, loadError } = useJsApiLoader({
    id: "google-map-script",
    googleMapsApiKey: import.meta.env.VITE_GOOGLE_MAPS_API_KEY || "",
  });

  const onLoad = useCallback((map: google.maps.Map) => {
    setMap(map);
  }, []);

  const onUnmount = useCallback(() => {
    setMap(null);
  }, []);

  const handleClick = useCallback(
    (e: google.maps.MapMouseEvent) => {
      if (readonly || !e.latLng) return;

      const lat = e.latLng.lat();
      const lng = e.latLng.lng();

      // Get address from coordinates
      const geocoder = new google.maps.Geocoder();
      geocoder.geocode({ location: { lat, lng } }, (results, status) => {
        const address = status === "OK" && results?.[0] ? results[0].formatted_address : undefined;
        onLocationChange({ lat, lng, address });
      });
    },
    [onLocationChange, readonly]
  );

  if (loadError) {
    return (
      <div className={`flex items-center justify-center rounded-xl border border-border bg-muted/60 ${className}`}>
        <div className="p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-card shadow-sm border border-border">
            <MapPin className="h-6 w-6 text-accent" />
          </div>
          <p className="mt-3 text-sm font-medium text-foreground">
            Interactive map unavailable
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Check your Google Maps API key configuration or use live GPS coordinates.
          </p>
        </div>
      </div>
    );
  }

  if (!isLoaded) {
    return (
      <div className={`flex items-center justify-center rounded-xl border border-border bg-muted/40 ${className}`}>
        <div className="flex flex-col items-center gap-2">
          <Loader2 className="h-7 w-7 animate-spin text-accent" />
          <span className="text-xs font-medium text-muted-foreground">Loading map canvas...</span>
        </div>
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden rounded-xl border border-border shadow-sm ${className}`}>
      <GoogleMap
        mapContainerStyle={containerStyle}
        center={location || defaultCenter}
        zoom={location ? 16 : 14}
        onLoad={onLoad}
        onUnmount={onUnmount}
        onClick={handleClick}
        options={{
          streetViewControl: false,
          mapTypeControl: false,
          fullscreenControl: false,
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
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-primary/5">
          <div className="rounded-lg border border-border bg-card/95 px-4 py-2 shadow-md backdrop-blur-sm">
            <p className="flex items-center gap-2 text-xs font-semibold text-foreground">
              <MapPin className="h-3.5 w-3.5 text-accent" />
              Click anywhere on the map to pin the issue location
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
