import React, { useEffect, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import MapView, { Marker } from "react-native-maps";

import { Text } from "./Typography";
import { colors, radius } from "../theme";
import type { LatLng } from "./AddressMapPicker.types";

export type { LatLng };

interface AddressMapPickerProps {
  value: LatLng | null;
  onChange: (coords: LatLng) => void;
  height?: number;
}

// Tehran, used until the user picks a point or the address is found.
const DEFAULT_CENTER: LatLng = { latitude: 35.6892, longitude: 51.389 };
const PICKED_DELTA = 0.008;

export function AddressMapPicker({
  value,
  onChange,
  height = 220,
}: AddressMapPickerProps) {
  const mapRef = useRef<MapView | null>(null);
  const [point, setPoint] = useState<LatLng>(value ?? DEFAULT_CENTER);

  useEffect(() => {
    if (!value) return;
    setPoint(value);
    mapRef.current?.animateToRegion(
      {
        latitude: value.latitude,
        longitude: value.longitude,
        latitudeDelta: PICKED_DELTA,
        longitudeDelta: PICKED_DELTA,
      },
      350,
    );
  }, [value?.latitude, value?.longitude]);

  const pick = (coords: LatLng) => {
    setPoint(coords);
    onChange(coords);
  };

  return (
    <View style={[styles.box, { height }]}>
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        initialRegion={{
          latitude: point.latitude,
          longitude: point.longitude,
          latitudeDelta: 0.02,
          longitudeDelta: 0.02,
        }}
        onPress={(event: any) => pick(event.nativeEvent.coordinate)}
      >
        <Marker
          coordinate={point}
          draggable
          onDragEnd={(event: any) => pick(event.nativeEvent.coordinate)}
        />
      </MapView>

      <View style={styles.overlay} pointerEvents="none">
        <Text style={styles.hint}>نشانگر را روی محل دقیق آدرس بکشید</Text>
        <Text style={styles.coords}>
          {point.latitude.toFixed(5)}, {point.longitude.toFixed(5)}
        </Text>
      </View>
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