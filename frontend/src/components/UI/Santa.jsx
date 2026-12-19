import santa from '../../assets/santa.svg'
import { isNewYear } from '../../utils/season'
import './Santa.css'

export default function Santa() {
  if (!isNewYear()) return null
  return (
    <div className="santa" aria-hidden="true">
      <img src={santa} alt="" />
    </div>
  )
}
