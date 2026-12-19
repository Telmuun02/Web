import { View } from 'react-native'
import { Canvas } from '@react-three/fiber/native'
import Furniture from './Furniture'

export default function FurniturePreview({ item, w = 1, d = 1, color, style }) {
  return (
    <View style={style} pointerEvents="none">
      <Canvas
        frameloop="demand"
        orthographic
        camera={{ position: [4, 3.5, 4], zoom: 50 / Math.max(w, d, 1.5) }}
        onCreated={({ camera }) => camera.lookAt(0, 0.5, 0)}
      >
        <ambientLight intensity={1.6} />
        <directionalLight position={[4, 8, 3]} intensity={1.8} />
        <Furniture item={item} color={color} />
      </Canvas>
    </View>
  )
}
