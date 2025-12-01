// apps/web/components/medical/MedicalScene3D.tsx
"use client";

import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { Suspense } from "react";

// 🔧 Tell TS about r3f JSX tags so it stops complaining
declare global {
  namespace JSX {
    interface IntrinsicElements {
      ambientLight: any;
      directionalLight: any;
      mesh: any;
      sphereGeometry: any;
      meshStandardMaterial: any;
      planeGeometry: any;
    }
  }
}

function OrganPlaceholder() {
  return (
    <>
      {/* Light */}
      <ambientLight intensity={0.3} />
      <directionalLight position={[3, 5, 2]} intensity={1.2} />

      {/* "Organ" placeholder – sphere with a slight pulsation/rotation */}
      <mesh rotation={[0.4, 0.6, 0]}>
        <sphereGeometry args={[1, 32, 32]} />
        <meshStandardMaterial metalness={0.3} roughness={0.2} />
      </mesh>

      {/* A simple floor plane */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.2, 0]}>
        <planeGeometry args={[6, 6]} />
        <meshStandardMaterial />
      </mesh>
    </>
  );
}

export default function MedicalScene3D() {
  return (
    <Canvas camera={{ position: [0, 1.5, 4], fov: 50 }}>
      <Suspense fallback={null}>
        <OrganPlaceholder />
        <OrbitControls enablePan enableZoom enableRotate />
      </Suspense>
    </Canvas>
  );
}
