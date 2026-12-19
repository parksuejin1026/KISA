import { useEffect, useRef, useState } from 'react'
import {
  Bookmark,
  Check,
  CircleCheck,
  CircleX,
  Lightbulb,
  X,
  ExternalLink,
  ChartNoAxesColumn,
  ChevronDown,
  RotateCcw,
  ListFilter,
  BookOpen,
} from 'lucide-react'
import { subjects, score } from './model'
import { studyGuide } from '../study-guide'
import { reference } from './references'
import Diagram from './Diagram'

const number = (n) => '①②③④'[n]
const status = (q, chosen) => (chosen === undefined ? 'blank' : chosen === q.answer ? 'correct' : 'wrong')
const names = { blank: '미응답', correct: '정답', wrong: '오답' }
const subject = (i) => Math.floor(i / 20)
const num = (n) => String(n).padStart(2, '0')

export function Dialog({ title, children, close }) {
  const ref = useRef()
  useEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="dialogInner">
        <div className="row">
          <h2>{title}</h2>
          <button className="icon" aria-label="닫기" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}

function Explanation({ q, chosen }) {
  const right = q.answer === chosen
  const guide = studyGuide.find((item) => item.match.test(q.topic))
  const url = q.sourceUrl ?? reference(q.topic)
  const detail = q.detail.startsWith(q.reason) ? q.detail.slice(q.reason.length).trim() : q.detail
  return (
    <div className="feedback" id="feedback">
      <div className={'outcome ' + (right ? 'correct' : 'wrong')}>
        {right ? <CircleCheck /> : <CircleX />}
        {right ? '정답이에요!' : '오답이에요'}{' '}
        <span>
          정답 {number(q.answer)}　내 답 {number(chosen)}
        </span>
      </div>
      <h3>
        <Lightbulb />
        {q.topic}
      </h3>
      <p>{q.reason}</p>
      {detail && <p>{detail}</p>}
      {guide && (
        <details>
          <summary>
            적용 예시와 확인 문제
            <ChevronDown />
          </summary>
          <p>{guide.example}</p>
          <p>
            <b>주의할 점</b>　{guide.trap}
          </p>
          <details>
            <summary>
              {guide.quiz}
              <ChevronDown />
            </summary>
            <p>{guide.answer}</p>
          </details>
        </details>
      )}
      {url && (
        <a className="source" href={url} target="_blank" rel="noopener noreferrer">
          참고 자료 · {new URL(url).hostname.replace('www.', '')}
          <ExternalLink />
        </a>
      )}
    </div>
  )
}

export function Question({ q, chosen, bookmarked, mark, answer }) {
  const [heading, ...extra] = q.prompt.split(/\n\s*\n/)
  const done = chosen !== undefined
  const [zoom, setZoom] = useState(false)
  return (
    <>
      <div className="row meta">
        <div>
          <strong>Q{num(q.n)}</strong>
          <span>{subjects[subject(q.n - 1)]}</span>
        </div>
        <button
          className="icon mark"
          title="북마크"
          aria-label="북마크"
          aria-pressed={bookmarked}
          onClick={mark}
        >
          <Bookmark fill={bookmarked ? 'currentColor' : 'none'} />
        </button>
      </div>
      <h2 className="question">{heading.replace(/\s+/g, ' ').trim()}</h2>
      {extra.length > 0 && <pre>{extra.join('\n').trimEnd()}</pre>}
      {q.diagram && <Diagram type={q.diagram} />}
      {q.image && (
        <button className="figure" onClick={() => setZoom(true)} aria-label="문제 그림 확대">
          <img src={q.image} width={q.width} height={q.height} alt={q.alt} />
        </button>
      )}
      {zoom && (
        <Dialog title={q.n + '번 문제 자료'} close={() => setZoom(false)}>
          <img className="fullImage" src={q.image} width={q.width} height={q.height} alt={q.alt} />
        </Dialog>
      )}
      <div className="options" role="group" aria-label="선택지">
        {q.options.map((option, n) => {
          const correct = done && n === q.answer
          const wrong = chosen === n && !correct
          return (
            <button
              key={n}
              className={'option ' + (correct ? 'correct' : wrong ? 'wrong' : '')}
              aria-pressed={chosen === n}
              aria-disabled={done}
              onClick={() => {
                if (!done) answer(n)
              }}
            >
              <span className="ordinal">{n + 1}</span>
              <span>{option.replace(/\s+/g, ' ').trim()}</span>
              {(correct || wrong) && (
                <span className="tag">
                  {correct ? <Check /> : <X />}
                  {correct ? '정답' : '내 답'}
                </span>
              )}
            </button>
          )
        })}
      </div>
      <div aria-live="polite">{done && <Explanation {...{ q, chosen }} />}</div>
    </>
  )
}

