// Use the microphone's native context rate, including Safari's 44.1/48 kHz.
// Integrate mono samples over each 16 kHz interval, carrying phase across blocks.
class TablePCM extends AudioWorkletProcessor {
  phase = 0
  sum = 0
  process(inputs) {
    const frame = inputs[0]?.[0]
    if (!frame) return true
    const out = new Float32Array(Math.floor((this.phase + frame.length * 16000) / sampleRate))
    let index = 0
    for (const value of frame) {
      let left = 16000
      while (left) {
        const weight = Math.min(left, sampleRate - this.phase)
        this.sum += value * weight
        this.phase += weight
        left -= weight
        if (this.phase === sampleRate) {
          out[index++] = this.sum / sampleRate
          this.phase = this.sum = 0
        }
      }
    }
    if (index) this.port.postMessage(out, [out.buffer])
    return true
  }
}
registerProcessor('table-pcm', TablePCM)
