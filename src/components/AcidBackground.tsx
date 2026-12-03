import { LinearGradient } from "expo-linear-gradient";
import React from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Defs, RadialGradient, Rect, Stop } from "react-native-svg";

import { acid, colors } from "../theme";

// Soft colored glows, mirroring the site's ambient orbs.
const ORBS = [
  { color: acid.magenta, left: "-24%", top: "-14%", size: 470, opacity: 0.5 },
  { color: acid.cyan, left: "56%", top: "10%", size: 410, opacity: 0.44 },
  { color: acid.violet, left: "-18%", top: "46%", size: 490, opacity: 0.5 },
  { color: acid.lime, left: "60%", top: "74%", size: 390, opacity: 0.42 },
  { color: acid.yellow, left: "32%", top: "-10%", size: 330, opacity: 0.24 },
  { color: acid.red, left: "-6%", top: "24%", size: 350, opacity: 0.4 },
  { color: acid.orange, left: "46%", top: "56%", size: 310, opacity: 0.42 },
] as const;

export function AcidBackground() {
  return (
    <View pointerEvents="none" style={styles.container}>
      {ORBS.map((orb, index) => (
        <View
          key={`orb-${index}`}
          style={[
            styles.orb,
            {
              left: orb.left,
              top: orb.top,
              width: orb.size,
              height: orb.size,
              opacity: orb.opacity,
            },
          ]}
        >
          <Svg width={orb.size} height={orb.size}>
            <Defs>
              <RadialGradient id={`orb-${index}`} cx="50%" cy="50%" r="50%">
                <Stop offset="0" stopColor={orb.color} stopOpacity={0.9} />
                <Stop offset="1" stopColor={orb.color} stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Rect
              x="0"
              y="0"
              width={orb.size}
              height={orb.size}
              fill={`url(#orb-${index})`}
            />
          </Svg>
        </View>
      ))}

      <LinearGradient
        colors={["rgba(11,11,18,0.04)", "rgba(11,11,18,0.36)"]}
        style={StyleSheet.absoluteFill}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: colors.ink950,
    overflow: "hidden",
    zIndex: 0,
  },
  orb: {
    position: "absolute",
  },
});
