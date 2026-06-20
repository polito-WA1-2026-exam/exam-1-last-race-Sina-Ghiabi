// Setup.jsx
import { useNavigate } from 'react-router-dom'
import './Setup.css'

function Setup() {
  const navigate = useNavigate()

  return (
    <div>
      <h2 className="mb-2">Network Map</h2>
      <p className="text-muted mb-3">Study the network carefully before starting. Once you start, you will not see the lines — only the station pairs.</p>

      <img src="/network-map.png" alt="Network Map" className="network-map-img" />

      <button className="btn btn-success btn-lg" onClick={() => navigate('/play')}>
        Start Game
      </button>
    </div>
  )
}

export default Setup
