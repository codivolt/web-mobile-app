import React, { useEffect, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";

import { Text } from "./Typography";
import { colors, radius } from "../theme";
import type { LatLng } from "./AddressMapPicker.types";

export type { LatLng };

interface AddressMapPickerProps {
  value: LatLng | null;
  onChange: (coords: LatLng) => void;
  height?: number;
}

const DEFAULT_CENTER: LatLng = { latitude: 35.6892, longitude: 51.389 };

const LEAFLET_HTML = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
<style>
html,body,#map{margin:0;padding:0;height:100%;width:100%;background:#111;}
.leaflet-container{background:#111;}
</style>
</head>
<body>
<div id="map"></div>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<script>
(function(){
  var map = L.map('map', { attributionControl: false, zoomControl: true });
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19 }).addTo(map);
  var marker = L.marker([35.6892, 51.389], { draggable: true }).addTo(map);
  map.setView([35.6892, 51.389], 15);
  function send(lat, lon){ try { window.parent.postMessage({ type: 'map-pick', lat: lat, lon: lon }, '*'); } catch(e){} }
  marker.on('dragend', function(e){ var p = e.target.getLatLng(); send(p.lat, p.lng); });
  map.on('click', function(e){ marker.setLatLng(e.latlng); send(e.latlng.lat, e.latlng.lng); });
  window.addEventListener('message', function(ev){
    var d = ev.data || {};
    if (d.type === 'set' && typeof d.lat === 'number' && typeof d.lon === 'number') {
      marker.setLatLng([d.lat, d.lon]);
      map.setView([d.lat, d.lon], map.getZoom() || 15);
    }
  });
  // announce ready
  try { window.parent.postMessage({ type: 'map-ready' }, '*'); } catch(e){}
})();
</script>
</body>
</html>`;

export function AddressMapPicker({ value, onChange, height = 220 }: AddressMapPickerProps) {
  const [point, setPoint] = useState<LatLng>(value ?? DEFAULT_CENTER);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const readyRef = useRef(false);

  useEffect(() => {
    if (value) setPoint(value);
  }, [value?.latitude, value?.longitude]);

  // Send position to iframe when it becomes ready or value changes externally
  useEffect(() => {
    const iframe = iframeRef.current;
    if (!iframe || !readyRef.current) return;
    try {
      iframe.contentWindow?.postMessage(
        { type: "set", lat: point.latitude, lon: point.longitude },
        "*",
      );
    } catch {}
  }, [point.latitude, point.longitude]);

  useEffect(() => {
    const handler = (ev: MessageEvent) => {
      const d = ev.data;
      if (!d || typeof d !== "object") return;
      if (d.type === "map-ready") {
        readyRef.current = true;
        const iframe = iframeRef.current;
        try {
          iframe?.contentWindow?.postMessage(
            { type: "set", lat: point.latitude, lon: point.longitude },
            "*",
          );
        } catch {}
        return;
      }
      if (d.type === "map-pick" && typeof d.lat === "number" && typeof d.lon === "number") {
        const coords = { latitude: d.lat, longitude: d.lon };
        setPoint(coords);
        onChange(coords);
      }
    };
    window.addEventListener("message", handler);
    return () => window.removeEventListener("message", handler);
  }, [onChange, point.latitude, point.longitude]);

  return (
    <View style={[styles.box, { height }]}>
      <iframe
        ref={iframeRef as any}
        width="100%"
        height={height}
        style={{ border: 0, borderRadius: radius.md, display: "block" }}
        loading="lazy"
        srcDoc={LEAFLET_HTML}
        title="map"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    borderRadius: radius.md,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.ink800,
    position: "relative",
  },
  overlay: {
    position: "absolute",
    left: 10,
    right: 10,
    bottom: 10,
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  hint: {
    flexShrink: 1,
    color: colors.text,
    fontSize: 10.5,
    fontWeight: "700",
    backgroundColor: "rgba(11,11,18,0.72)",
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: radius.sm,
    overflow: "hidden",
  },
  coords: {
    color: colors.brandLight,
    fontSize: 10.5,
    fontWeight: "700",
    backgroundColor: "rgba(11,11,18,0.72)",
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: radius.sm,
    overflow: "hidden",
  },
});