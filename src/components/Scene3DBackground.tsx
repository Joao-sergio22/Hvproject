"use client";

import dynamic from "next/dynamic";

// Dynamically import heavy Three.js WebGL canvas (bundle-dynamic-imports)
const Scene3DCanvas = dynamic(() => import("./Scene3DCanvas"), {
  ssr: false,
  loading: () => null,
});

export function Scene3DBackground({
  intensity = "normal",
}: {
  intensity?: "normal" | "celebration";
}) {
  return <Scene3DCanvas intensity={intensity} />;
}
