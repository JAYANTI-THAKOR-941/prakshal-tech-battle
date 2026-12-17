import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls, Float, RoundedBox } from '@react-three/drei'
import { CatmullRomCurve3, Vector2, Vector3, DoubleSide, Shape } from 'three'
import { useMemo, useRef } from 'react'
const dark = '#233038',
  lime = '#96f327',
  gold = '#ffa914',
  white = '#efefec'
function Box({ p, d, c = dark }) {
  return (
    <RoundedBox position={p} args={d} radius={Math.min(...d) * 0.12} smoothness={2}>
      <meshStandardMaterial color={c} metalness={0.32} roughness={0.35} />
    </RoundedBox>
  )
}
function Cable({ points, color }) {
  const path = useMemo(() => new CatmullRomCurve3(points.map((p) => new Vector3(...p))), [points])
  return (
    <mesh>
      <tubeGeometry args={[path, 48, 0.055, 8, false]} />
      <meshStandardMaterial color={color} metalness={0.4} />
    </mesh>
  )
}
function Cup() {
  const curve = useMemo(
    () =>
      [
        [0.53, 0],
        [0.54, 0.11],
        [0.26, 0.19],
        [0.14, 0.36],
        [0.14, 0.57],
        [0.28, 0.72],
        [0.52, 0.87],
        [0.74, 1.09],
        [0.86, 1.45],
        [0.88, 1.9],
        [0.91, 1.97],
        [0.91, 2.03],
        [0.84, 2.03],
        [0.77, 1.38],
        [0.58, 1.1],
        [0.32, 0.92],
        [0.01, 0.8],
      ].map((p) => new Vector2(...p)),
    [],
  )
  const star = useMemo(() => {
    const shape = new Shape()
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 0.15 : 0.33,
        a = (i * Math.PI) / 5
      shape[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r)
    }
    return shape
  }, [])
  return (
    <group position={[0, -0.52, 0.45]}>
      <Box p={[0, -0.17, 0]} d={[1.48, 0.34, 1.45]} />
      <Box p={[0, -0.17, 0.735]} d={[0.9, 0.22, 0.03]} c={gold} />
      <mesh>
        <latheGeometry args={[curve, 64]} />
        <meshStandardMaterial color={gold} metalness={0.6} roughness={0.19} side={DoubleSide} />
      </mesh>
      <mesh position={[0, 1.47, 0.86]}>
        <extrudeGeometry args={[star, { depth: 0.03, bevelThickness: 0.025, bevelSize: 0.022 }]} />
        <meshStandardMaterial color="#ffe589" />
      </mesh>
      {[-1, 1].map((i) => (
        <Cable
          key={i}
          color={gold}
          points={[
            [i * 0.81, 1.67, 0],
            [i * 1.17, 1.84, 0],
            [i * 1.32, 1.47, 0],
            [i * 0.62, 0.82, 0],
          ]}
        />
      ))}
    </group>
  )
}
function Fan({ p, r = 0.37, animate }) {
  const rotor = useRef()
  useFrame((_, dt) => {
    if (animate) rotor.current.rotation.z += 2 * dt
  })
  return (
    <group position={p} scale={r}>
      <mesh>
        <torusGeometry args={[1, 0.096, 12, 32]} />
        <meshBasicMaterial color={lime} />
      </mesh>
      <group ref={rotor}>
        {Array.from({ length: 7 }, (_, i) => (
          <group key={i} rotation={[0, 0, (i * 2 * Math.PI) / 7]}>
            <mesh position={[0.49, 0, 0]} rotation={[0.3, 0, 0.36]}>
              <boxGeometry args={[0.77, 0.34, 0.07]} />
              <meshStandardMaterial color="#50616d" />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  )
}
function LabScene({ motion }) {
  return (
    <group rotation={[0, -0.18, 0]}>
      <Box p={[0, -1.07, 0]} d={[6.6, 0.46, 3.8]} />
      <Box c={lime} p={[0, -1.08, 0]} d={[6.64, 0.088, 3.84]} />
      <Box c="#15402e" p={[0, -0.81, 0]} d={[6.42, 0.07, 3.6]} />
      <Cup />
      <group position={[2.16, 0.53, -0.39]} rotation={[0, -0.39, 0]}>
        <Box d={[1.39, 2.66, 1.72]} c={white} />
        <Box p={[0, 0, 0.86]} d={[1.2, 2.54, 0.09]} />
        {[-0.81, 0, 0.81].map((y) => (
          <Fan key={y} p={[0, y, 0.94]} animate={motion} />
        ))}
        <Box p={[-0.7, 0, 0]} d={[0.03, 2.32, 1.42]} />
      </group>
      <group position={[-2.07, -0.56, 0]} rotation={[0, 0.35, 0]}>
        <Box d={[2, 0.35, 1.28]} />
        <Box c={white} p={[0, 0.36, 0]} d={[1.84, 0.34, 1.1]} />
        {[-0.8, -0.28, 0.28, 0.8].map((x) => (
          <Box key={x} p={[x, 0.94, -0.43]} d={[0.074, 1.36, 0.074]} />
        ))}
        {Array.from({ length: 8 }, (_, i) => (
          <Box key={i} c={lime} p={[-0.83 + i * 0.23, 0, 0.65]} d={[0.15, 0.09, 0.05]} />
        ))}
      </group>
      <Cable
        color="#68c113"
        points={[
          [-2, -0.62, 0.65],
          [-2.55, -0.52, 1.7],
          [-2.15, -0.61, 2.4],
          [-1, -0.64, 2.23],
        ]}
      />
      <Box p={[-0.95, -0.64, 2.23]} d={[0.4, 0.2, 0.19]} c={white} />
      <Float speed={motion ? 1.6 : 0} floatIntensity={0.75}>
        <group position={[-2.14, 1.54, 0.24]} rotation={[0.5, 0.2, 0.32]}>
          <Box d={[0.78, 0.78, 0.12]} c="#007857" />
          <Box p={[0, 0, 0.085]} d={[0.65, 0.65, 0.12]} c="#c0c5ca" />
        </group>
      </Float>
      <group position={[1.78, -0.32, 1.3]}>
        <Box d={[1.78, 0.75, 0.24]} />
        {[-0.4, 0.4].map((x) => (
          <Fan key={x} p={[x, 0, 0.16]} r={0.27} animate={motion} />
        ))}
      </group>
      {[-1, 1].map((i) => (
        <group key={i} position={[0, -0.62, -1.4 + i * 0.16]}>
          <Box d={[2.24, 0.42, 0.12]} />
          <Box p={[0, 0.2, 0]} d={[2.2, 0.065, 0.13]} c={lime} />
        </group>
      ))}
    </group>
  )
}
export default function Showcase() {
  const motion = localStorage.motion !== 'off' && !matchMedia('(prefers-reduced-motion: reduce)').matches
  return (
    <Canvas dpr={[1, 1.5]} camera={{ position: [3.7, 3.3, 9.4], fov: 32 }}>
      <hemisphereLight intensity={2.2} />
      <directionalLight position={[-3, 5, 6]} intensity={4} />
      <directionalLight position={[4, 2, -3]} intensity={3} />
      <LabScene motion={motion} />
      <OrbitControls
        autoRotate={motion}
        autoRotateSpeed={0.85}
        enablePan={false}
        enableZoom={false}
        minPolarAngle={0.52}
        maxPolarAngle={1.55}
      />
    </Canvas>
  )
}
