export type Mood = 'sleep' | 'focus' | 'tired' | 'cheer' | 'watch'

/** Byte, the night owl who keeps the team company. Its face follows what is going on. */
export function Companion({ mood, line }: { mood: Mood; line: string }) {
  return (
    <div className={`companion mood-${mood}`}>
      <svg viewBox="0 0 96 96" width="88" height="88" aria-hidden>
        <g className="owl">
          <path className="owl-ear" d="M22 30 L20 8 L40 22 Z" />
          <path className="owl-ear" d="M74 30 L76 8 L56 22 Z" />
          <path className="owl-body" d="M48 16 L76 32 L78 66 L62 84 L34 84 L18 66 L20 32 Z" />
          <path className="owl-belly" d="M48 52 L64 62 L58 80 L38 80 L32 62 Z" />
          <path className="owl-chevron" d="M42 63 l6 4 6-4 M42 71 l6 4 6-4" />
          <path className="owl-wing" d="M18 46 L30 56 L28 76 L18 66 Z" />
          <path className="owl-wing" d="M78 46 L66 56 L68 76 L78 66 Z" />
          {mood === 'sleep' && <path className="owl-line" d="M28 40 q7 6 14 0 M54 40 q7 6 14 0" />}
          {mood === 'cheer' && <path className="owl-line" d="M28 43 l7-7 7 7 M54 43 l7-7 7 7" />}
          {(mood === 'focus' || mood === 'watch' || mood === 'tired') && (
            <g className="owl-eyes">
              <circle className="eye" cx="35" cy="40" r="10" />
              <circle className="eye" cx="61" cy="40" r="10" />
              <circle className="pupil" cx="35" cy={mood === 'tired' ? 43 : 40} r={mood === 'tired' ? 3 : 4.5} />
              <circle className="pupil" cx="61" cy={mood === 'tired' ? 43 : 40} r={mood === 'tired' ? 3 : 4.5} />
              {mood === 'tired' && <path className="lid" d="M25 40 a10 10 0 0 1 20 0 Z M51 40 a10 10 0 0 1 20 0 Z" />}
            </g>
          )}
          <path className="owl-beak" d="M44 48 L52 48 L48 55 Z" />
          <path className="owl-feet" d="M38 84 v6 M44 84 v6 M52 84 v6 M58 84 v6" />
        </g>
        {mood === 'sleep' && (
          <text className="zzz" x="74" y="18">
            z
          </text>
        )}
      </svg>
      <p className="bubble">{line}</p>
    </div>
  )
}
