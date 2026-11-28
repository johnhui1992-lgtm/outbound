"use client";

import { useEffect, useRef, useState } from "react";
import type { Place } from "@/lib/types";

const HK_CENTER = { lat: 22.3193, lng: 114.1694 };
const HK_ZOOM = 11;

declare global {
  interface Window {
    google?: typeof google;
    __obMapsInit?: () => void;
  }
}

type GoogleMaps = typeof google.maps;

function loadMapsScript(apiKey: string): Promise<GoogleMaps> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("no window"));
  }
  if (window.google?.maps) {
    return Promise.resolve(window.google.maps);
  }

  const existing = document.querySelector<HTMLScriptElement>("script[data-ob-maps]");
  if (existing) {
    return new Promise((resolve, reject) => {
      existing.addEventListener("load", () => {
        if (window.google?.maps) resolve(window.google.maps);
        else reject(new Error("Maps failed to load"));
      });
      existing.addEventListener("error", () => reject(new Error("Maps script error")));
    });
  }

  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}`;
    script.async = true;
    script.defer = true;
    script.dataset.obMaps = "1";
    script.onload = () => {
      if (window.google?.maps) resolve(window.google.maps);
      else reject(new Error("Maps unavailable after load"));
    };
    script.onerror = () => reject(new Error("Failed to load Google Maps"));
    document.head.appendChild(script);
  });
}

export function HkMap({
  places,
  selectedId,
  onSelect,
  apiKey,
}: {
  places: Place[];
  selectedId?: string | null;
  onSelect: (id: string) => void;
  apiKey?: string;
}) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapObj = useRef<google.maps.Map | null>(null);
  const markersRef = useRef<Map<string, google.maps.Marker>>(new Map());
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const [status, setStatus] = useState<"idle" | "loading" | "ready" | "error" | "missing">(
    apiKey ? "idle" : "missing",
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!apiKey) {
      setStatus("missing");
      return;
    }
    let cancelled = false;
    setStatus("loading");

    loadMapsScript(apiKey)
      .then((maps) => {
        if (cancelled || !mapRef.current) return;
        const map = new maps.Map(mapRef.current, {
          center: HK_CENTER,
          zoom: HK_ZOOM,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: true,
          zoomControl: true,
          clickableIcons: false,
          styles: [
            { featureType: "poi", stylers: [{ visibility: "off" }] },
            { featureType: "transit", stylers: [{ visibility: "simplified" }] },
          ],
        });
        mapObj.current = map;
        setStatus("ready");
      })
      .catch((err: Error) => {
        if (cancelled) return;
        setErrorMsg(err.message);
        setStatus("error");
      });

    return () => {
      cancelled = true;
    };
  }, [apiKey]);

  useEffect(() => {
    if (status !== "ready" || !mapObj.current || !window.google?.maps) return;
    const maps = window.google.maps;
    const map = mapObj.current;
    const known = markersRef.current;
    const nextIds = new Set(places.map((p) => p.id));

    for (const [id, marker] of known) {
      if (!nextIds.has(id)) {
        marker.setMap(null);
        known.delete(id);
      }
    }

    places.forEach((place) => {
      let marker = known.get(place.id);
      if (!marker) {
        marker = new maps.Marker({
          position: { lat: place.lat, lng: place.lng },
          map,
          title: place.name,
          icon: {
            path: maps.SymbolPath.CIRCLE,
            scale: 8,
            fillColor: place.accent,
            fillOpacity: 0.95,
            strokeColor: "#ffffff",
            strokeWeight: 2,
          },
        });
        marker.addListener("click", () => onSelectRef.current(place.id));
        known.set(place.id, marker);
      } else {
        marker.setPosition({ lat: place.lat, lng: place.lng });
        marker.setMap(map);
      }

      const active = place.id === selectedId;
      marker.setIcon({
        path: maps.SymbolPath.CIRCLE,
        scale: active ? 11 : 8,
        fillColor: place.accent,
        fillOpacity: 0.95,
        strokeColor: active ? "#1c3354" : "#ffffff",
        strokeWeight: active ? 3 : 2,
      });
      marker.setZIndex(active ? 999 : 1);
    });

    if (selectedId) {
      const selected = places.find((p) => p.id === selectedId);
      if (selected) {
        map.panTo({ lat: selected.lat, lng: selected.lng });
        if ((map.getZoom() ?? HK_ZOOM) < 12) map.setZoom(13);
      }
    }
  }, [places, selectedId, status]);

  if (!apiKey || status === "missing") {
    return null;
  }

  return (
    <div className="map-wrap">
      <div ref={mapRef} className="map-canvas" role="application" aria-label="Hong Kong Google Map" />
      {status === "loading" && (
        <div className="map-overlay" aria-live="polite">
          Loading Google Map…
        </div>
      )}
      {status === "error" && (
        <div className="map-overlay map-overlay-error" role="alert">
          Couldn’t load Google Maps{errorMsg ? `: ${errorMsg}` : ""}. Check the API key and Maps
          JavaScript API enablement.
        </div>
      )}
    </div>
  );
}
