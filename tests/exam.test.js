import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { choose, fresh, normalize, restore, rounds, score, startRetry } from '../src/model.js'
import { studyGuide } from '../study-guide.js'
import { reference } from '../src/references.js'

const exams = rounds.map((id) => JSON.parse(readFileSync('exams/' + id + '.json', 'utf8')))
const questions = exams[0]
const completed = questions.reduce(
  (run, q, i) => choose(run, i, (q.answer + Number([0, 20, 59].includes(i))) % 4),
  fresh(),
)

test('14 rounds, 840 sequential questions with four distinct choices, explanations and valid keys', () => {
  assert.equal(new Set(rounds).size, 14)
  const seen = new Map()
  for (const [r, qs] of exams.entries()) {
    assert.equal(qs.length, 60)
    for (const [i, q] of qs.entries()) {
      const id = rounds[r] + ' / ' + (i + 1)
      assert.equal(q.n, i + 1, id)
      assert.equal(q.options.length, 4, id)
      assert.equal(new Set(q.options.map((s) => s.trim())).size, 4, id)
      assert.ok(
        [q.prompt, q.reason, q.detail, q.topic, ...q.options].every((s) => s.trim()),
        id,
      )
      assert.ok([0, 1, 2, 3].includes(q.answer), id)
      assert.doesNotMatch(q.reason + q.detail, /해당 문항의 판별 기준|PDF 답|[①②③④]/, id)
      assert.ok(
        studyGuide.some((g) => g.match.test(q.topic)),
        id,
      )
      const url = q.sourceUrl ?? reference(q.topic)
      if (url) assert.equal(new URL(url).protocol, 'https:', id)
      if (q.image) assert.ok(q.width && q.height && q.alt, id)
      const key = JSON.stringify([q.prompt, q.options, q.diagram, q.image])
      if (seen.has(key)) assert.equal(q.answer, seen.get(key), id)
      seen.set(key, q.answer)
      const attempt = choose(fresh(), i, q.answer)
      assert.deepEqual(score(qs, attempt).correct, [i], id)
    }
  }
})

test('first answer is final and skipped questions are not mistakes', () => {
  const run = choose(fresh(), 0, 0)
  assert.equal(choose(run, 0, 2), run)
  const result = score(questions, run)
  assert.deepEqual(result.wrong, [0])
  assert.equal(result.skipped.length, 59)
  assert.equal(startRetry(run, questions), run)
})

test('retries shrink, resume, preserve the first attempt and can restart after mastery', () => {
  const first = startRetry(completed, questions)
  const run = first.retries[0]
  assert.deepEqual(run.ids, [0, 20, 59])
  assert.deepEqual(run.answers, {})
  assert.equal(choose(run, 1, 2), run)
  const partial = { ...first, retries: [choose(run, 0, questions[0].answer)] }
  assert.equal(startRetry(partial, questions), partial)
  assert.deepEqual(normalize(JSON.parse(JSON.stringify(partial)), questions), partial)
  const graded = {
    ...partial,
    retries: [choose(choose(partial.retries[0], 20, completed.answers[20]), 59, questions[59].answer)],
  }
  const second = startRetry(graded, questions)
  assert.deepEqual(second.retries[1].ids, [20])
  const mastered = {
    ...second,
    retries: [graded.retries[0], choose(second.retries[1], 20, questions[20].answer)],
  }
  assert.equal(startRetry(mastered, questions), mastered)
  const restart = startRetry(mastered, questions, true)
  assert.deepEqual(restart.retries[2].ids, [0, 20, 59])
  assert.deepEqual(normalize(restart, questions), restart)
  assert.deepEqual(score(questions, restart).wrong, [0, 20, 59])
})

test('legacy shuffled answers are stored as source indices, independent of display order', () => {
  const old = {
    active: '2026-1',
    attempts: { '2026-1': { answers: { 0: 2, 1: 7 }, choiceOrders: { 0: [2, 3, 0, 1] }, index: 1 } },
  }
  const saved = restore({ getItem: (key) => (key === 'kisa-exams-v2' ? JSON.stringify(old) : null) })
  const attempt = normalize(saved.attempts[saved.active], questions)
  assert.deepEqual(score(questions, attempt).correct, [0])
  assert.equal(attempt.answers[1], undefined)
  assert.equal(attempt.index, 1)
  assert.equal(restore({ getItem: () => '{' }).active, '2026-1')
})
