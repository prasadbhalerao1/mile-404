import { useProgress } from '@react-three/drei'
import { Suspense, lazy, useCallback, useMemo, useState } from 'react'
import { DriveInput } from '../world/input.ts'
import type { Stop } from '../world/town.ts'
import './stage.css'

// Three.js and the town load only when the visitor gets a 3D-capable device.
const WorldCanvas = lazy(() => import('../world/WorldCanvas.tsx'))

function canRender3D(): boolean {
  try {
    const canvas = document.createElement('canvas')
    return Boolean(canvas.getContext('webgl2'))
  } catch {
    return false
  }
}

function Loading() {
  const { progress, active } = useProgress()
  if (!active && progress === 100) return null
  return (
    <div className="stage-loading" role="status">
      <p className="stage-loading__title">Approaching Exit 404</p>
      <p className="stage-loading__meter">{Math.round(progress)}%</p>
    </div>
  )
}

interface LostStageProps {
  readonly roadName: string
}

export function LostStage({ roadName }: LostStageProps) {
  const input = useMemo(() => new DriveInput(), [])
  const [stop, setStop] = useState<Stop | null>(null)
  const [wraps, setWraps] = useState(0)
  const supported = useMemo(() => canRender3D(), [])
  const onStop = useCallback((next: Stop | null) => setStop(next), [])
  const onWrap = useCallback((count: number) => setWraps(count), [])

  if (!supported) {
    return <p className="stage-fallback">Your browser can't draw Hollow Mile in 3D, but the road home above still works.</p>
  }

  return (
    <section className="stage" aria-label="Hollow Mile, a town you can drive around">
      <Suspense fallback={<Loading />}>
        <WorldCanvas roadName={roadName} input={input} onStop={onStop} onWrap={onWrap} />
        <Loading />
      </Suspense>
      <div className="stage-hud" aria-live="polite">
        {stop ? (
          <p className="stage-hud__prompt">
            {stop.label} <span>· Enter to go inside</span>
          </p>
        ) : (
          <p className="stage-hud__hint">Drive with the arrow keys or W A S D</p>
        )}
        {wraps > 0 && <p className="stage-hud__wrap">The road brought you back. ({wraps})</p>}
      </div>
    </section>
  )
}
