import { useEffect, useRef, useState } from 'react'

export type Mood = 'sleep' | 'focus' | 'tired' | 'cheer' | 'watch'

/** One thing the owl is doing right now, on top of its mood. */
type Act = 'hop' | 'flap' | 'spin' | 'ruffle' | 'tilt' | 'look' | 'wink' | 'peek' | 'wake' | 'dizzy'

const DURATION: Record<Act, number> = {
  hop: 700, flap: 900, spin: 800, ruffle: 700, tilt: 1600, look: 2200, wink: 700, peek: 1500, wake: 2200, dizzy: 1600,
}
const POKES: Act[] = ['hop', 'flap', 'wink', 'spin', 'ruffle']
const FIDGETS_ASLEEP: Act[] = ['peek', 'ruffle', 'tilt', 'peek', 'flap']
const FIDGETS_AWAKE: Act[] = ['look', 'flap', 'tilt', 'wink', 'hop', 'ruffle', 'look']

const QUIPS: Record<Mood, string[]> = {
  sleep: ['Huh? I’m up, I’m up.', 'Five more minutes…', 'Start the clock and I’ll stay awake.', 'I was dreaming of clean diffs.'],
  focus: ['Shh. Flow state.', 'Keep going, you got this.', 'Commit early, commit often.', 'Did you save that file?'],
  watch: ['Hoot!', 'Boo.', 'I see everything.', 'It works on my branch.'],
  tired: ['My eyes hurt. Yours too?', 'Stop the clock, friend.', 'Sleep is a feature.'],
  cheer: ['Ship it!', 'High wing!', 'Look at you go.'],
}

/** Byte, the night owl who keeps the team company. Its face follows what is going on, and you can poke it. */
export function Companion({ mood, line }: { mood: Mood; line: string }) {
  const [act, setAct] = useState<{ name: Act; id: number } | null>(null)
  /** a reply to a poke; it gives way as soon as the usual line changes */
  const [quip, setQuip] = useState<{ text: string; instead: string; id: number } | null>(null)
  const pokes = useRef({ total: 0, quick: 0, at: 0 })
  const bird = useRef<SVGSVGElement>(null)

  const perform = (name: Act) => setAct((previous) => ({ name, id: (previous?.id ?? 0) + 1 }))

  useEffect(() => {
    if (!act) return
    const id = setTimeout(() => setAct(null), DURATION[act.name])
    return () => clearTimeout(id)
  }, [act])

  // Left alone, it fidgets every few seconds.
  const resting = !act
  useEffect(() => {
    if (!resting) return
    const moves = mood === 'sleep' ? FIDGETS_ASLEEP : FIDGETS_AWAKE
    const id = setTimeout(() => perform(moves[Math.floor(Math.random() * moves.length)]), 3000 + Math.random() * 4000)
    return () => clearTimeout(id)
  }, [resting, mood])

  useEffect(() => {
    if (!quip) return
    const id = setTimeout(() => setQuip(null), 2800)
    return () => clearTimeout(id)
  }, [quip])

  // Its eyes follow the pointer.
  useEffect(() => {
    const follow = (e: PointerEvent) => {
      const box = bird.current?.getBoundingClientRect()
      if (!box) return
      const dx = e.clientX - (box.left + box.width / 2)
      const dy = e.clientY - (box.top + box.height * 0.42)
      const reach = Math.min(1, Math.hypot(dx, dy) / 200) * 4
      const angle = Math.atan2(dy, dx)
      bird.current!.style.setProperty('--lx', `${(Math.cos(angle) * reach).toFixed(1)}px`)
      bird.current!.style.setProperty('--ly', `${(Math.sin(angle) * reach).toFixed(1)}px`)
    }
    window.addEventListener('pointermove', follow)
    return () => window.removeEventListener('pointermove', follow)
  }, [])

  const poke = () => {
    const count = pokes.current
    const at = Date.now()
    count.quick = at - count.at < 700 ? count.quick + 1 : 1
    count.at = at
    count.total += 1
    const say = (text: string) => setQuip({ text, instead: line, id: count.total })
    if (count.quick >= 5) {
      perform('dizzy')
      say('Okay, okay! I’m dizzy.')
      return
    }
    perform(mood === 'sleep' ? 'wake' : POKES[(count.total - 1) % POKES.length])
    say(QUIPS[mood][(count.total - 1) % QUIPS[mood].length])
  }

  const doing = act?.name
  const asleep = mood === 'sleep' && doing !== 'wake' && doing !== 'dizzy'
  // Which face: each eye is either open or shut, unless the owl is beaming.
  const beaming = mood === 'cheer'
  const leftOpen = !beaming && (!asleep || doing === 'peek')
  const rightOpen = !beaming && !asleep && doing !== 'wink'
  const tired = mood === 'tired'

  const eye = (cx: number, open: boolean) =>
    open ? (
      <>
        <circle className="eye" cx={cx} cy="40" r="10" />
        <circle className="pupil" cx={cx} cy={tired ? 43 : 40} r={tired ? 3 : 4.5} />
        {tired && <path className="lid" d={`M${cx - 10} 40 a10 10 0 0 1 20 0 Z`} />}
      </>
    ) : (
      <path className="owl-line" d={`M${cx - 7} 40 q7 6 14 0`} />
    )

  return (
    <div className={`companion mood-${mood}`}>
      <button type="button" className="bird" onClick={poke} aria-label="Poke Byte, the owl">
        <svg ref={bird} viewBox="0 0 96 96" width="88" height="88" aria-hidden>
          <g className="owl">
            {/* a new key restarts the animation when the same act happens twice */}
            <g key={act?.id ?? 'rest'} className={doing ? `act act-${doing}` : 'act'}>
              <path className="owl-ear" d="M22 30 L20 8 L40 22 Z" />
              <path className="owl-ear" d="M74 30 L76 8 L56 22 Z" />
              <path className="owl-body" d="M48 16 L76 32 L78 66 L62 84 L34 84 L18 66 L20 32 Z" />
              <path className="owl-belly" d="M48 52 L64 62 L58 80 L38 80 L32 62 Z" />
              <path className="owl-chevron" d="M42 63 l6 4 6-4 M42 71 l6 4 6-4" />
              <path className="owl-wing wing-left" d="M18 46 L30 56 L28 76 L18 66 Z" />
              <path className="owl-wing wing-right" d="M78 46 L66 56 L68 76 L78 66 Z" />
              {beaming ? (
                <path className="owl-line" d="M28 43 l7-7 7 7 M54 43 l7-7 7 7" />
              ) : (
                <g className="owl-eyes">
                  {eye(35, leftOpen)}
                  {eye(61, rightOpen)}
                </g>
              )}
              <path className="owl-beak" d="M44 48 L52 48 L48 55 Z" />
              <path className="owl-feet" d="M38 84 v6 M44 84 v6 M52 84 v6 M58 84 v6" />
            </g>
          </g>
          {asleep && (
            <text className="zzz" x="74" y="18">
              z
            </text>
          )}
        </svg>
      </button>
      <p className="bubble" aria-live="polite">
        {quip && quip.instead === line ? quip.text : line}
      </p>
    </div>
  )
}
