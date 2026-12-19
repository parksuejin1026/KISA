import { useEffect, useState } from 'react'
import {
  Bookmark,
  BookOpen,
  ChevronDown,
  Keyboard,
  Moon,
  NotebookPen,
  RotateCcw,
  Sun,
  X,
  CalendarDays,
  ListChecks,
} from 'lucide-react'
import {
  all,
  choose,
  fresh,
  normalize,
  restore,
  rounds,
  roundTitle,
  score,
  startRetry,
  storageKey,
} from './model'
import { Dialog, Question, Overview, Results } from './practice'
import logo from './logo.svg'
import 'pretendard/dist/web/variable/pretendardvariable.css'
import './style.css'

const loaders = import.meta.glob('../exams/*.json', { import: 'default' })
const load = (id) => loaders['../exams/' + id + '.json']()
const tabs = [
  ['exam', '문제 풀이', BookOpen],
  ['notes', '오답 노트', NotebookPen],
  ['flags', '북마크', Bookmark],
]
const initial = restore({ getItem: (key) => localStorage.getItem(key) })
const route = () => {
  const [id, page, number] = location.hash.slice(1).split('/')
  return {
    id: rounds.includes(id) ? id : initial.active,
    page: ['exam', 'notes', 'flags', 'retry', 'result', 'summary', 'review', 'retry-review'].includes(page)
      ? page
      : 'exam',
    index: all.includes(Number(number) - 1) ? Number(number) - 1 : null,
  }
}
const link = (id, page, i) => '#' + id + '/' + page + (i == null ? '' : '/' + (i + 1))
const cache = new Map()
export default function App() {
  const [locationState, setRoute] = useState(route)
  const { id, page, index } = locationState
  const [questions, setQuestions] = useState(null)
  const [error, setError] = useState(false)
  const [reload, setReload] = useState(0)
  const [attempts, setAttempts] = useState(initial.attempts)
  const [failedSave, setFailedSave] = useState(false)
  const [modal, show] = useState('')
  const [dark, setDark] = useState(() => {
    try {
      return localStorage.getItem('kisa-dark') === 'true'
    } catch {
      return false
    }
  })
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
    document.querySelector('meta[name="theme-color"]').content = dark ? '#131928' : '#f5f7fb'
    try {
      localStorage.setItem('kisa-dark', String(dark))
    } catch {
      /* Settings are optional. */
    }
  }, [dark])
  useEffect(() => {
    function navigate() {
      setRoute(route())
      show('')
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', navigate)
    return () => window.removeEventListener('hashchange', navigate)
  }, [])
  useEffect(() => {
    let current = true
    setError(false)
    load(id)
      .then((data) => {
        if (!current) return
        cache.set(id, data)
        setAttempts((old) => ({ ...old, [id]: normalize(old[id], data) }))
        setQuestions(data)
      })
      .catch(() => {
        if (current) setError(true)
      })
    return () => {
      current = false
    }
  }, [id, reload])
  useEffect(() => {
    if (!questions || cache.get(id) !== questions) return
    try {
      localStorage.setItem(storageKey, JSON.stringify({ active: id, attempts }))
      setFailedSave(false)
    } catch {
      setFailedSave(true)
    }
  }, [id, attempts, questions])
  const ready = questions && cache.get(id) === questions
  const attempt = attempts[id]
  const activeTab = ['retry', 'summary', 'review', 'retry-review'].includes(page)
    ? 'notes'
    : page === 'result'
      ? 'exam'
      : page
  function change(next) {
    setAttempts((old) => ({ ...old, [id]: next }))
  }
  function go(view, i, replace = false) {
    const hash = link(id, view, i)
    show('')
    if (replace || location.hash === hash) {
      history.replaceState(null, '', hash)
      setRoute(route())
      window.scrollTo(0, 0)
    } else location.hash = hash
  }
  return (
    <>
      <a
        className="skip"
        href="#content"
        onClick={(e) => {
          e.preventDefault()
          document.getElementById('content').focus()
        }}
      >
        본문으로 건너뛰기
      </a>
      <header>
        <div className="wrap top">
          <a className="brand" href={link(id, 'exam')}>
            <img alt="" width="36" height="36" src={logo} />
            KISA
          </a>
          <nav>
            {tabs.map(([view, text, Icon]) => (
              <a key={view} aria-current={activeTab === view ? 'page' : undefined} href={link(id, view)}>
                <Icon />
                {text}
              </a>
            ))}
          </nav>
          <div className="tools">
            <button className="bare keyboard" onClick={() => show('keys')}>
              <Keyboard />
              단축키
            </button>
            <button
              className="icon"
              aria-label={dark ? '라이트 모드' : '다크 모드'}
              onClick={() => setDark(!dark)}
            >
              {dark ? <Sun /> : <Moon />}
            </button>
          </div>
        </div>
      </header>
      <main className="wrap" id="content" tabIndex={-1}>
        <div className="titlebar">
          <h1>정보처리산업기사 필기</h1>
          <label className="picker">
            <CalendarDays />
            <select
              value={id}
              name="exam"
              aria-label="시험 회차"
              onChange={(e) => {
                location.hash = link(e.target.value, 'exam')
              }}
            >
              {rounds.map((x) => (
                <option key={x} value={x}>
                  {roundTitle(x)}
                </option>
              ))}
            </select>
            <ChevronDown />
          </label>
          {ready && (
            <button
              className="bare reset"
              onClick={() => show('reset')}
              aria-label="이 회차 처음부터 다시 풀기"
            >
              <RotateCcw />
              <span>처음부터 풀기</span>
            </button>
          )}
        </div>
        {failedSave && (
          <p role="alert">
            브라우저 저장 공간을 확인해 주세요. 지금 푼 내용은 새로고침하면 사라질 수 있어요.
          </p>
        )}
        {error ? (
          <section className="box empty">
            문항을 불러오지 못했어요. 연결 상태를 확인해 주세요.
            <button onClick={() => setReload(reload + 1)}>다시 불러오기</button>
          </section>
        ) : ready ? (
          <Session key={id} {...{ questions, attempt, change, page, index, go, modal, show }} />
        ) : (
          <p role="status">문제를 불러오는 중…</p>
        )}
        <footer>
          2022–2026 기출 복원·수정 문항 · 14회차 840문제<span>학습 기록은 이 브라우저에 저장돼요.</span>
        </footer>
      </main>
      {modal === 'keys' && (
        <Dialog title="키보드 단축키" close={() => show('')}>
          {[
            '1–4|답 선택',
            '← / →|이전 · 다음 문제',
            'B|북마크 추가 · 해제',
            'M|문항 이동',
            'Esc|창 닫기',
          ].map((line) => (
            <p className="shortcut" key={line}>
              {line.split('|')[1]}
              <kbd>{line.split('|')[0]}</kbd>
            </p>
          ))}
        </Dialog>
      )}
      {modal === 'reset' && (
        <Dialog title={roundTitle(id) + '를 다시 풀까요?'} close={() => show('')}>
          <p>이 회차의 답안과 오답 재풀이 기록이 지워져요. 북마크는 유지돼요.</p>
          <div className="row">
            <button onClick={() => show('')}>취소</button>
            <button
              className="primary"
              onClick={() => {
                change({ ...fresh(), flags: attempt.flags })
                go('exam', 0, true)
              }}
            >
              처음부터 풀기
            </button>
          </div>
        </Dialog>
      )}
    </>
  )
}

