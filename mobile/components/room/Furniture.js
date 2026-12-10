/**
 * Furniture({ item, color }) — (вэбийн components/Room/Furniture.jsx-ийн хуулбар — хоёуланг нь хамт засна) 3D өрөөний тавилга, энгийн хэлбэрүүдээс (хайрцаг, цилиндр, бөмбөг). Түлхүүр нь backend lib/furniture.js-тэй ижил.
 * Тавилга бүр өөрийн w × d нүдний голд (0, 0, 0) зурагдана, нуруу нь -z тийш; байрлал, эргэлтийг RoomScene өгнө.
 * color — үндсэн хэсгийн өнгө (даавуу, модон тавцан, сав ...); хоосон бол анхны өнгө. Бусад өнгө тогтмол (3D материал тул CSS токен биш).
 *
 * Box({ p, s, c }) - p байрлал, s хэмжээ, c өнгөтэй хайрцаг
 * Cyl({ p, r, h, c, top }) - цилиндр (top — дээд радиус, анхдагч r)
 * Legs({ w, d, h, c }) - w × d тэгш өнцөгтийн 4 буланд h өндөр хөл
 */

const WOOD = '#9a6b45'
const DARK_WOOD = '#6b4630'
const FABRIC = '#5a7fa8'
const WHITE = '#f4f1ea'
const GREEN = '#4f9a5a'
const POT = '#c2693f'
const METAL = '#55575c'
const RUG = '#c0504d'
const BLACK = '#1f2024'
const SCREEN = '#2b4a7a'
const LIGHT = '#ffd88a'
const BOOKS = ['#c0504d', '#5a7fa8', '#e0b04b', '#4f9a5a']

function Box({ p, s, c }) {
  return (
    <mesh position={p}>
      <boxGeometry args={s} />
      <meshStandardMaterial color={c} />
    </mesh>
  )
}

function Cyl({ p, r, h, c, top = r }) {
  return (
    <mesh position={p}>
      <cylinderGeometry args={[top, r, h, 16]} />
      <meshStandardMaterial color={c} />
    </mesh>
  )
}

function Legs({ w, d, h, c }) {
  return [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz]) => (
    <Box key={`${sx}${sz}`} p={[(sx * w) / 2, h / 2, (sz * d) / 2]} s={[0.06, h, 0.06]} c={c} />
  ))
}

