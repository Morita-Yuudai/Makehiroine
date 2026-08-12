"use client";

/**
 * Data-driven stage rendering: each known `stageKey` maps to a small
 * procedural environment built from primitives. Unknown keys (e.g. a stage
 * "generated" via the API/seed before a bespoke renderer ships for it) fall
 * back to a generic schoolyard so the game never breaks on new data.
 */
export type StageEnvironmentProps = {
  stageKey: string;
};

function AfterSchoolBuilding() {
  return (
    <group>
      {/* floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[14, 14]} />
        <meshStandardMaterial color="#caa46a" />
      </mesh>
      {/* corridor back wall */}
      <mesh position={[0, 2, -4]} receiveShadow>
        <boxGeometry args={[14, 4, 0.3]} />
        <meshStandardMaterial color="#e8d9b8" />
      </mesh>
      {/* windows (sunset glow) */}
      {[-4, -1.3, 1.3, 4].map((x) => (
        <mesh key={x} position={[x, 2.1, -3.83]}>
          <boxGeometry args={[1.4, 1.6, 0.05]} />
          <meshStandardMaterial color="#ff9d5c" emissive="#ff7a3d" emissiveIntensity={0.6} />
        </mesh>
      ))}
      {/* lockers along side wall */}
      <mesh position={[-6.5, 1, -1]} receiveShadow>
        <boxGeometry args={[0.3, 2, 6]} />
        <meshStandardMaterial color="#8f9bb3" />
      </mesh>
    </group>
  );
}

function BehindGym() {
  return (
    <group>
      {/* ground */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[14, 14]} />
        <meshStandardMaterial color="#5c6b4f" />
      </mesh>
      {/* gym wall */}
      <mesh position={[0, 2.5, -4]} receiveShadow>
        <boxGeometry args={[14, 5, 0.4]} />
        <meshStandardMaterial color="#b9c0c9" />
      </mesh>
      {/* gym wall stripe */}
      <mesh position={[0, 1.1, -3.78]}>
        <boxGeometry args={[14, 0.5, 0.05]} />
        <meshStandardMaterial color="#3f5db0" />
      </mesh>
      {/* chain-link fence posts */}
      {[-6, -2, 2, 6].map((x) => (
        <mesh key={x} position={[x, 1, 3]}>
          <cylinderGeometry args={[0.06, 0.06, 2, 8]} />
          <meshStandardMaterial color="#6b6f76" />
        </mesh>
      ))}
    </group>
  );
}

function GenericSchoolyard() {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[14, 14]} />
        <meshStandardMaterial color="#8d9a7b" />
      </mesh>
      <mesh position={[0, 2, -4]} receiveShadow>
        <boxGeometry args={[14, 4, 0.3]} />
        <meshStandardMaterial color="#d8d2c4" />
      </mesh>
    </group>
  );
}

const RENDERERS: Record<string, () => JSX.Element> = {
  after_school_building: AfterSchoolBuilding,
  behind_gym: BehindGym
};

export function StageEnvironment({ stageKey }: StageEnvironmentProps) {
  const Renderer = RENDERERS[stageKey] ?? GenericSchoolyard;
  return <Renderer />;
}
