import { useState, useEffect, useRef } from 'react'
import './Play.css'

// Color map for event effects — defined once outside component to avoid recreation on every render
const COLOR_MAP = {
  4: '#0d4f2a', 3: '#1a7a3c', 2: '#5cb85c', 1: '#a8d5a2',
  0: '#6c757d',
  '-1': '#f4a0a0', '-2': '#e05555', '-3': '#b30000', '-4': '#6b0000'
}

// Pure helper — defined outside component so it is never recreated on render
function evColor(ev) { return ev ? (COLOR_MAP[ev.effect] || '#6c757d') : '#6c757d' }

function Play() {
  const [phase, setPhase] = useState('planning')

  // ----- Planning state -----
  const [startId, setStartId] = useState(null)
  const [destId, setDestId] = useState(null)
  const [segments, setSegments] = useState([])
  const [stations, setStations] = useState([])
  const [stationEvents, setStationEvents] = useState({})
  const [allEvents, setAllEvents] = useState([])
  const [route, setRoute] = useState([])
  const [timeLeft, setTimeLeft] = useState(90)
  const [error, setError] = useState('')

  // ----- Execution state -----
  const [steps, setSteps] = useState([])
  const [stepIndex, setStepIndex] = useState(0)
  const [finalScore, setFinalScore] = useState(0)
  const [valid, setValid] = useState(true)

  // Captures route/startId/destId at the moment the player submits — prevents
  // the execution useEffect from re-firing if state changes while executing
  const submitPayloadRef = useRef(null)

  // Load game data when planning phase starts — single Promise.all to avoid duplicate fetches
  useEffect(function() {
    if (phase !== 'planning') return

    setRoute([])
    setTimeLeft(90)
    setError('')

    Promise.all([
      fetch('http://localhost:3001/api/game/start', { credentials: 'include' }).then(r => r.json()),
      fetch('http://localhost:3001/api/network/segments', { credentials: 'include' }).then(r => r.json()),
      fetch('http://localhost:3001/api/network', { credentials: 'include' }).then(r => r.json()),
      fetch('http://localhost:3001/api/network/events', { credentials: 'include' }).then(r => r.json()),
    ]).then(function([startData, segsData, networkData, eventsData]) {
      setStartId(startData.startStationId)
      setDestId(startData.destStationId)
      setSegments(segsData)
      setStations(networkData.stations)
      setAllEvents(eventsData)
      // Randomly assign events to stations as visual hints during planning
      const shuffledStations = [...networkData.stations].sort(() => Math.random() - 0.5).slice(0, eventsData.length)
      const shuffledEvents = [...eventsData].sort(() => Math.random() - 0.5)
      const map = {}
      shuffledStations.forEach(function(s, i) { map[s.id] = shuffledEvents[i] })
      setStationEvents(map)
    }).catch(function() {
      setError('Failed to load game data. Please refresh and try again.')
    })

  }, [phase])

  // 90-second countdown — one tick per render
  useEffect(function() {
    if (phase !== 'planning') return

    if (timeLeft === 0) {
      submitPayloadRef.current = { route, startId, destId }
      setPhase('execution')
      return
    }

    const timer = setTimeout(function() {
      setTimeLeft(timeLeft - 1)
    }, 1000)

    return function() { clearTimeout(timer) }
  }, [phase, timeLeft])

  // Send route to server when execution phase starts
  useEffect(function() {
    if (phase !== 'execution') return

    const payload = submitPayloadRef.current || {}
    fetch('http://localhost:3001/api/game/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ route: payload.route, startStationId: payload.startId, destStationId: payload.destId })
    })
      .then(function(r) { return r.json() })
      .then(function(data) {
        setValid(data.valid)
        setSteps(data.steps)
        setFinalScore(data.finalScore)
        setStepIndex(0)
        if (!data.valid) setPhase('result')
      })
      .catch(function() {
        setError('Server error. Please try again.')
        setPhase('planning')
      })

  }, [phase])

  // Helpers
  function getStationName(id) {
    const s = stations.find(function(s) { return s.id === id })
    return s ? s.name : '?'
  }

  function isSegmentInRoute(segA, segB) {
    for (let i = 0; i < route.length - 1; i++) {
      if ((route[i] === segA && route[i+1] === segB) || (route[i] === segB && route[i+1] === segA)) {
        return true
      }
    }
    return false
  }

  function isLastSegment(segA, segB) {
    const len = route.length
    if (len < 2) return false
    const last = route[len - 1]
    const secondLast = route[len - 2]
    return (last === segA && secondLast === segB) || (last === segB && secondLast === segA)
  }

  function handleSegmentClick(segA, segB) {
    setError('')

    // Click on last segment - undo it
    if (isLastSegment(segA, segB)) {
      setRoute(route.slice(0, -1))
      return
    }

    // Already used - block
    if (isSegmentInRoute(segA, segB)) {
      setError('This segment is already used in your route.')
      return
    }

    // Empty route - must start from startId
    if (route.length === 0) {
      if (segA !== startId && segB !== startId) {
        setError(`Your route must start from ${getStationName(startId)}.`)
        return
      }
      // Put startId first
      if (segA === startId) {
        setRoute([segA, segB])
      } else {
        setRoute([segB, segA])
      }
      return
    }

    // Extend from current end
    const last = route[route.length - 1]
    if (last === segA) {
      setRoute([...route, segB])
    } else if (last === segB) {
      setRoute([...route, segA])
    } else {
      setError('This segment does not connect to the end of your current route.')
    }
  }

  function handleNextStep() {
    if (stepIndex < steps.length - 1) {
      setStepIndex(stepIndex + 1)
    } else {
      setPhase('result')
    }
  }

  // Render — Planning
  if (phase === 'planning') {
    return (
      <div>
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h2>Planning Phase</h2>
          <span className="badge fs-5 bg-secondary">
            {timeLeft}s
          </span>
        </div>

        {error && <div className="alert alert-warning">{error}</div>}

        {startId && (
          <div className="alert alert-info">
            <strong>From:</strong> {getStationName(startId)} &nbsp;→&nbsp;
            <strong>To:</strong> {getStationName(destId)}
          </div>
        )}

        {/* Station map — stations only, no line connections (spec item a) */}
        <div className="mb-3 text-center">
          <img src="/network-without-lines.png" alt="Station map" className="img-fluid" style={{ maxHeight: '600px', width: '100%', objectFit: 'contain' }} />
        </div>

        {/* Event legend */}
        {allEvents.length > 0 && (
          <div className="mb-3 p-2 border rounded bg-light">
            <strong>Event Colors:</strong>
            <div className="d-flex flex-wrap gap-2 mt-1">
              {[...allEvents].sort((a, b) => b.effect - a.effect).map(function(ev) {
                const color = COLOR_MAP[ev.effect] || '#6c757d'
                const label = ev.effect > 0 ? `+${ev.effect}` : `${ev.effect}`
                return (
                  <span key={ev.id} className="badge event-legend-badge" style={{ backgroundColor: color }}>
                    {ev.description} ({label})
                  </span>
                )
              })}
            </div>
          </div>
        )}

        <div className="mb-3">
          <strong>Your route: </strong>
          {route.length === 0
            ? <span className="text-muted">Select a segment below to start</span>
            : route.map(function(id, i) {
                return (
                  <span key={i}>
                    {i > 0 && <span className="text-muted mx-1">→</span>}
                    <span className="badge" style={{ backgroundColor: i === 0 || i === route.length - 1 ? '#e9a800' : '#6c757d', color: '#fff' }}>{getStationName(id)}</span>
                  </span>
                )
              })
          }
        </div>

        <h5>All Segments</h5>
        <div className="d-flex flex-wrap gap-2 mb-4">
          {segments.map(function(seg, i) {
            const inRoute = isSegmentInRoute(seg.stationA, seg.stationB)
            const isLast = isLastSegment(seg.stationA, seg.stationB)
            const evA = stationEvents[seg.stationA]
            const evB = stationEvents[seg.stationB]
            const total = evA && evB ? evA.effect + evB.effect : null
            const totalColor = total !== null ? (COLOR_MAP[total] || (total > 0 ? '#1a7a3c' : '#b30000')) : '#6c757d'
            const totalLabel = total !== null ? (total > 0 ? `+${total}` : `${total}`) : ''
            return (
              <div key={i} className="text-center">
                <button
                  className={`btn btn-sm ${isLast ? 'btn-warning' : inRoute ? 'btn-primary' : 'btn-outline-secondary'}`}
                  onClick={function() { handleSegmentClick(seg.stationA, seg.stationB) }}
                >
                  <span className="segment-station-name" style={{ color: evColor(evA) }}>{getStationName(seg.stationA)}</span>
                  <span className="mx-1">—</span>
                  <span className="segment-station-name" style={{ color: evColor(evB) }}>{getStationName(seg.stationB)}</span>
                </button>
                {total !== null && (
                  <div className="segment-total" style={{ color: totalColor }}>Total: {totalLabel}</div>
                )}
              </div>
            )
          })}
        </div>

        <button
          className="btn btn-primary btn-lg"
          onClick={function() { submitPayloadRef.current = { route, startId, destId }; setPhase('execution') }}
          disabled={route.length < 2}
        >
          Submit Route
        </button>
      </div>
    )
  }

  // Render — Execution
  if (phase === 'execution') {
    if (steps.length === 0) return <p className="text-center mt-5">Processing...</p>

    const step = steps[stepIndex]

    return (
      <div>
        <h2 className="mb-3">Execution Phase</h2>
        <p><strong>Step {stepIndex + 1} of {steps.length}</strong></p>

        <div className="card mb-3">
          <div className="card-body">
            <h5>{getStationName(step.from)} → {getStationName(step.to)}</h5>
            <p>Event: <strong>{step.event}</strong></p>
            <p>
              Effect:{' '}
              <span className={step.effect >= 0 ? 'text-success' : 'text-danger'}>
                {step.effect >= 0 ? '+' : ''}{step.effect} coins
              </span>
            </p>
            <p>Coins now: <strong>{step.coinsAfter}</strong></p>
          </div>
        </div>

        <button className="btn btn-primary" onClick={handleNextStep}>
          {stepIndex < steps.length - 1 ? 'Next Step' : 'See Result'}
        </button>
      </div>
    )
  }

  // Render — Result
  return (
    <div className="text-center mt-4">
      <h2 className="mb-3">Game Over</h2>

      {valid
        ? <div className="alert alert-success">Journey complete!</div>
        : <div className="alert alert-danger">Invalid route — you lose all your coins.</div>
      }

      <h3 className="mb-4">Final Score: <strong>{finalScore} coins</strong></h3>

      <button className="btn btn-success btn-lg" onClick={function() { setPhase('planning') }}>
        Play Again
      </button>
    </div>
  )
}

export default Play
