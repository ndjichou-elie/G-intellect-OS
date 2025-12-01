// apps/web/global.d.ts
import { ThreeElements } from "@react-three/fiber";

declare global {
  namespace JSX {
    // This lets TS understand <mesh>, <ambientLight>, <sphereGeometry>, etc.
    interface IntrinsicElements extends ThreeElements {}
  }
}

export {};
