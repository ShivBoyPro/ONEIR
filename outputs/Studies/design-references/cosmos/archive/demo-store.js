const schema = 'oneir-studies-fictional-backup-v1'
export function snapshot(state) {
  return {schema, created: new Date().toISOString(), archive: location.hash, state}
}
export function inspectSnapshot(body) {
  const value = JSON.parse(body)
  const state = value?.state
  if (value?.schema!==schema || value.archive!==location.hash || !Array.isArray(state?.dreams) ||
      !state.prefs || !state.versions || !state.drafts || !Array.isArray(state.reports) ||
      state.dreams.length>5000 || !state.dreams.every(d=>typeof d.id==='string' &&
        /^([\da-f-]+|demo-\d+|sample-\d+)$/i.test(d.id) && typeof d.text==='string' &&
        /^\d{4}-\d{2}-\d{2}$/.test(d.date) && Array.isArray(d.xyz) && d.xyz.length===3 && d.xyz.every(Number.isFinite))) {
    throw Error('Choose a valid ONEIR Studies backup from this fictional archive size.')
  }
  if (new Set(state.dreams.map(d=>d.id)).size!==state.dreams.length) throw Error('This backup contains duplicate dream IDs.')
  return state
}