function Session({ questions, attempt, change, page, index, go, modal, show }) {
  const latest = attempt.retries.at(-1)
  const retry = !!latest && ['retry', 'summary', 'retry-review'].includes(page)
  const run = retry ? latest : attempt
  const stats = score(questions, run)
  const summary = retry ? 'summary' : 'result'
  const solving = retry ? 'retry' : 'exam'
  const reviewing = ['review', 'retry-review'].includes(page) && stats.wrong.length > 0
  const view = reviewing || page === 'flags' ? page : solving
  const ids = reviewing ? stats.wrong : page === 'flags' ? attempt.flags : stats.ids
  const i = ids.includes(index) ? index : ids.includes(run.index) ? run.index : ids[0]
  const pos = ids.indexOf(i)
  const q = questions[i]
  const complete = !stats.skipped.length
  const listing = ['notes', 'result', 'summary'].includes(page)
  const bookmarked = attempt.flags.includes(i)
  function saveRun(next) {
    change(retry ? { ...attempt, retries: [...attempt.retries.slice(0, -1), next] } : next)
  }
  function jump(n, target = view) {
    if (target === solving) saveRun({ ...run, index: n })
    go(target, n, !listing && target === view)
  }
  function mark() {
    change({
      ...attempt,
      flags: bookmarked
        ? attempt.flags.filter((n) => n !== i)
        : [...attempt.flags, i].sort((a, b) => a - b),
    })
  }
  function answer(n) {
    if (run.answers[i] !== undefined) return
    saveRun({ ...choose(run, i, n), index: i })
    requestAnimationFrame(() => document.getElementById('feedback')?.scrollIntoView({ block: 'nearest' }))
  }
  function next() {
    if (reviewing) {
      if (pos < ids.length - 1) jump(ids[pos + 1])
      else go(retry ? 'summary' : 'notes')
    } else if (complete && view !== 'flags') go(summary)
    else if (pos < ids.length - 1) jump(ids[pos + 1])
    else if (view !== 'flags' && stats.skipped.length) jump(stats.skipped[0])
    else go(summary)
  }
  function start(repeat = false) {
    const updated = startRetry(attempt, questions, repeat)
    change(updated)
    const current = updated.retries.at(-1)
    if (current) go('retry', current.index)
  }
  useEffect(() => {
    if (listing || !q || modal) return
    function onKey(e) {
      if (
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        e.shiftKey ||
        e.repeat ||
        e.target.closest('input,select,textarea,dialog,[contenteditable]')
      )
        return
      if (/^[1-4]$/.test(e.key)) answer(Number(e.key) - 1)
      else if (e.key === 'ArrowLeft' && pos > 0) jump(ids[pos - 1])
      else if (e.key === 'ArrowRight' && pos < ids.length - 1) jump(ids[pos + 1])
      else if (e.key.toLowerCase() === 'b') mark()
      else if (e.key.toLowerCase() === 'm') show('map')
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })
  if (listing)
    return (
      <Results
        key={page}
        {...{ stats, questions, run, attempt, page, go, start, retry, latest, solving }}
      />
    )
  if (!q)
    return (
      <section className="box empty">
        <Bookmark />
        <h2>북마크한 문제가 없어요</h2>
        <p>다시 보고 싶은 문제의 북마크를 눌러 보세요.</p>
        <button className="primary" onClick={() => go('exam')}>
          문제 풀이로 돌아가기
        </button>
      </section>
    )
  const map = (
    <Overview
      key={i}
      {...{ stats, run, questions, i, go, summary, attempt, retry }}
      jump={(n) => jump(n, solving)}
    />
  )
  return (
    <>
      {(retry || reviewing || view === 'flags') && (
        <div className="banner">
          <strong>
            {reviewing
              ? '오답 해설'
              : retry
                ? '오답 다시 풀기 · ' + attempt.retries.length + '차'
                : '북마크한 문제'}
            　{pos + 1} / {ids.length}
          </strong>
          <button
            className="bare"
            onClick={() => go(reviewing ? (retry ? 'summary' : 'notes') : retry ? 'notes' : 'exam')}
          >
            <X />
            나가기
          </button>
        </div>
      )}
      <div className="mobileMap">
        <button onClick={() => show('map')}>
          <ListChecks />
          풀이 현황　{stats.count} / {stats.ids.length}
          <ChevronDown />
        </button>
        <button onClick={() => go(summary)}>결과 보기</button>
      </div>
      <div className="layout">
        <section className="box paper">
          <Question key={view + i} {...{ q, bookmarked, mark, answer }} chosen={run.answers[i]} />
          <div className="pager">
            <button disabled={pos === 0} onClick={() => jump(ids[pos - 1])}>
              {reviewing ? '이전 오답' : '이전 문제'}
            </button>
            <span>
              <b>{pos + 1}</b> / {ids.length}
            </span>
            <button className="primary" onClick={next}>
              {reviewing
                ? pos < ids.length - 1
                  ? '다음 오답'
                  : '목록 보기'
                : complete && view !== 'flags'
                  ? '결과 보기'
                  : pos < ids.length - 1
                    ? '다음 문제'
                    : view === 'flags'
                      ? '결과 보기'
                      : '미응답 풀기'}
            </button>
          </div>
        </section>
        <aside className="box desktopMap">{map}</aside>
      </div>
      {modal === 'map' && (
        <Dialog title="문항 이동" close={() => show('')}>
          {map}
        </Dialog>
      )}
    </>
  )
}
