import { createRoot } from 'react-dom/client'
import Simulator from './Simulator'
import CameraSim from './CameraSim'
import PollSim from './PollSim'
import './Simulator.css'

const pages = { '/camera-sim': CameraSim, '/poll-sim': PollSim }
const Page = pages[window.location.pathname] || Simulator

createRoot(document.getElementById('root')).render(<Page />)
