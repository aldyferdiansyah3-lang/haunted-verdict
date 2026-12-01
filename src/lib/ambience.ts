/**
 * Ambience — Haunted Verdict (Requirement 12.5)
 *
 * Optional generated atmosphere: a soft wind bed synthesized with the Web
 * Audio API (filtered noise + a slow swell LFO). No audio assets, nothing
 * to license, and SILENT BY DEFAULT — it only ever starts from an explicit
 * player toggle, and stops cleanly on toggle-off.
 */

let ctx: AudioContext | null = null
let gainNode: GainNode | null = null
let sourceNode: AudioBufferSourceNode | null = null
let lfoOsc: OscillatorNode | null = null

function buildWindBuffer(audioCtx: AudioContext): AudioBuffer {
  // 4 seconds of brown-ish noise (integrated white noise, leaky).
  const seconds = 4
  const buffer = audioCtx.createBuffer(1, audioCtx.sampleRate * seconds, audioCtx.sampleRate)
  const data = buffer.getChannelData(0)
  let last = 0
  for (let i = 0; i < data.length; i++) {
    const white = Math.random() * 2 - 1
    last = (last + 0.02 * white) / 1.02
    data[i] = last * 3.2
  }
  return buffer
}

export function isAmbienceOn(): boolean {
  return ctx !== null
}

export function startAmbience(): void {
  if (ctx !== null) return
  try {
    const AudioCtor: typeof AudioContext | undefined =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioCtor) return
    ctx = new AudioCtor()

    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 420
    filter.Q.value = 0.4

    gainNode = ctx.createGain()
    gainNode.gain.value = 0

    // Slow swell: wind that breathes over ~11 seconds.
    lfoOsc = ctx.createOscillator()
    lfoOsc.frequency.value = 0.09
    const lfoGain = ctx.createGain()
    lfoGain.gain.value = 0.018
    lfoOsc.connect(lfoGain)
    lfoGain.connect(gainNode.gain)

    sourceNode = ctx.createBufferSource()
    sourceNode.buffer = buildWindBuffer(ctx)
    sourceNode.loop = true

    sourceNode.connect(filter)
    filter.connect(gainNode)
    gainNode.connect(ctx.destination)

    const now = ctx.currentTime
    gainNode.gain.setValueAtTime(0, now)
    gainNode.gain.linearRampToValueAtTime(0.05, now + 1.5)

    sourceNode.start()
    lfoOsc.start()
  } catch {
    stopAmbience()
  }
}

export function stopAmbience(): void {
  const oldCtx = ctx
  const oldGain = gainNode
  ctx = null
  gainNode = null
  sourceNode = null
  lfoOsc = null
  if (!oldCtx) return
  try {
    if (oldGain) {
      const now = oldCtx.currentTime
      oldGain.gain.cancelScheduledValues(now)
      oldGain.gain.setValueAtTime(oldGain.gain.value, now)
      oldGain.gain.linearRampToValueAtTime(0, now + 0.4)
    }
    window.setTimeout(() => {
      void oldCtx.close().catch(() => undefined)
    }, 500)
  } catch {
    // Already closed — nothing to do.
  }
}

export function toggleAmbience(): boolean {
  if (isAmbienceOn()) {
    stopAmbience()
    return false
  }
  startAmbience()
  return isAmbienceOn()
}
