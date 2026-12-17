import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls, Edges } from '@react-three/drei'
import { useRef } from 'react'
function Block({ p, size, color = '#334850', children }) {
  return (
    <group position={p}>
      <mesh>
        <boxGeometry args={size} />
        <meshStandardMaterial color={color} metalness={0.44} roughness={0.46} />
        <Edges color="#172729" />
      </mesh>
      {children}
    </group>
  )
}
function Fan({ position, r = 0.46, on }) {
  const ref = useRef()
  useFrame((_, dt) => {
    if (on) ref.current.rotation.z -= dt * 5
  })
  return (
    <group position={position}>
      <mesh>
        <torusGeometry args={[r, 0.045, 8, 40]} />
        <meshStandardMaterial color={on ? '#93fe48' : '#819797'} />
      </mesh>
      <group ref={ref}>
        {Array.from({ length: 8 }, (_, i) => (
          <group key={i} rotation={[0, 0, (i * Math.PI) / 4]}>
            <mesh position={[r * 0.47, 0, 0]} rotation={[0.35, 0, 0.3]}>
              <boxGeometry args={[r * 0.72, r * 0.26, 0.05]} />
              <meshStandardMaterial color="#172531" />
            </mesh>
          </group>
        ))}
      </group>
      <mesh>
        <sphereGeometry args={[r * 0.22, 12, 8]} />
        <meshStandardMaterial color="#9badbd" />
      </mesh>
    </group>
  )
}
function Fit({ position, children }) {
  const ref = useRef()
  useFrame((_, dt) => {
    const obj = ref.current
    obj.position.z = Math.max(0, obj.position.z - dt * 3)
  })
  return (
    <group position={position}>
      <group ref={ref} position={[0, 0, 0.85]}>
        {children}
      </group>
    </group>
  )
}
function Loom({ points, color }) {
  return points.slice(1).map(([x, y, z], i) => {
    const [a, b, c] = points[i]
    return (
      <Block
        key={i}
        p={[(x + a) / 2, (y + b) / 2, (z + c) / 2]}
        size={[Math.abs(x - a) + 0.05, Math.abs(y - b) + 0.05, Math.abs(z - c) + 0.05]}
        color={color}
      />
    )
  })
}
function Tower({ s, angle }) {
  const on = s.boot && s.post
  return (
    <group rotation={[0, angle, 0]}>
      <Block p={[0, 0, -0.78]} size={[4, 4.9, 0.12]} color="#526570" />
      {[-1, 1].map((i) => (
        <group key={i}>
          <Block p={[0, i * 2.44, 0]} size={[4, 0.12, 1.65]} color="#d6e0e1" />
          <Block p={[i * 1.96, 0, 0]} size={[0.12, 4.88, 1.62]} color="#cad5dd" />
        </group>
      ))}
      {s[0] && (
        <Fit>
          <Block p={[-0.39, 0.49, -0.62]} size={[2.78, 3.45, 0.12]} color="#114934" />
          {Array.from({ length: 10 }, (_, i) => (
            <Block key={i} p={[-1.41 + i * 0.21, 1.93, -0.48]} size={[0.13, 0.21, 0.13]} />
          ))}
          {[0, 1, 2].map((i) => (
            <Block
              key={i}
              p={[-0.65, -0.38 - i * 0.3, -0.5]}
              size={[1.85, 0.11, 0.16]}
              color="#aaaeb3"
            />
          ))}
          <Block p={[-0.72, 1, -0.49]} size={[1.05, 1.05, 0.1]} color="#242526" />
        </Fit>
      )}
      {s[1] && (
        <Fit>
          <Block p={[-0.72, 1, -0.33]} size={[0.89, 0.89, 0.2]} color="#b9c6cf" />
        </Fit>
      )}
      {s[2] && (
        <Fit>
          <Block p={[-0.72, 1, -0.21]} size={[0.45, 0.45, 0.04]} color="#dedede" />
        </Fit>
      )}
      {s[3] && (
        <Fit>
          <Block p={[-0.72, 1, 0]} size={[1.13, 1.13, 0.45]} color="#67737a" />
          <Fan position={[-0.72, 1, 0.27]} on={on} />
        </Fit>
      )}
      {s[4] && (
        <Fit>
          {[0.23, 0.53].map((x) => (
            <Block key={x} p={[x, 1, -0.18]} size={[0.16, 1.72, 0.62]} color="#8bbd42" />
          ))}
        </Fit>
      )}
      {s[5] && (
        <Fit>
          <Block p={[-0.6, 0.09, -0.39]} size={[1.27, 0.23, 0.11]} color="#112223" />
        </Fit>
      )}
      {s[6] && (
        <Fit>
          <Block p={[1.43, -1.51, 0]} size={[0.78, 1.36, 1.12]} color="#b9c5cc" />
        </Fit>
      )}
      {s[7] && (
        <Fit>
          <Block p={[-0.81, -1.82, 0]} size={[1.92, 0.96, 1.32]} />
          <Fan position={[-0.8, -1.82, 0.7]} r={0.39} on={on} />
        </Fit>
      )}
      {s[8] && (
        <Fit>
          <Block p={[-0.34, -0.7, 0.14]} size={[2.58, 0.94, 1.12]} color="#0d1b29" />
          {[-0.9, 0.2].map((x) => (
            <Fan key={x} position={[x, -0.7, 0.74]} r={0.39} on={on} />
          ))}
        </Fit>
      )}
      {s[9] && (
        <Fit>
          <Loom
            color="#ffb229"
            points={[
              [0, -1.7, 0.6],
              [0.83, -1.7, 0.6],
              [0.83, 1, 0.6],
              [0.83, 1, -0.5],
            ]}
          />
        </Fit>
      )}
      {s[10] && (
        <Fit>
          <Loom
            color="#e1504a"
            points={[
              [1.43, -1.34, 0.58],
              [1.1, -1.34, 0.58],
              [1.1, -0.3, 0.58],
              [1.1, -0.3, -0.44],
              [0.85, -0.3, -0.44],
            ]}
          />
        </Fit>
      )}
      {s[11] && (
        <Fit>
          {[0.23, 1.42].map((y) => (
            <Fan key={y} position={[1.43, y, 0.3]} r={0.41} on={on} />
          ))}
        </Fit>
      )}
    </group>
  )
}
export default function Case3D({ s, angle }) {
  return (
    <Canvas
      camera={{ position: [3.2, 1.2, 8], fov: 42 }}
      frameloop="always"
      dpr={[1, 1.4]}
      gl={{ antialias: true, powerPreference: 'low-power' }}
    >
      <hemisphereLight intensity={2.35} />
      <directionalLight position={[4, 5, 7]} intensity={3.4} />
      <ambientLight intensity={0.55} />
      <Tower s={s} angle={angle} />
      <OrbitControls enablePan={false} minDistance={4} maxDistance={13} />
    </Canvas>
  )
}
