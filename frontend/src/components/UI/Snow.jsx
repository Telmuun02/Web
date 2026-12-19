import { isNewYear } from '../../utils/season'
import './Snow.css'

const flakes = Array.from({ length: 30 }, (_, i) => ({
  left: `${(i * 37) % 100}%`,
  fontSize: 10 + (i * 7) % 14,
  animationDuration: `${9 + (i * 5) % 8}s`,
  animationDelay: `${-((i * 3) % 17)}s`,
}))

export default function Snow() {
  if (!isNewYear()) return null

  return (
    <div className="snow" aria-hidden="true">
      {flakes.map((style, i) => <span key={i} style={style}>{'❄\uFE0E'}</span>)}
    </div>
  )
}
