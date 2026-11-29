import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  GoogleMap,
  useJsApiLoader,
  Marker,
  InfoWindow,
} from "@react-google-maps/api";
import { MapPin, Loader2, ArrowUpRight, Navigation } from "lucide-react";
import { StatusBadge } from "@/components/StatusBadge";
import { CategoryBadge } from "@/components/CategoryBadge";
import type { Issue, IssueStatus } from "@/types/issue";

interface IssueMapOverviewProps {
  issues: Issue[];
  heightClass?: string;
}

const containerStyle = {
  width: "100%",
  height: "100%",
};

// Geographic center of Morocco
const MOROCCO_CENTER = {
  lat: 31.7917,
  lng: -7.0926,
};

const MOROCCO_DEFAULT_ZOOM = 6;

const STATUS_MARKER_COLORS: Record<IssueStatus, string> = {
  Reported: "#F59E0B",
  Assigned: "#2563EB",
  "In Progress": "#0D9488",
  Resolved: "#16A34A",
};

export const IssueMapOverview = ({
  issues,
  heightClass = "h-[340px]",
}: IssueMapOverviewProps) => {
  const [selectedIssue, setSelectedIssue] = useState<Issue | null>(null);
  const [map, setMap] = useState<google.maps.Map | null>(null);

  const { isLoaded, loadError } = useJsApiLoader({
    id: "google-map-script",
    googleMapsApiKey: import.meta.env.VITE_GOOGLE_MAPS_API_KEY || "",
  });

  const locatedIssues = useMemo(
    () =>
      issues.filter(
        (i) =>
          typeof i.location?.lat === "number" &&
          typeof i.location?.lng === "number" &&
          !Number.isNaN(i.location.lat) &&
          !Number.isNaN(i.location.lng)
      ),
    [issues]
  );

  const initialCenter = useMemo(() => {
    if (locatedIssues.length === 1) {
      return {
        lat: locatedIssues[0].location.lat,
        lng: locatedIssues[0].location.lng,
      };
    }
    return MOROCCO_CENTER;
  }, [locatedIssues]);

  const onLoad = useCallback((mapInstance: google.maps.Map) => {
    setMap(mapInstance);
  }, []);

  const onUnmount = useCallback(() => {
    setMap(null);
  }, []);

  useEffect(() => {
    if (!map || typeof google === "undefined") return;

    if (locatedIssues.length === 0) {
      map.setCenter(MOROCCO_CENTER);
      map.setZoom(MOROCCO_DEFAULT_ZOOM);
      return;
    }

    if (locatedIssues.length === 1) {
      map.setCenter({
        lat: locatedIssues[0].location.lat,
        lng: locatedIssues[0].location.lng,
      });
      map.setZoom(13);
      return;
    }

    const bounds = new google.maps.LatLngBounds();
    locatedIssues.forEach((issue) => {
      bounds.extend({
        lat: issue.location.lat,
        lng: issue.location.lng,
      });
    });
    map.fitBounds(bounds, 48);
  }, [map, locatedIssues]);

  if (loadError) {
    return (
      <div
        className={`flex flex-col justify-between rounded-xl border border-border bg-muted/40 p-4 ${heightClass}`}
      >
        <div className="flex items-center justify-between border-b border-border/70 pb-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <Navigation className="h-4 w-4 text-accent" />
            Geolocated Reports — Morocco ({locatedIssues.length})
          </div>
          <span className="text-xs text-muted-foreground">
            Map key required for live tiles
          </span>
        </div>

        <div className="my-3 flex-1 space-y-2 overflow-y-auto pr-1">
          {locatedIssues.length > 0 ? (
            locatedIssues.slice(0, 6).map((issue) => (
              <Link
                key={issue.id}
                to={`/issue/${issue.id}`}
                className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card p-2.5 text-sm transition-colors hover:border-accent/50"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium text-foreground">
                    {issue.title}
                  </p>
                  <p className="flex items-center gap-1 truncate text-xs text-muted-foreground">
                    <MapPin className="h-3 w-3 flex-shrink-0 text-accent" />
                    {issue.location.address ||
                      `${issue.location.lat.toFixed(4)}, ${issue.location.lng.toFixed(4)}`}
                  </p>
                </div>
                <StatusBadge
                  status={issue.status}
                  showIcon={false}
                  className="flex-shrink-0"
                />
              </Link>
            ))
          ) : (
            <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
              No geolocated issues recorded yet.
            </div>
          )}
        </div>
      </div>
    );
  }

  if (!isLoaded) {
    return (
      <div
        className={`flex items-center justify-center rounded-xl border border-border bg-muted/40 ${heightClass}`}
      >
        <div className="flex flex-col items-center gap-2">
          <Loader2 className="h-7 w-7 animate-spin text-accent" />
          <span className="text-xs font-medium text-muted-foreground">
            Loading Morocco civic issue map...
          </span>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden rounded-xl border border-border shadow-sm ${heightClass}`}
    >
      <GoogleMap
        mapContainerStyle={containerStyle}
        center={initialCenter}
        zoom={locatedIssues.length === 1 ? 13 : MOROCCO_DEFAULT_ZOOM}
        onLoad={onLoad}
        onUnmount={onUnmount}
        options={{
          streetViewControl: false,
          mapTypeControl: true,
          mapTypeControlOptions: {
            position: google.maps.ControlPosition.TOP_RIGHT,
          },
          zoomControl: true,
          fullscreenControl: true,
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
        {locatedIssues.map((issue) => (
          <Marker
            key={issue.id}
            position={{ lat: issue.location.lat, lng: issue.location.lng }}
            onClick={() => setSelectedIssue(issue)}
            icon={{
              path: google.maps.SymbolPath.CIRCLE,
              scale: 8,
              fillColor: STATUS_MARKER_COLORS[issue.status] || "#0D9488",
              fillOpacity: 0.95,
              strokeColor: "#FFFFFF",
              strokeWeight: 2,
            }}
          />
        ))}

        {selectedIssue && (
          <InfoWindow
            position={{
              lat: selectedIssue.location.lat,
              lng: selectedIssue.location.lng,
            }}
            onCloseClick={() => setSelectedIssue(null)}
          >
            <div className="max-w-[230px] space-y-2 p-1 text-foreground">
              <div className="flex flex-wrap items-center gap-1.5">
                <StatusBadge status={selectedIssue.status} showIcon={false} />
                <CategoryBadge
                  category={selectedIssue.category}
                  showIcon={false}
                />
              </div>
              <p className="text-sm font-semibold leading-snug text-slate-900">
                {selectedIssue.title}
              </p>
              {selectedIssue.location.address && (
                <p className="text-xs text-slate-600">
                  {selectedIssue.location.address}
                </p>
              )}
              <Link
                to={`/issue/${selectedIssue.id}`}
                className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline"
              >
                Inspect Report
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </InfoWindow>
        )}
      </GoogleMap>

      {/* Status Legend */}
      <div className="pointer-events-none absolute bottom-3 left-3 flex flex-wrap items-center gap-2.5 rounded-lg border border-border/80 bg-card/90 px-2.5 py-1.5 text-[11px] font-medium text-foreground shadow-sm backdrop-blur-sm">
        {(Object.entries(STATUS_MARKER_COLORS) as [IssueStatus, string][]).map(
          ([status, color]) => (
            <span key={status} className="inline-flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 rounded-full border border-white shadow-xs"
                style={{ backgroundColor: color }}
              />
              {status}
            </span>
          )
        )}
      </div>
    </div>
  );
};
