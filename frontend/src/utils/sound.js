let ctx = null

function play(notes) {
  if (navigator.userActivation?.hasBeenActive === false) return
  ctx = ctx || new AudioContext()
  if (ctx.state === 'suspended') ctx.resume()

  notes.forEach(({ from, to = from, at, length }) => {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    const start = ctx.currentTime + at
    osc.frequency.setValueAtTime(from, start)
    osc.frequency.exponentialRampToValueAtTime(to, start + 0.05)
    gain.gain.setValueAtTime(0.0001, start)
    gain.gain.exponentialRampToValueAtTime(0.25, start + 0.015)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length)
    osc.connect(gain).connect(ctx.destination)
    osc.start(start)
    osc.stop(start + length)
  })
}

export function ding() {
  play([{ from: 880, at: 0, length: 0.5 }, { from: 1318.5, at: 0.12, length: 0.5 }])
}

export function pop() {
  play([{ from: 500, to: 1000, at: 0, length: 0.1 }, { from: 900, to: 1500, at: 0.09, length: 0.22 }])
}
