/**
 * RoomScene({ items, catalog, ghost, onPick, onHover, onPlace }) — 3D өрөө (Three.js, @react-three/fiber): шал, хойд ба зүүн 2 хана (аль талаас харсан ч 2 хана), изометр камер.
 * Хулгана/хуруугаар эргүүлж, ойртуулж харна (OrbitControls).
 * Хэмжээ 8×8 нүд (нэг нүд = 1 нэгж), хана 2 өндөр, шал 0.3 зузаан хавтан (дээд тал нь y = 0). Тавилга: items ([{ id, item, x, z, rotation, color }]) — нүд (x, z) нь хойд-зүүн булангаас, catalog-оос w × d (rotation 1, 3 үед солигдоно), Furniture.jsx.
 * Тавилга дээр дарвал onPick(id). Курсор шалан дээгүүр явахад onHover(x, z) — нүд. ghost ({ id?, item, x, z, rotation, color, ok }) — байрлуулж буй
 *   тавилга курсорыг дагана: доор нь цэнхэр (багтана) эсвэл улаан (багтахгүй); шалан дээр дарвал onPlace(x, z). ghost байхад OrbitControls zoom унтарна (дугуй эргүүлэхэд).
 * Чирж эргүүлэхэд дарсанд тооцохгүй. preserveDrawingBuffer — canvas-аас PNG татах боломжтой (Room альбом).
 * Өнгө нь 3D материал тул CSS токен биш, энд тогтмол.
 *
 * Хойд хананы голд вакум (PVC) цонх, зүүн хананы урд булангаас бага зэрэг дотогш хаалга.
 *
 * Wall({ hole, children, ...props }) - нүхтэй хана: нүхний эргэн тойронд 4 хэсэг, нүхэнд нь children (PvcWindow, Door).
 *   hole — { x0, x1, y0, y1 } ханын дагуух байрлал; props — group-ийн position, rotation. Ханын local +z нь өрөөний дотор тал
 * Swing({ hinge, angle, open, onToggle, children }) - нугас (hinge) дээрээ open үед angle радиан хүртэл зөөлөн эргэнэ; дарахад onToggle
 * PvcWindow({ hole }) - вакум цонх: цагаан хуванцар хүрээ, голдоо хуваагчгүй, 2 хаалт (бариултай) — аль нэг дээр нь дарахад хоёулаа зэрэг дотогшоо нээгдэнэ/хаагдана, тавцан
 * Door({ hole }) - хаалга: бараан модон хүрээ (2 хажуу, дээд), хаалга (2 товгор хавтан, алтан бариул) дотогшоо нээгдэнэ
 * Placed({ item, catalog, children, ...props }) - тавилгыг нүдэнд нь, эргэлттэй нь байрлуулна; children(w, d) — доор нь нэмэлт (тэмдэг)
 * Controls({ zoom }) - OrbitControls: дээрээс урд тал хүртэл (хэвтээ) эргэнэ, шалан доогуур орохгүй, хажуу тийш гүйлгэхгүй
 */

