/**
 * FurniturePreview({ item, w, d, color }) — дэлгүүрийн картад нэг тавилгын хөдөлгөөнгүй 3D зураг.
 * frameloop="demand" — нэг л удаа зурна, CPU/GPU ачаалахгүй. Том тавилга (w × d) жижгэрч багтана.
 */

import { Canvas } from '@react-three/fiber'
import Furniture from './Furniture'

export default function FurniturePreview({ item, w = 1, d = 1, color }) {
  return (
    <Canvas
      frameloop="demand"
      orthographic
      camera={{ position: [4, 3.5, 4], zoom: 70 / Math.max(w, d, 1.5) }}
      onCreated={({ camera }) => camera.lookAt(0, 0.5, 0)}
    >
      <ambientLight intensity={1.6} />
      <directionalLight position={[4, 8, 3]} intensity={1.8} />
      <Furniture item={item} color={color} />
    </Canvas>
  )
}
