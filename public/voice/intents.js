// Pure allowlist. Never dispatch a method named by the server.
;(function (exports) {
  const safe = new Set(['OPEN_PANEL','CLOSE_PANEL','SHOW_STATS','FULL_VIEW','TOGGLE_VIEW'])
  exports.plan = (result, state) => {
    if (!result || !state) return null
    const {intent} = result
    let confirm = result.requires_confirmation !== false || !!result.requiresConfirmation
    if (intent === 'ROLL_DICE') {
      if (state.phase !== 'idle') return null
    } else if (intent === 'BUY_PROPERTY' || intent === 'START_AUCTION') {
      if (state.phase !== 'buy' || !Number.isFinite(state.price)) return null
      if (intent === 'BUY_PROPERTY' ? state.cash < state.price : !state.auctions) return null
      confirm = true
    } else if (intent === 'PASS_BID') {
      if (state.phase !== 'auction' || !Number.isFinite(state.bid)) return null
      confirm = true
    } else if (intent === 'END_TURN') {
      if (state.phase !== 'rolled') return null
      confirm = true
    } else if (!safe.has(intent) || state.phase === 'auction') return null
    return {intent, confirm}
  }
})(typeof module !== 'undefined' ? module.exports : (window.voicePolicy = {}))