import { useEffect, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import Furniture from './Furniture'
import { SIZE, size } from './layout'

const HEIGHT = 2
const FLOOR_DEPTH = 0.3
const FLOOR = '#c9a77c'
const WALL = '#efe6d8'
const OK = '#4a90e2'
const BAD = '#e5484d'

const WALL_DEPTH = 0.1
const GLASS = '#a8d4f0'
const PVC = '#f8f8f5'
const HANDLE = '#d9d9d6'
const DOOR = '#8b5a3c'
const DOOR_INSET = '#74472d'
const DOOR_FRAME = '#5e3a24'
const KNOB = '#d4af37'

const WINDOW_HOLE = { x0: -1, x1: 1, y0: 0.7, y1: 1.6 }
const DOOR_HOLE = { x0: -3, x1: -1.8, y0: 0, y1: 1.7 }

function Wall({ hole, children, ...props }) {
  const L = SIZE / 2
  const pieces = [
    { x0: -L, x1: hole.x0, y0: 0, y1: HEIGHT },
    { x0: hole.x1, x1: L, y0: 0, y1: HEIGHT },
    { x0: hole.x0, x1: hole.x1, y0: 0, y1: hole.y0 },
    { x0: hole.x0, x1: hole.x1, y0: hole.y1, y1: HEIGHT },
  ].filter((p) => p.x1 > p.x0 && p.y1 > p.y0)

  return (
    <group {...props}>
      {pieces.map((p, i) => (
        <mesh key={i} position={[(p.x0 + p.x1) / 2, (p.y0 + p.y1) / 2, 0]}>
          <boxGeometry args={[p.x1 - p.x0, p.y1 - p.y0, WALL_DEPTH]} />
          <meshStandardMaterial color={WALL} />
        </mesh>
      ))}
      {children}
    </group>
  )
}

function Swing({ hinge, angle, open, onToggle, children }) {
  const ref = useRef(null)

  useFrame((_, dt) => {
    const g = ref.current
    g.rotation.y += ((open ? angle : 0) - g.rotation.y) * Math.min(1, dt * 8)
  })

  return (
    <group
      ref={ref}
      position={hinge}
      onClick={(e) => { e.stopPropagation(); onToggle() }}
      onPointerOver={() => { document.body.style.cursor = 'pointer' }}
      onPointerOut={() => { document.body.style.cursor = '' }}
    >
      {children}
    </group>
  )
}

function PvcWindow({ hole }) {
  const w = hole.x1 - hole.x0
  const h = hole.y1 - hole.y0
  const cx = (hole.x0 + hole.x1) / 2
  const cy = (hole.y0 + hole.y1) / 2
  const bar = 0.07
  const depth = WALL_DEPTH + 0.04
  const half = w / 2 - bar
  const [open, setOpen] = useState(false)
  const bars = [
    { position: [hole.x0 + bar / 2, cy, 0], args: [bar, h, depth] },
    { position: [hole.x1 - bar / 2, cy, 0], args: [bar, h, depth] },
    { position: [cx, hole.y0 + bar / 2, 0], args: [w, bar, depth] },
    { position: [cx, hole.y1 - bar / 2, 0], args: [w, bar, depth] },
  ]

  return (
    <>
      {bars.map((b, i) => (
        <mesh key={i} position={b.position}>
          <boxGeometry args={b.args} />
          <meshStandardMaterial color={PVC} roughness={0.4} />
        </mesh>
      ))}
      {[-1, 1].map((s) => (
        <Swing key={s} hinge={[s < 0 ? hole.x1 - bar : hole.x0 + bar, 0, 0.04]} angle={-s * 1.2} open={open} onToggle={() => setOpen((o) => !o)}>
          {[
            { position: [(s * half) / 2, hole.y0 + bar * 1.5, 0], args: [half, bar, 0.04] },
            { position: [(s * half) / 2, hole.y1 - bar * 1.5, 0], args: [half, bar, 0.04] },
            { position: [s * (half - bar / 2), cy, 0], args: [bar, h - bar * 2, 0.04] },
          ].map((b, i) => (
            <mesh key={i} position={b.position}>
              <boxGeometry args={b.args} />
              <meshStandardMaterial color={PVC} roughness={0.4} />
            </mesh>
          ))}
          <mesh position={[(s * half) / 2, cy, 0]}>
            <boxGeometry args={[half, h - bar * 2, 0.02]} />
            <meshStandardMaterial color={GLASS} transparent opacity={0.4} roughness={0.1} />
          </mesh>
          <mesh position={[s * (half - bar * 1.5), cy, 0.05]}>
            <boxGeometry args={[0.03, 0.16, 0.03]} />
            <meshStandardMaterial color={HANDLE} metalness={0.5} roughness={0.3} />
          </mesh>
        </Swing>
      ))}
      <mesh position={[cx, hole.y0 - 0.02, 0.12]}>
        <boxGeometry args={[w + 0.2, 0.04, 0.24]} />
        <meshStandardMaterial color={PVC} roughness={0.4} />
      </mesh>
    </>
  )
}

function Door({ hole }) {
  const w = hole.x1 - hole.x0
  const h = hole.y1 - hole.y0
  const cx = (hole.x0 + hole.x1) / 2
  const bar = 0.08
  const depth = WALL_DEPTH + 0.06
  const [open, setOpen] = useState(false)
  const frame = [
    { position: [hole.x0 - bar / 2, h / 2, 0], args: [bar, h + bar, depth] },
    { position: [hole.x1 + bar / 2, h / 2, 0], args: [bar, h + bar, depth] },
    { position: [cx, hole.y1 + bar / 2, 0], args: [w + bar * 2, bar, depth] },
  ]

  return (
    <>
      {frame.map((b, i) => (
        <mesh key={i} position={b.position}>
          <boxGeometry args={b.args} />
          <meshStandardMaterial color={DOOR_FRAME} />
        </mesh>
      ))}
      <Swing hinge={[hole.x0, 0, 0]} angle={-1.4} open={open} onToggle={() => setOpen((o) => !o)}>
        <mesh position={[w / 2, h / 2, 0]}>
          <boxGeometry args={[w, h, 0.05]} />
          <meshStandardMaterial color={DOOR} />
        </mesh>
        {[0.72, 0.3].map((y) => (
          <mesh key={y} position={[w / 2, h * y, 0.035]}>
            <boxGeometry args={[w * 0.65, h * 0.32, 0.02]} />
            <meshStandardMaterial color={DOOR_INSET} />
          </mesh>
        ))}
        <mesh position={[w - 0.15, 0.85, 0.07]}>
          <sphereGeometry args={[0.05, 16, 16]} />
          <meshStandardMaterial color={KNOB} metalness={0.8} roughness={0.3} />
        </mesh>
      </Swing>
    </>
  )
}

function Controls({ zoom }) {
  const { camera, gl } = useThree()
  const ref = useRef(null)

  useEffect(() => {
    const controls = new OrbitControls(camera, gl.domElement)
    controls.target.set(0, 0.5, 0)
    controls.enablePan = false
    controls.minZoom = 30
    controls.maxZoom = 120
    controls.maxPolarAngle = Math.PI / 2
    controls.update()
    ref.current = controls
    return () => controls.dispose()
  }, [camera, gl])

  useEffect(() => {
    if (ref.current) ref.current.enableZoom = zoom
  }, [zoom])

  return null
}

function Placed({ item, catalog, children, ...props }) {
  const { w, d } = size(catalog.find((c) => c.key === item.item), item.rotation)
  return (
    <group position={[-SIZE / 2 + item.x + w / 2, 0, -SIZE / 2 + item.z + d / 2]} {...props}>
      {children?.(w, d)}
      <group rotation-y={(-item.rotation * Math.PI) / 2}>
        <Furniture item={item.item} color={item.color} />
      </group>
    </group>
  )
}

export default function RoomScene({ items = [], catalog = [], ghost, onPick, onHover, onPlace }) {
  const cell = (e) => [Math.floor(e.point.x + SIZE / 2), Math.floor(e.point.z + SIZE / 2)]

  return (
    <Canvas orthographic camera={{ position: [10, 10, 10], zoom: 45 }} gl={{ preserveDrawingBuffer: true }}>
      <Controls zoom={!ghost} />
      <ambientLight intensity={1.6} />
      <directionalLight position={[6, 10, 4]} intensity={1.8} />

      <mesh
        position-y={-FLOOR_DEPTH / 2}
        onPointerMove={(e) => onHover?.(...cell(e))}
        onClick={(e) => {
          if (e.delta > 5 || !ghost) return
          e.stopPropagation()
          onPlace?.(...cell(e))
        }}
      >
        <boxGeometry args={[SIZE, FLOOR_DEPTH, SIZE]} />
        <meshStandardMaterial color={FLOOR} />
      </mesh>

      <Wall position-z={-SIZE / 2} hole={WINDOW_HOLE}>
        <PvcWindow hole={WINDOW_HOLE} />
      </Wall>

      {items.filter((it) => it.id !== ghost?.id).map((it) => (
        <Placed
          key={it.id}
          item={it}
          catalog={catalog}
          onClick={(e) => {
            if (e.delta > 5 || ghost) return
            e.stopPropagation()
            onPick?.(it.id)
          }}
        />
      ))}

      {ghost && ghost.x !== undefined && (
        <Placed item={ghost} catalog={catalog}>
          {(w, d) => (
            <mesh rotation-x={-Math.PI / 2} position-y={0.01}>
              <planeGeometry args={[w, d]} />
              <meshBasicMaterial color={ghost.ok ? OK : BAD} transparent opacity={0.5} />
            </mesh>
          )}
        </Placed>
      )}

      <Wall position-x={-SIZE / 2} rotation-y={Math.PI / 2} hole={DOOR_HOLE}>
        <Door hole={DOOR_HOLE} />
      </Wall>
    </Canvas>
  )
}
