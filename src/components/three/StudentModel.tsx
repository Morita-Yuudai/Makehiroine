"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { Group } from "three";

export type StudentModelProps = {
  gender: "MALE" | "FEMALE";
  hairColorHex: string;
  accentColorHex: string;
  /** Slowly idle-rotate the model (used for the creation-screen preview). */
  spin?: boolean;
};

/**
 * Original, low-poly proc-gen student figure built entirely from primitives.
 * Not a likeness of any existing character - gender/hair/accent are the only
 * customization inputs, matching the character-generation form.
 */
export function StudentModel({ gender, hairColorHex, accentColorHex, spin = false }: StudentModelProps) {
  const group = useRef<Group>(null);
  const isFemale = gender === "FEMALE";

  useFrame((_state, delta) => {
    if (spin && group.current) {
      group.current.rotation.y += delta * 0.6;
    }
  });

  const skin = "#f2c9a4";
  const blazer = isFemale ? "#2b3568" : "#1c2340";
  const shirt = "#f7f4ec";

  return (
    <group ref={group} position={[0, -1, 0]}>
      {/* head */}
      <mesh position={[0, 2.55, 0]} castShadow>
        <sphereGeometry args={[0.32, 24, 24]} />
        <meshStandardMaterial color={skin} />
      </mesh>

      {/* hair */}
      <mesh position={[0, 2.68, -0.02]} castShadow>
        <sphereGeometry args={[0.35, 20, 20, 0, Math.PI * 2, 0, Math.PI * 0.62]} />
        <meshStandardMaterial color={hairColorHex} />
      </mesh>
      {isFemale && (
        <mesh position={[0, 2.15, -0.18]} castShadow>
          <cylinderGeometry args={[0.16, 0.05, 0.9, 12]} />
          <meshStandardMaterial color={hairColorHex} />
        </mesh>
      )}

      {/* torso: shirt + blazer */}
      <mesh position={[0, 1.85, 0]} castShadow>
        <boxGeometry args={[isFemale ? 0.62 : 0.7, 0.85, 0.38]} />
        <meshStandardMaterial color={shirt} />
      </mesh>
      {/* blazer lapels (two thin boxes) */}
      <mesh position={[-0.16, 1.85, 0.2]} castShadow>
        <boxGeometry args={[0.16, 0.85, 0.05]} />
        <meshStandardMaterial color={blazer} />
      </mesh>
      <mesh position={[0.16, 1.85, 0.2]} castShadow>
        <boxGeometry args={[0.16, 0.85, 0.05]} />
        <meshStandardMaterial color={blazer} />
      </mesh>

      {/* accent ribbon / tie */}
      <mesh position={[0, 1.95, 0.22]} castShadow>
        <boxGeometry args={[0.12, 0.28, 0.03]} />
        <meshStandardMaterial color={accentColorHex} />
      </mesh>

      {/* arms */}
      <mesh position={[-0.44, 1.85, 0]} castShadow>
        <cylinderGeometry args={[0.09, 0.09, 0.8, 12]} />
        <meshStandardMaterial color={blazer} />
      </mesh>
      <mesh position={[0.44, 1.85, 0]} castShadow>
        <cylinderGeometry args={[0.09, 0.09, 0.8, 12]} />
        <meshStandardMaterial color={blazer} />
      </mesh>

      {/* lower body: skirt (female) or trousers (male) */}
      {isFemale ? (
        <mesh position={[0, 1.15, 0]} castShadow>
          <coneGeometry args={[0.42, 0.55, 16]} />
          <meshStandardMaterial color={accentColorHex === blazer ? blazer : "#20264a"} />
        </mesh>
      ) : (
        <>
          <mesh position={[-0.16, 1.0, 0]} castShadow>
            <cylinderGeometry args={[0.12, 0.11, 0.9, 12]} />
            <meshStandardMaterial color="#151a30" />
          </mesh>
          <mesh position={[0.16, 1.0, 0]} castShadow>
            <cylinderGeometry args={[0.12, 0.11, 0.9, 12]} />
            <meshStandardMaterial color="#151a30" />
          </mesh>
        </>
      )}

      {/* legs below skirt (female) */}
      {isFemale && (
        <>
          <mesh position={[-0.13, 0.55, 0]} castShadow>
            <cylinderGeometry args={[0.075, 0.07, 0.7, 12]} />
            <meshStandardMaterial color={skin} />
          </mesh>
          <mesh position={[0.13, 0.55, 0]} castShadow>
            <cylinderGeometry args={[0.075, 0.07, 0.7, 12]} />
            <meshStandardMaterial color={skin} />
          </mesh>
        </>
      )}

      {/* shoes */}
      <mesh position={[-0.16, 0.06, 0.05]} castShadow>
        <boxGeometry args={[0.16, 0.12, 0.26]} />
        <meshStandardMaterial color="#0f1220" />
      </mesh>
      <mesh position={[0.16, 0.06, 0.05]} castShadow>
        <boxGeometry args={[0.16, 0.12, 0.26]} />
        <meshStandardMaterial color="#0f1220" />
      </mesh>
    </group>
  );
}