const MODELS = {
  stool: (c = WOOD) => (
    <>
      <Cyl p={[0, 0.45, 0]} r={0.22} h={0.06} c={c} />
      <Legs w={0.26} d={0.26} h={0.42} c={DARK_WOOD} />
    </>
  ),
  chair: (c = WOOD) => (
    <>
      <Box p={[0, 0.45, 0]} s={[0.5, 0.08, 0.5]} c={c} />
      <Box p={[0, 0.75, -0.22]} s={[0.5, 0.55, 0.06]} c={c} />
      <Legs w={0.42} d={0.42} h={0.42} c={DARK_WOOD} />
    </>
  ),
  armchair: (c = FABRIC) => (
    <>
      <Box p={[0, 0.25, 0.05]} s={[0.8, 0.4, 0.75]} c={c} />
      <Box p={[0, 0.65, -0.3]} s={[0.8, 0.5, 0.18]} c={c} />
      <Box p={[-0.36, 0.52, 0.05]} s={[0.12, 0.25, 0.75]} c={c} />
      <Box p={[0.36, 0.52, 0.05]} s={[0.12, 0.25, 0.75]} c={c} />
    </>
  ),
  sofa: (c = FABRIC) => (
    <>
      <Box p={[0, 0.25, 0.05]} s={[2.8, 0.4, 0.8]} c={c} />
      <Box p={[0, 0.6, -0.33]} s={[2.8, 0.5, 0.2]} c={c} />
      <Box p={[-1.33, 0.5, 0.05]} s={[0.15, 0.3, 0.8]} c={c} />
      <Box p={[1.33, 0.5, 0.05]} s={[0.15, 0.3, 0.8]} c={c} />
    </>
  ),
  coffee_table: (c = WOOD) => (
    <>
      <Box p={[0, 0.4, 0]} s={[1.4, 0.06, 0.7]} c={c} />
      <Box p={[0, 0.15, 0]} s={[1.3, 0.04, 0.6]} c={DARK_WOOD} />
      <Legs w={1.3} d={0.6} h={0.38} c={DARK_WOOD} />
    </>
  ),
  desk: (c = WOOD) => (
    <>
      <Box p={[0, 0.75, 0]} s={[1.7, 0.06, 0.75]} c={c} />
      <Box p={[0.6, 0.38, 0]} s={[0.45, 0.72, 0.7]} c={c} />
      <Box p={[0.6, 0.55, 0.36]} s={[0.35, 0.02, 0.02]} c={METAL} />
      <Box p={[-0.82, 0.37, 0]} s={[0.05, 0.72, 0.7]} c={c} />
    </>
  ),
  table: (c = WOOD) => (
    <>
      <Box p={[0, 0.75, 0]} s={[1.6, 0.08, 1.6]} c={c} />
      <Legs w={1.45} d={1.45} h={0.72} c={DARK_WOOD} />
    </>
  ),
  single_bed: (c = FABRIC) => (
    <>
      <Box p={[0, 0.2, 0]} s={[0.9, 0.3, 1.9]} c={WOOD} />
      <Box p={[0, 0.42, 0.05]} s={[0.85, 0.15, 1.75]} c={WHITE} />
      <Box p={[0, 0.5, -0.92]} s={[0.9, 0.7, 0.08]} c={DARK_WOOD} />
      <Box p={[0, 0.55, -0.65]} s={[0.6, 0.1, 0.3]} c={WHITE} />
      <Box p={[0, 0.52, 0.3]} s={[0.87, 0.05, 1.1]} c={c} />
    </>
  ),
  bed: (c = FABRIC) => (
    <>
      <Box p={[0, 0.2, 0]} s={[1.8, 0.3, 2.8]} c={WOOD} />
      <Box p={[0, 0.45, 0.05]} s={[1.7, 0.2, 2.6]} c={WHITE} />
      <Box p={[0, 0.55, -1.35]} s={[1.8, 0.8, 0.1]} c={DARK_WOOD} />
      <Box p={[0, 0.6, -1.05]} s={[1.2, 0.12, 0.35]} c={WHITE} />
      <Box p={[0, 0.57, 0.45]} s={[1.72, 0.06, 1.6]} c={c} />
    </>
  ),
  bookshelf: (c = WOOD) => (
    <>
      <Box p={[0, 0.9, -0.3]} s={[1.6, 1.8, 0.04]} c={c} />
      <Box p={[-0.78, 0.9, -0.1]} s={[0.04, 1.8, 0.4]} c={c} />
      <Box p={[0.78, 0.9, -0.1]} s={[0.04, 1.8, 0.4]} c={c} />
      {[0.02, 0.6, 1.2, 1.78].map((y) => <Box key={y} p={[0, y, -0.1]} s={[1.56, 0.04, 0.4]} c={c} />)}
      {[0.04, 0.62, 1.22].flatMap((y, row) => BOOKS.map((b, i) => (
        <Box key={`${y}${i}`} p={[-0.55 + i * 0.3 + row * 0.08, y + 0.2, -0.12]} s={[0.12, 0.36, 0.28]} c={b} />
      )))}
    </>
  ),
  wardrobe: (c = WOOD) => (
    <>
      <Box p={[0, 1, -0.1]} s={[1.6, 2, 0.6]} c={c} />
      <Box p={[0, 1, 0.21]} s={[0.02, 1.9, 0.02]} c={DARK_WOOD} />
      <Box p={[-0.08, 1, 0.22]} s={[0.03, 0.2, 0.03]} c={METAL} />
      <Box p={[0.08, 1, 0.22]} s={[0.03, 0.2, 0.03]} c={METAL} />
    </>
  ),
  tv: (c = WOOD) => (
    <>
      <Box p={[0, 0.22, 0]} s={[1.7, 0.44, 0.5]} c={c} />
      <Box p={[0, 0.5, -0.1]} s={[0.3, 0.12, 0.2]} c={BLACK} />
      <Box p={[0, 1.02, -0.12]} s={[1.5, 0.86, 0.06]} c={BLACK} />
      <mesh position={[0, 1.02, -0.085]}>
        <boxGeometry args={[1.42, 0.78, 0.01]} />
        <meshStandardMaterial color={SCREEN} emissive={SCREEN} emissiveIntensity={0.6} />
      </mesh>
    </>
  ),
  computer: (c = WOOD) => (
    <>
      <Box p={[0, 0.75, 0]} s={[1.7, 0.06, 0.75]} c={c} />
      <Legs w={1.6} d={0.65} h={0.72} c={DARK_WOOD} />
      <Box p={[0, 0.84, -0.2]} s={[0.2, 0.12, 0.15]} c={BLACK} />
      <Box p={[0, 1.1, -0.22]} s={[0.75, 0.45, 0.04]} c={BLACK} />
      <mesh position={[0, 1.1, -0.195]}>
        <boxGeometry args={[0.69, 0.39, 0.01]} />
        <meshStandardMaterial color={SCREEN} emissive={SCREEN} emissiveIntensity={0.7} />
      </mesh>
      <Box p={[0, 0.79, 0.12]} s={[0.55, 0.02, 0.16]} c={BLACK} />
      <Box p={[0.4, 0.79, 0.12]} s={[0.07, 0.02, 0.1]} c={BLACK} />
      <Box p={[0.62, 0.25, -0.05]} s={[0.2, 0.48, 0.45]} c={BLACK} />
    </>
  ),
  console: (c = WOOD) => (
    <>
      <Box p={[0, 0.2, 0]} s={[0.8, 0.4, 0.5]} c={c} />
      <Box p={[0, 0.46, -0.05]} s={[0.5, 0.1, 0.32]} c={WHITE} />
      <Box p={[0, 0.46, -0.05]} s={[0.04, 0.11, 0.33]} c={BLACK} />
      <mesh position={[0.18, 0.52, -0.05]}>
        <boxGeometry args={[0.06, 0.005, 0.02]} />
        <meshStandardMaterial color={SCREEN} emissive={SCREEN} emissiveIntensity={1} />
      </mesh>
      <Box p={[-0.05, 0.43, 0.18]} s={[0.16, 0.04, 0.09]} c={BLACK} />
      <Box p={[-0.13, 0.43, 0.2]} s={[0.05, 0.04, 0.08]} c={BLACK} />
      <Box p={[0.03, 0.43, 0.2]} s={[0.05, 0.04, 0.08]} c={BLACK} />
    </>
  ),
  fridge: (c = WHITE) => (
    <>
      <Box p={[0, 0.9, 0]} s={[0.75, 1.8, 0.7]} c={c} />
      <Box p={[0, 1.22, 0.352]} s={[0.73, 0.01, 0.01]} c={METAL} />
      <Box p={[0.3, 1.45, 0.37]} s={[0.03, 0.3, 0.03]} c={METAL} />
      <Box p={[0.3, 0.75, 0.37]} s={[0.03, 0.4, 0.03]} c={METAL} />
    </>
  ),
  washer: (c = WHITE) => (
    <>
      <Box p={[0, 0.42, 0]} s={[0.7, 0.84, 0.65]} c={c} />
      <Box p={[0, 0.76, 0.33]} s={[0.66, 0.1, 0.01]} c={METAL} />
      <mesh position={[0.22, 0.76, 0.34]} rotation-x={Math.PI / 2}>
        <cylinderGeometry args={[0.035, 0.035, 0.02, 16]} />
        <meshStandardMaterial color={BLACK} />
      </mesh>
      <mesh position={[0, 0.38, 0.33]} rotation-x={Math.PI / 2}>
        <cylinderGeometry args={[0.24, 0.24, 0.03, 24]} />
        <meshStandardMaterial color={METAL} />
      </mesh>
      <mesh position={[0, 0.38, 0.345]} rotation-x={Math.PI / 2}>
        <cylinderGeometry args={[0.19, 0.19, 0.01, 24]} />
        <meshStandardMaterial color={SCREEN} transparent opacity={0.6} />
      </mesh>
    </>
  ),
  desk_lamp: (c = WOOD) => (
    <>
      <Box p={[0, 0.27, 0]} s={[0.55, 0.54, 0.45]} c={c} />
      <Box p={[0, 0.35, 0.23]} s={[0.15, 0.03, 0.02]} c={METAL} />
      <Cyl p={[0, 0.56, 0]} r={0.09} h={0.04} c={METAL} />
      <Cyl p={[0, 0.72, 0]} r={0.015} h={0.3} c={METAL} />
      <mesh position={[0, 0.9, 0]}>
        <cylinderGeometry args={[0.08, 0.15, 0.16, 16]} />
        <meshStandardMaterial color={WHITE} emissive={LIGHT} emissiveIntensity={0.5} />
      </mesh>
    </>
  ),
  plant: (c = POT) => (
    <>
      <Cyl p={[0, 0.18, 0]} r={0.15} top={0.2} h={0.36} c={c} />
      <mesh position={[0, 0.62, 0]}>
        <sphereGeometry args={[0.32, 16, 16]} />
        <meshStandardMaterial color={GREEN} />
      </mesh>
    </>
  ),
  lamp: (c = WHITE) => (
    <>
      <Cyl p={[0, 0.03, 0]} r={0.2} h={0.06} c={METAL} />
      <Cyl p={[0, 0.75, 0]} r={0.025} h={1.4} c={METAL} />
      <mesh position={[0, 1.5, 0]}>
        <cylinderGeometry args={[0.15, 0.25, 0.3, 16]} />
        <meshStandardMaterial color={c} emissive="#ffd88a" emissiveIntensity={0.4} />
      </mesh>
    </>
  ),
  rug: (c = RUG) => (
    <>
      <Box p={[0, 0.01, 0]} s={[1.8, 0.02, 1.8]} c={c} />
      <Box p={[0, 0.015, 0]} s={[1.3, 0.02, 1.3]} c={WHITE} />
      <Box p={[0, 0.02, 0]} s={[1.1, 0.02, 1.1]} c={c} />
    </>
  ),
}

export default function Furniture({ item, color }) {
  const model = MODELS[item]
  return model ? model(color ?? undefined) : null
}