export function Overview({ stats, run, questions, i, jump, go, summary, attempt, retry }) {
  const [section, setSection] = useState(subject(i))
  const shown = retry ? stats.ids : stats.ids.filter((n) => subject(n) === section)
  const next = stats.skipped.find((n) => n > i) ?? stats.skipped[0]
  return (
    <div className="overview">
      <div className="row">
        <h2>풀이 현황</h2>
        <span className="count">
          <b>{stats.count}</b> / {stats.ids.length}
        </span>
      </div>
      <progress aria-label="풀이 진행률" value={stats.count} max={stats.ids.length} />
      <div className="stats">
        {['correct', 'wrong', 'blank'].map((k, j) => (
          <span key={k} className={k}>
            {j === 0 ? <Check /> : j === 1 ? <X /> : <i />}
            {names[k]} <b>{[stats.correct, stats.wrong, stats.skipped][j].length}</b>
          </span>
        ))}
      </div>
      <div className="divider" />
      <div className="row">
        <h3>문항 이동</h3>
        {next !== undefined && (
          <button className="bare small" onClick={() => jump(next)}>
            다음 미응답
          </button>
        )}
      </div>
      {!retry && (
        <div className="segments">
          {subjects.map((s, n) => (
            <button key={s} title={s} aria-pressed={section === n} onClick={() => setSection(n)}>
              {n + 1}과목
            </button>
          ))}
        </div>
      )}
      <div className="grid">
        {shown.map((n) => {
          const key = status(questions[n], run.answers[n])
          const marked = attempt.flags.includes(n)
          return (
            <button
              key={n}
              className={key}
              aria-label={n + 1 + '번 ' + names[key] + (marked ? ' 북마크' : '')}
              aria-current={n === i ? 'step' : undefined}
              onClick={() => jump(n)}
            >
              {n + 1}
              {marked && <Bookmark className="flag" fill="currentColor" />}
              {key !== 'blank' && (key === 'correct' ? <Check /> : <X />)}
            </button>
          )
        })}
      </div>
      <button className="resultButton" onClick={() => go(summary)}>
        <ChartNoAxesColumn />
        풀이 결과 보기
      </button>
    </div>
  )
}

