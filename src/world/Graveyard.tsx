import { useMemo } from 'react'
import { Sign } from './Town.tsx'
import { CAMERA_OFFSET } from './camera.ts'
import { FORBIDDEN } from './town.ts'

/** Signs are posted facing the camera, which looks in from the south-east and never turns. */
const TO_CAMERA = Math.atan2(CAMERA_OFFSET.x, CAMERA_OFFSET.z)

// Where missing pages end up: the roads nobody will ever drive again.
const DEAD_ROADS = [
  'WP-ADMIN ROAD', 'OLD BLOG LANE', '.ENV DRIVE', 'INDEX.PHP ROAD', 'CART · CHECKOUT AVENUE', 'MY CAT ROAD',
  'PORTFOLIO 2019 ROAD', 'ABOUT-US LANE', 'LOGIN DRIVE', 'PROMO SUMMER-SALE ROAD', 'TERMS OLD LANE',
  'CAREERS INTERN DRIVE', 'FAVICON.ICO ROAD', 'BLOG HELLO-WORLD LANE', 'API V1 ROAD', 'DOWNLOAD SETUP.EXE ROAD',
  'GALLERY 2014 LANE', 'CONTACT FORM DRIVE', 'NEWSLETTER ROAD', 'SITEMAP OLD LANE', 'BETA ROAD', 'TEST TEST LANE',
  'RSVP WEDDING ROAD', 'FORUM THREAD 404 LANE',
] as const

function seeded(seed: number): () => number {
  let state = seed
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296
    return state / 4294967296
  }
}

const DEAD_STYLE = { background: '#2c3a33', ink: '#c9c2ad', font: '"Overpass Variable", sans-serif', border: '#8f8a78' }
const YOURS_STYLE = { background: '#2f5d4a', ink: '#f6ead0', font: '"Overpass Variable", sans-serif', border: '#f6ead0' }

/** The forbidden lot: rows of road signs planted like headstones, and the visitor's road at the front. */
export function Graveyard({ roadName }: { roadName: string }) {
  const graves = useMemo(() => {
    const random = seeded(1961)
    return DEAD_ROADS.map((name, index) => {
      const row = Math.floor(index / 6)
      const col = index % 6
      return {
        name,
        x: FORBIDDEN.x - 15 + col * 6 + (random() - 0.5) * 1.6,
        z: FORBIDDEN.z + 4 + row * 5.5 + (random() - 0.5) * 1.2,
        lean: (random() - 0.5) * 0.25,
        turn: TO_CAMERA + (random() - 0.5) * 0.4,
      }
    })
  }, [])

  return (
    <group>
      {graves.map((grave) => (
        <group key={grave.name} position={[grave.x, 0, grave.z]} rotation={[grave.lean, grave.turn, grave.lean * 0.5]}>
          <mesh position={[0, 1.2, -0.1]} castShadow>
            <boxGeometry args={[0.12, 2.4, 0.12]} />
            <meshStandardMaterial color="#5c5348" roughness={0.9} metalness={0.3} />
          </mesh>
          <Sign lines={[grave.name, 'CLOSED']} style={DEAD_STYLE} position={[0, 2.5, 0]} size={[3.6, 1.1]} />
        </group>
      ))}

      {/* The newest grave: the road this visitor came in on, freshly planted and lit. */}
      <group position={[FORBIDDEN.x, 0, FORBIDDEN.z - 4]} rotation-y={TO_CAMERA}>
        <mesh position={[0, 1.6, -0.12]} castShadow>
          <boxGeometry args={[0.16, 3.2, 0.16]} />
          <meshStandardMaterial color="#8a8a86" metalness={0.7} roughness={0.35} />
        </mesh>
        <Sign lines={[roadName, 'DOES NOT EXIST']} style={YOURS_STYLE} position={[0, 3.3, 0]} size={[5.2, 1.6]} glow={0.35} />
        <pointLight position={[0, 5.5, -2]} color="#ff4a32" intensity={60} distance={14} />
      </group>
    </group>
  )
}
