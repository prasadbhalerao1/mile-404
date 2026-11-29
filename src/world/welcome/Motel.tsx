import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { CanvasTexture, MeshBasicMaterial, SRGBColorSpace, type Group, type Mesh } from 'three'
import { show, within } from '../../story/front/show.ts'
import { carTelemetry } from '../telemetry.ts'
import { FRONTAGE, MOTEL_ROOMS, MOTEL_SIGN, roomDoorZ } from '../town.ts'
import { townMaterials } from '../townMaterials.ts'
import { seatedTexture, silhouetteMaterial, standingTexture } from './silhouettes.ts'

// Mission 3's motel: the big rear sign spelling out its welcome, every room lit with someone
// behind the curtain, doors and curtains that open as the car passes, and, after the sign dies,
// one window where someone sits exactly as the visitor sits at the wheel.

const FRONT = FRONTAGE + 7.5
const WORDS = ['VACANCY', 'ROOM AVAILABLE', 'WELCOME'] as const
/** Seconds each word stays lit. */
const WORD_SECONDS = 1.5
/** How close the car must come for a room to wake. */
const WAKE = 8

function neonWord(word: string): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 256
  const g = canvas.getContext('2d')!
  g.fillStyle = '#120d0c'
  g.fillRect(0, 0, 1024, 256)
  g.font = `${word.length > 8 ? 120 : 160}px "Alfa Slab One", serif`
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.shadowColor = '#ff3a48'
  g.shadowBlur = 30
  g.fillStyle = '#ff6a72'
  g.fillText(word, 512, 136)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return texture
}

interface Room {
  awake: boolean
  glow: MeshBasicMaterial
}

export function Motel() {
  const words = useMemo(() => WORDS.map((w) => new MeshBasicMaterial({ map: neonWord(w), toneMapped: false })), [])
  const standing = useMemo(() => silhouetteMaterial(standingTexture()), [])
  const seated = useMemo(() => silhouetteMaterial(seatedTexture()), [])
  const rooms = useMemo<Room[]>(() => MOTEL_ROOMS.map(() => ({ awake: false, glow: new MeshBasicMaterial({ color: '#ffc27a', toneMapped: false }) })), [])
  const panel = useRef<Mesh>(null)
  const group = useRef<Group>(null)

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime
    const state = show.motel
    // The sign: one word at a time while it cycles; VACANCY, steady, before; nothing after.
    if (panel.current) {
      const word = state === 'cycling' ? Math.floor(t / WORD_SECONDS) % WORDS.length : 0
      panel.current.material = words[word]!
      const level = state === 'dark' ? 0.04 : 1.6 + Math.sin(t * 60) * 0.08
      for (const m of words) m.color.setScalar(level)
    }
    // The roadside VACANCY follows the big sign: it dies with it.
    const roadside = townMaterials.current?.neonAlways as MeshBasicMaterial | undefined
    roadside?.color.setScalar(state === 'dark' ? 0.05 : 2.6)

    const node = group.current
    if (!node) return
    const now = performance.now()
    rooms.forEach((room, i) => {
      const z = roomDoorZ(i)
      const near = Math.hypot(carTelemetry.x - (FRONT - 4), carTelemetry.z - z) < WAKE
      if (state === 'cycling' && near) room.awake = true
      if (state !== 'cycling') room.awake = false
      const lit = state === 'cycling' || (state === 'dark' && i === 3 && within(show.windowFigure, now))
      room.glow.color.set('#ffc27a').multiplyScalar(lit ? 1.4 + (room.awake ? 0.6 : 0) : 0.02)
      const parts = node.children[i]
      if (!parts) return
      // [glow, figure, curtain left, curtain right, doorway, door]
      const [, figure, curtainL, curtainR, doorway, door] = parts.children
      if (figure) {
        figure.visible = lit
        ;(figure as Mesh).material = state === 'dark' ? seated : standing
      }
      const open = room.awake ? 1 : 0
      for (const [curtain, side] of [[curtainL, -1], [curtainR, 1]] as const) {
        if (!curtain) continue
        curtain.visible = lit && state === 'cycling'
        // Curtains part together, the moment the room wakes.
        curtain.scale.x += ((open ? 0.12 : 1) - curtain.scale.x) * Math.min(1, delta * 6)
        curtain.position.z = 1.7 + side * (0.8 - curtain.scale.x * 0.4)
      }
      if (doorway) doorway.visible = door ? door.rotation.y < -0.2 : false
      if (door) door.rotation.y += ((open ? -1.25 : 0) - door.rotation.y) * Math.min(1, delta * 2.5)
    })
  })

  return (
    <group>
      {/* The big rear sign, facing town from the top of its pylon. */}
      <mesh ref={panel} position={[MOTEL_SIGN.x, 11.2, MOTEL_SIGN.z]} rotation-y={-Math.PI / 2} material={words[0]}>
        <planeGeometry args={[4.4, 1.1]} />
      </mesh>
      <group ref={group}>
        {MOTEL_ROOMS.map((n, i) => (
          <group key={n} position={[FRONT, 0, roomDoorZ(i)]}>
            {/* The window's glow, just proud of the wall. */}
            <mesh position={[-0.06, 1.55, 1.7]} rotation-y={-Math.PI / 2} material={rooms[i]!.glow}>
              <planeGeometry args={[1.6, 1.05]} />
            </mesh>
            <mesh position={[-0.08, 1.42, 1.7]} rotation-y={-Math.PI / 2} material={standing} visible={false}>
              <planeGeometry args={[0.55, 1.1]} />
            </mesh>
            {[-1, 1].map((side) => (
              <mesh key={side} position={[-0.1, 1.55, 1.7 + side * 0.4]} rotation-y={-Math.PI / 2} visible={false}>
                <planeGeometry args={[0.82, 1.05]} />
                <meshBasicMaterial color="#c9a36a" transparent opacity={0.62} toneMapped={false} />
              </mesh>
            ))}
            {/* Behind the door when it swings open: nothing but black. */}
            <mesh position={[-0.05, 1.1, 0]} rotation-y={-Math.PI / 2} visible={false}>
              <planeGeometry args={[1.05, 2.2]} />
              <meshBasicMaterial color="#000000" />
            </mesh>
            <group position={[-0.1, 0, -0.53]}>
              <mesh position={[0, 1.1, 0.53]} castShadow>
                <boxGeometry args={[0.06, 2.2, 1.05]} />
                <meshStandardMaterial color="#2f5d4a" roughness={0.7} />
              </mesh>
            </group>
          </group>
        ))}
      </group>
    </group>
  )
}
