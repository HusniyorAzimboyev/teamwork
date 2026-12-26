import { clock } from './format'

const R = 150
const AROUND = 2 * Math.PI * R

/** The big dial: one lap of the bright arc is an hour, the ticks are minutes. */
export function Dial({ seconds, running, label }: { seconds: number; running: boolean; label: string }) {
  const lap = (seconds % 3600) / 3600
  const angle = lap * 360
  return (
    <div className={running ? 'dial is-running' : 'dial'}>
      <svg viewBox="0 0 340 340" aria-hidden>
        {Array.from({ length: 60 }, (_, i) => (
          <line
            key={i}
            className={i <= lap * 60 && running ? 'tick on' : 'tick'}
            x1="170"
            y1="4"
            x2="170"
            y2={i % 5 === 0 ? 16 : 10}
            transform={`rotate(${i * 6} 170 170)`}
          />
        ))}
        <circle className="track" cx="170" cy="170" r={R} />
        {running && (
          <>
            <circle className="arc" cx="170" cy="170" r={R} strokeDasharray={`${lap * AROUND} ${AROUND}`} transform="rotate(-90 170 170)" />
            <rect className="head" x="164" y="14" width="12" height="12" transform={`rotate(${angle} 170 170) rotate(45 170 20)`} />
          </>
        )}
      </svg>
      <div className="dial-face">
        <span className="dial-time" role="timer">
          {clock(seconds)}
        </span>
        <span className="dial-label">{label}</span>
      </div>
    </div>
  )
}
