export const rounds = Array.from({ length: 14 }, (_, i) =>
  i < 2 ? '2026-' + (i + 1) : 2025 - Math.floor((i - 2) / 3) + '-' + (((i - 2) % 3) + 1),
)
export const subjects = ['정보시스템 기반 기술', '프로그래밍 언어 활용', '데이터베이스 활용']
export const all = Array.from({ length: 60 }, (_, i) => i)
export const storageKey = 'kisa-exams-v3'
export const roundTitle = (id) => id.replace('-', '년 ') + '회'
export const fresh = () => ({ answers: {}, index: 0, flags: [], retries: [] })

export function restore(storage) {
  const read = (key) => {
    try {
      return JSON.parse(storage.getItem(key))
    } catch {
      return null
    }
  }
  const current = read(storageKey) ?? read('kisa-exams-v2')
  const legacy = current ? null : read('jeongcheosan-2026-quiz-v1')
  const attempts = current?.attempts ?? {}
  if (legacy)
    rounds.slice(0, 2).forEach((id, i) => {
      attempts[id] = legacy.attempts?.[i]
    })
  const active = rounds.includes(current?.active) ? current.active : rounds[Number(legacy?.active === 1)]
  return {
    active,
    attempts: Object.fromEntries(rounds.filter((id) => attempts[id]).map((id) => [id, attempts[id]])),
  }
}

function clean(run, ids) {
  // v1 and v2 recorded the option's source index even when its position changed.
  const answers = {}
  for (const i of ids) {
    const a = run?.answers?.[i]
    if (Number.isInteger(a) && a >= 0 && a < 4) answers[i] = a
  }
  return { answers, index: ids.includes(run?.index) ? run.index : ids[0] }
}

export function normalize(saved, questions) {
  const base = clean(saved, all)
  const flags = all.filter((i) => Array.isArray(saved?.flags) && saved.flags.includes(i))
  const retries = []
  const previous = Array.isArray(saved?.retries) ? saved.retries : saved?.retry ? [saved.retry] : []
  const original = score(questions, base).wrong
  let ids = original
  for (const run of previous) {
    if (!run) continue
    if (run.restart) ids = original
    if (!ids.length) break
    const subset = Array.isArray(run.ids) ? ids.filter((i) => run.ids.includes(i)) : ids
    if (!subset.length) break
    const retry = { ...clean(run, subset), ids: subset, restart: Boolean(run.restart) }
    retries.push(retry)
    const result = score(questions, retry)
    if (result.skipped.length) break
    ids = result.wrong
  }
  return { ...base, flags, retries }
}

export function score(questions, run) {
  const ids = run.ids ?? all
  const correct = [],
    wrong = [],
    skipped = []
  for (const i of ids) {
    const answer = run.answers[i]
    if (answer === undefined) skipped.push(i)
    else if (answer === questions[i].answer) correct.push(i)
    else wrong.push(i)
  }
  return { ids, correct, wrong, skipped, count: ids.length - skipped.length }
}

export function choose(run, i, answer) {
  if (
    run.answers[i] !== undefined ||
    !(run.ids ?? all).includes(i) ||
    !Number.isInteger(answer) ||
    answer < 0 ||
    answer > 3
  )
    return run
  return { ...run, answers: { ...run.answers, [i]: answer } }
}

export function startRetry(attempt, questions, repeatAll = false) {
  const previous = attempt.retries.at(-1) ?? attempt
  const { wrong, skipped } = score(questions, previous)
  if (skipped.length) return attempt
  const ids = repeatAll ? score(questions, attempt).wrong : wrong
  if (!ids.length) return attempt
  const run = { ids, answers: {}, index: ids[0], restart: repeatAll }
  return { ...attempt, retries: [...attempt.retries, run] }
}
