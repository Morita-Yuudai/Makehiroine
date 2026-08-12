"use client";

import { Suspense } from "react";
import { Canvas } from "@react-three/fiber";
import { Environment, OrbitControls } from "@react-three/drei";

export function SceneCanvas({
  children,
  cameraPosition = [0, 1.6, 4],
  allowOrbit = true
}: {
  children: React.ReactNode;
  cameraPosition?: [number, number, number];
  allowOrbit?: boolean;
}) {
  return (
    <Canvas shadows camera={{ position: cameraPosition, fov: 40 }}>
      <Suspense fallback={null}>
        <ambientLight intensity={0.55} />
        <directionalLight
          position={[4, 6, 3]}
          intensity={1.1}
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
        />
        <Environment preset="sunset" />
        {children}
        {allowOrbit && (
          <OrbitControls
            enablePan={false}
            minDistance={2}
            maxDistance={8}
            maxPolarAngle={Math.PI / 2.1}
            target={[0, 1.2, 0]}
          />
        )}
      </Suspense>
    </Canvas>
  );
}
