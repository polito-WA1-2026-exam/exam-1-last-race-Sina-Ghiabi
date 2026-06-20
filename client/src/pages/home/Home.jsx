import { useContext, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { UserContext } from '../../App.jsx'
import './Home.css'

function Home() {
  const { user } = useContext(UserContext)
  const navigate = useNavigate()
  const [showLoginMsg, setShowLoginMsg] = useState(false)

  function handleStart() {
    if (user) {
      navigate('/setup')
    } else {
      setShowLoginMsg(true)
    }
  }

  // ----- Render -----
  return (
    <div className="row justify-content-center">
      <div className="col-md-8">
        <h1 className="mb-3">Last Race</h1>
        <p className="lead mb-4">
          A single-player underground network racing game. Plan your route, beat the clock, and earn coins!
        </p>

        <h4>How to play</h4>
        <ol>
          <li><strong>Setup:</strong> Study the full underground network map — all lines, stations, and connections.</li>
          <li><strong>Planning (90 seconds):</strong> You are given a start and destination station. Build your route by selecting segments from the list. You cannot see the lines — only the station pairs. Submit before time runs out!</li>
          <li><strong>Execution:</strong> The app validates your route and plays it out step by step. Random events along the way will add or remove coins.</li>
          <li><strong>Result:</strong> Your final score is the coins you have left (minimum 0). Try to beat your best score!</li>
        </ol>

        <p className="mt-3 text-muted">You start each game with <strong>20 coins</strong>. An invalid or incomplete route means you lose all your coins.</p>

        <button className="btn btn-success btn-lg mt-3" onClick={handleStart}>Start</button>
        {showLoginMsg && (
          <p className="mt-3 text-danger">You need to login to play.</p>
        )}
      </div>
    </div>
  )
}

export default Home
