// Synthetic party sound engine using Web Audio API — 100% client-side, zero audio assets needed.

class PartySoundEngine {
  private ctx: AudioContext | null = null
  private muted = false

  public setMuted(muted: boolean) {
    this.muted = muted
  }

  public isMuted(): boolean {
    return this.muted
  }

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return null
    if (!this.ctx) {
      this.ctx = new AudioCtx()
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {
        // Ignore autoplay restrictions before user gesture
      })
    }
    return this.ctx
  }

  /** Crisp peg tick as the roulette crosses a slice */
  public playWheelTick(pitchMultiplier = 1) {
    const ctx = this.getContext()
    if (!ctx) return
    const now = ctx.currentTime

    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(760 * pitchMultiplier, now)
    osc.frequency.exponentialRampToValueAtTime(190, now + 0.035)

    gain.gain.setValueAtTime(0.22, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04)

    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.045)
  }

  /** Ascending festive chime for a correct answer or letter */
  public playCorrect() {
    const ctx = this.getContext()
    if (!ctx) return
    const now = ctx.currentTime
    const notes = [523.25, 659.25, 783.99, 1046.5] // C5 E5 G5 C6

    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'triangle'
      const start = now + i * 0.065
      osc.frequency.setValueAtTime(freq, start)

      gain.gain.setValueAtTime(0.001, start)
      gain.gain.linearRampToValueAtTime(0.2, start + 0.015)
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.28)

      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(start)
      osc.stop(start + 0.3)
    })
  }

  /** Quick bright pop for flipping a board tile */
  public playCardFlip() {
    const ctx = this.getContext()
    if (!ctx) return
    const now = ctx.currentTime

    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(420, now)
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.11)

    gain.gain.setValueAtTime(0.18, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18)

    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.2)
  }

  /** Soft key tap for Hangman */
  public playKeyPress() {
    const ctx = this.getContext()
    if (!ctx) return
    const now = ctx.currentTime

    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(520, now)
    osc.frequency.exponentialRampToValueAtTime(360, now + 0.04)

    gain.gain.setValueAtTime(0.09, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045)

    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.05)
  }

  /** Classic TV game-show error buzzer (chicharra) */
  public playWrong() {
    const ctx = this.getContext()
    if (!ctx) return
    const now = ctx.currentTime

    const freqs = [142, 151]
    freqs.forEach((f) => {
      const osc = ctx.createOscillator()
      const filter = ctx.createBiquadFilter()
      const gain = ctx.createGain()

      osc.type = 'sawtooth'
      osc.frequency.setValueAtTime(f, now)
      osc.frequency.linearRampToValueAtTime(f - 14, now + 0.42)

      filter.type = 'lowpass'
      filter.frequency.setValueAtTime(900, now)

      gain.gain.setValueAtTime(0.001, now)
      gain.gain.linearRampToValueAtTime(0.16, now + 0.02)
      gain.gain.setValueAtTime(0.15, now + 0.32)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.46)

      osc.connect(filter)
      filter.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now)
      osc.stop(now + 0.48)
    })
  }

  /** Clock tic-tac for the final 10 seconds */
  public playTickTock(secondsLeft: number) {
    const ctx = this.getContext()
    if (!ctx) return
    const now = ctx.currentTime
    const isEven = secondsLeft % 2 === 0
    const urgent = secondsLeft <= 3

    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = urgent ? 'square' : 'triangle'
    const baseFreq = isEven ? (urgent ? 1120 : 880) : (urgent ? 940 : 680)
    osc.frequency.setValueAtTime(baseFreq, now)
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.55, now + 0.065)

    gain.gain.setValueAtTime(urgent ? 0.14 : 0.16, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075)

    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.08)
  }

  /** Triple alarm horn when timer reaches 0 */
  public playTimeUp() {
    const ctx = this.getContext()
    if (!ctx) return
    const now = ctx.currentTime

    for (let i = 0; i < 3; i++) {
      const start = now + i * 0.19
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sawtooth'
      osc.frequency.setValueAtTime(i === 2 ? 220 : 310, start)

      const filter = ctx.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.setValueAtTime(1100, start)

      gain.gain.setValueAtTime(0.18, start)
      gain.gain.exponentialRampToValueAtTime(0.001, start + (i === 2 ? 0.42 : 0.14))

      osc.connect(filter)
      filter.connect(gain)
      gain.connect(ctx.destination)
      osc.start(start)
      osc.stop(start + (i === 2 ? 0.44 : 0.16))
    }
  }

  /** Celebratory New Year victory fanfare */
  public playVictory() {
    const ctx = this.getContext()
    if (!ctx) return
    const now = ctx.currentTime

    const melody: Array<{ freq: number; time: number; dur: number }> = [
      { freq: 523.25, time: 0.0, dur: 0.14 }, // C5
      { freq: 659.25, time: 0.12, dur: 0.14 }, // E5
      { freq: 783.99, time: 0.24, dur: 0.14 }, // G5
      { freq: 1046.5, time: 0.38, dur: 0.42 }, // C6
      { freq: 783.99, time: 0.56, dur: 0.14 }, // G5
      { freq: 1046.5, time: 0.7, dur: 0.65 }, // C6 held
    ]

    melody.forEach(({ freq, time, dur }) => {
      const start = now + time
      const osc1 = ctx.createOscillator()
      const osc2 = ctx.createOscillator()
      const gain = ctx.createGain()

      osc1.type = 'triangle'
      osc2.type = 'sine'
      osc1.frequency.setValueAtTime(freq, start)
      osc2.frequency.setValueAtTime(freq * 1.5, start) // fifth shimmer

      gain.gain.setValueAtTime(0.001, start)
      gain.gain.linearRampToValueAtTime(0.18, start + 0.025)
      gain.gain.exponentialRampToValueAtTime(0.001, start + dur)

      const harmonicGain = ctx.createGain()
      harmonicGain.gain.setValueAtTime(0.05, start)

      osc1.connect(gain)
      osc2.connect(harmonicGain)
      harmonicGain.connect(gain)
      gain.connect(ctx.destination)

      osc1.start(start)
      osc2.start(start)
      osc1.stop(start + dur + 0.03)
      osc2.stop(start + dur + 0.03)
    })
  }

  /** Fast attention-grabbing ding-ding when a player wins the Cara a Cara buzzer */
  public playBuzzerWin() {
    const ctx = this.getContext()
    if (!ctx) return
    const now = ctx.currentTime
    ;[880, 1318.5].forEach((freq, idx) => {
      const start = now + idx * 0.07
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(freq, start)

      gain.gain.setValueAtTime(0.001, start)
      gain.gain.linearRampToValueAtTime(0.26, start + 0.015)
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.34)

      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(start)
      osc.stop(start + 0.36)
    })
  }
}

export const soundEngine = new PartySoundEngine()