export function Results({ stats, questions, run, attempt, page, go, start, retry, latest, solving }) {
  const [filter, setFilter] = useState('wrong')
  const [subjectIndex, select] = useState(-1)
  const last = latest && score(questions, latest)
  const isNotes = page === 'notes'
  const remaining = stats.skipped.length
  const ids = stats[filter].filter((i) => subjectIndex === -1 || subject(i) === subjectIndex)
  const complete = !remaining
  const previous = !run.restart && attempt.retries.length > 1 ? attempt.retries.at(-2) : attempt
  const redo = last && !last.skipped.length && !last.wrong.length
  const review = retry ? 'retry-review' : 'review'
  return (
    <section className="box results">
      <div className="row">
        <h2>
          {isNotes
            ? '오답 노트'
            : retry
              ? '오답 다시 풀기 · ' + attempt.retries.length + '차 결과'
              : complete
                ? '회차 풀이 결과'
                : '중간 결과'}
        </h2>
        <button className="bare small" onClick={() => go(solving, stats.skipped[0] ?? run.index)}>
          <BookOpen />
          {complete ? '문제 보기' : '이어서 풀기'}
        </button>
      </div>
      <div className="report">
        <div>
          {complete ? (
            <strong>
              {Number(((100 * stats.correct.length) / stats.ids.length).toFixed(1))}점{' '}
              <small>
                정답 {stats.correct.length} / {stats.ids.length}
              </small>
            </strong>
          ) : (
            <strong>
              {stats.correct.length}
              <small> / {stats.ids.length}문제 정답</small>
            </strong>
          )}
          <p>
            오답 {stats.wrong.length}개　미응답 {remaining}개
          </p>
        </div>
        <div>
          {subjects.map((s, n) => {
            const total = stats.ids.filter((i) => subject(i) === n).length
            const count = stats.correct.filter((i) => subject(i) === n).length
            return (
              total > 0 && (
                <div className="subject" key={s}>
                  {s}
                  <progress value={count} max={total} aria-label={s + ' 정답 수'} />
                  <b>{complete && !retry ? count * 5 + '점' : count + ' / ' + total}</b>
                </div>
              )
            )
          })}
        </div>
      </div>
      <div className="actions">
        {remaining > 0 ? (
          <button className="primary" onClick={() => go(solving, stats.skipped[0])}>
            미응답 {remaining}문제 풀기
          </button>
        ) : (
          stats.wrong.length > 0 && (
            <button className="primary" onClick={() => start(redo)}>
              <RotateCcw />
              {last?.skipped.length
                ? '오답 이어서 풀기'
                : redo
                  ? '처음 틀린 문제 다시 풀기'
                  : (last?.wrong.length ?? stats.wrong.length) + '개 오답만 다시 풀기'}
            </button>
          )
        )}
        {stats.wrong.length > 0 && (
          <button onClick={() => go(review, stats.wrong[0])}>오답 해설 순서대로 보기</button>
        )}
        {latest && !retry && <button onClick={() => go('summary')}>재풀이 결과 보기</button>}
        {retry && <button onClick={() => go('notes')}>첫 풀이 오답 노트</button>}
        {retry && redo && <strong className="correct">모든 오답을 다시 맞혔어요!</strong>}
        {remaining > 0 && <span>모두 풀면 오답만 다시 풀 수 있어요.</span>}
      </div>
      <div className="row filters">
        <div className="segments">
          {[
            ['wrong', '오답'],
            ['correct', '정답'],
            ['skipped', '미응답'],
            ['ids', '전체'],
          ].map(([k, title]) => (
            <button key={k} aria-pressed={filter === k} onClick={() => setFilter(k)}>
              {title} {stats[k].length}
            </button>
          ))}
        </div>
        <label className="picker">
          <ListFilter />
          <select
            name="subject"
            aria-label="과목 필터"
            value={subjectIndex}
            onChange={(e) => select(Number(e.target.value))}
          >
            <option value="-1">전체 과목</option>
            {subjects.map((s, n) => (
              <option key={s} value={n}>
                {n + 1}과목
              </option>
            ))}
          </select>
          <ChevronDown />
        </label>
      </div>
      {!ids.length && (
        <p className="empty">
          {filter === 'wrong' && complete && !stats.wrong.length
            ? '모두 맞혔어요!'
            : '해당하는 문제가 없어요.'}
        </p>
      )}
      {ids.map((i) => {
        const q = questions[i],
          chosen = run.answers[i]
        const state = status(q, chosen)
        const history = attempt.retries.filter((r) => r.answers[i] !== undefined)
        return (
          <details className="review" key={i}>
            <summary>
              <b className={state}>
                {num(i + 1)}번 {names[state]}
              </b>
              <span>{q.prompt.split(/\n\s*\n/)[0]}</span>
              <ChevronDown />
            </summary>
            {chosen !== undefined && (
              <>
                <p>
                  내 답　{number(chosen)} {q.options[chosen]}
                </p>
                <p className="correct">
                  정답　{number(q.answer)} {q.options[q.answer]}
                </p>
                {retry && <p>직전 선택　{number(previous.answers[i])}</p>}
                {!retry && history.length > 0 && (
                  <p>
                    재풀이 기록　
                    {history
                      .map((r) => number(r.answers[i]) + ' ' + names[status(q, r.answers[i])])
                      .join(' → ')}
                  </p>
                )}
                <p>
                  <b>{q.topic}</b>　{q.detail.startsWith(q.reason) ? q.detail : q.reason + ' ' + q.detail}
                </p>
              </>
            )}
            <button onClick={() => go(state === 'wrong' ? review : solving, i)}>
              {chosen === undefined ? '문제 풀기' : '문제와 해설 보기'}
            </button>
          </details>
        )
      })}
    </section>
  )
}
