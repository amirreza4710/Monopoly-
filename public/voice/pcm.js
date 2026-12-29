// AudioContext resamples to 16 kHz. No connection to a speaker.
class TablePCM extends AudioWorkletProcessor {
  process(inputs) {
    const frame = inputs[0]?.[0]
    if (frame) this.port.postMessage(frame)
    return true
  }
}
registerProcessor('table-pcm', TablePCM)
