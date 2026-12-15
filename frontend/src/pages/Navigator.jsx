import { useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, Link } from 'react-router-dom'
import { ArrowRight, Check, RotateCcw, MessageCircle, ClipboardCheck, ArrowLeft, ShieldAlert, HeartHandshake } from 'lucide-react'
import { PageIntro } from '../components/Shared'
import { Disclaimer } from '../components/Layout'
import { request } from '../services/api'
import { matchTopicText } from '../services/topicMatching'

const legacyScenarios = {
  salary: {
    title: 'Unpaid salary',
    questions: [
      { id: 'location', label: 'Where did this work take place?', options: ['Karnataka', 'Another Indian state', 'Outside India', 'Skip'] },
      { id: 'duration', label: 'How long has the payment been overdue?', options: ['Less than a month', '1–3 months', 'More than 3 months', 'I am not sure', 'Skip'] },
      { id: 'proof', label: 'Do you have any records of the work or agreed pay?', options: ['Yes, written records', 'Some messages or records', 'No records yet', 'Skip'] },
      { id: 'contacted', label: 'Have you asked the employer about the payment?', options: ['Yes, in writing', 'Yes, verbally', 'Not yet', 'Skip'] },
    ],
  },
  product: {
    title: 'Product or refund problem',
    questions: [
      { id: 'location', label: 'Where did you make this purchase?', options: ['Karnataka', 'Another Indian state', 'Outside India', 'Skip'] },
      { id: 'proof', label: 'Do you have proof of purchase?', options: ['Yes, invoice or order record', 'Some records', 'No records yet', 'Skip'] },
      { id: 'contacted', label: 'Have you contacted the seller or provider?', options: ['Yes, in writing', 'Yes, verbally', 'Not yet', 'Skip'] },
    ],
  },
  aid: {
    title: 'Legal notice or legal aid',
    questions: [
      { id: 'location', label: 'Which state are you in?', options: ['Karnataka', 'Another Indian state', 'Outside India', 'Skip'] },
      { id: 'notice', label: 'What would be most helpful right now?', options: ['Understand a legal notice', 'Find legal aid', 'Prepare to speak with a lawyer', 'Skip'] },
      { id: 'deadline', label: 'Does the notice mention a date or hearing?', options: ['Yes', 'No', 'I am not sure', 'Skip'] },
    ],
  },
}

function withoutTodoLabels(value) {
  if (typeof value === 'string') return value.replace(/\s*\(?TODO:\s*verify\)?/gi, '').trim()
  if (Array.isArray(value)) return value.map(withoutTodoLabels)
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, withoutTodoLabels(item)]))
  return value
}

function EmergencyBox({ safety }) {
  if (!safety?.emergency) return null
  return <section className="safety-emergency" role="alert" aria-label="Emergency information">
    <div className="safety-emergency-icon"><ShieldAlert size={24}/></div>
    <div><h2>If you need urgent help</h2><p>If you or someone else is in immediate danger, call 112 now.</p>
      {safety.womenRelated && <p>Women helpline: 181.</p>}
      {safety.childRelated && <p>Childline: 1098.</p>}
    </div>
  </section>
}

function HelpPhone({ contact }) {
  return <div className="topic-contact" key={`${contact.name}-${contact.phone}`}>
    <b>{contact.name}</b><p>{contact.what_they_do}</p>
    <a href={`tel:${contact.phone}`}>{contact.phone}</a>
  </div>
}

function TopicGuidance({ result, checks, setChecks }) {
  return <div className="topic-result result-card">
    <span className="result-badge"><Check size={15}/> GENERAL STARTING POINT</span>
    <h2>{result.topic_title || result.title}</h2>
    <div className="result-section"><h3>What you told us</h3><p>{result.what_you_told_us}</p></div>
    <div className="result-section"><h3>Possibly relevant</h3><ul>{result.possibly_relevant.map((item, index) => <li key={index}>{item.area}</li>)}</ul></div>
    <div className="result-section"><h3>Next steps</h3>
      <h4>Today</h4><ul>{result.next_steps.today.map((item, index) => <li key={`today-${index}`}>{item}</li>)}</ul>
      <h4>This week</h4><ul>{result.next_steps.this_week.map((item, index) => <li key={`week-${index}`}>{item}</li>)}</ul>
      <h4>If there is no response</h4><ul>{result.next_steps.if_no_response.map((item, index) => <li key={`later-${index}`}>{item}</li>)}</ul>
    </div>
    <div className="result-section"><h3>Documents to gather</h3><ul className="topic-checklist">{result.documents_to_gather.map((item, index) => <li key={index}><label><input type="checkbox" checked={Boolean(checks[index])} onChange={event => setChecks(previous => ({ ...previous, [index]: event.target.checked }))}/><span>{item}</span></label></li>)}</ul></div>
    <div className="result-section"><h3>Who can help</h3><div className="topic-contacts">{result.who_can_help.map(contact => <HelpPhone key={contact.name} contact={contact}/>)}</div></div>
    <div className="result-section"><h3>See a lawyer now if...</h3><p>{result.see_a_lawyer_now_if}</p></div>
    <div className="result-section"><h3>What we cannot tell from your answers</h3><p>{result.what_we_cannot_tell_from_your_answers}</p></div>
    <p className="result-caveat">{result.disclaimer || 'General information, not legal advice. A lawyer or legal aid can confirm what may relate to your situation.'}</p>
  </div>
}

function LegacyGuidance({ result, problem }) {
  return <div className="result-card"><span className="result-badge"><Check size={15}/> YOUR STARTING POINT</span><h2>{result.category}</h2>
    <div className="result-section"><h3>Possibly relevant</h3><p>{result.explanation}</p></div>
    <div className="result-section"><h3><ClipboardCheck size={17}/> Possible next steps</h3><ul>{result.next_steps.map(item => <li key={item}>{item}</li>)}</ul></div>
    <div className="result-section"><h3>Documents to gather</h3><ul>{result.documents.map((item, index) => <li key={index}>{item}</li>)}</ul></div>
    <div className="result-section"><h3>When to ask a lawyer or legal aid</h3><p>{result.professional_help}</p></div>
    <p className="result-caveat">General information, not legal advice. Some information may be incomplete or unverified. A lawyer or legal aid can confirm what may relate to your situation.</p>
    <div className="guidance-context"><b>Your description stays in this browser</b><p>{problem}</p></div>
  </div>
}

export default function Navigator() {
  const location = useLocation()
  const [problem, setProblem] = useState(location.state?.problem || '')
  const [topicData, setTopicData] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [flow, setFlow] = useState('')
  const [topicId, setTopicId] = useState('')
  const [legacyId, setLegacyId] = useState('')
  const [safety, setSafety] = useState(null)
  const [noMatch, setNoMatch] = useState(false)
  const [emptyMessage, setEmptyMessage] = useState('')
  const [answers, setAnswers] = useState({})
  const [result, setResult] = useState(null)
  const [checks, setChecks] = useState({})
  const [busy, setBusy] = useState(false)
  const autoStarted = useRef(false)

  useEffect(() => {
    let active = true
    request('/api/topics').then(data => { if (active) setTopicData(withoutTodoLabels(data)) }).catch(() => { if (active) setLoadError('Topics could not be loaded. Please try again in a moment.') })
    return () => { active = false }
  }, [])

  const topicMap = useMemo(() => Object.fromEntries((topicData?.topics || []).map(topic => [topic.id, topic])), [topicData])
  const activeTopic = topicMap[topicId]
  const activeLegacy = legacyScenarios[legacyId]
  const questions = flow === 'topic' ? (activeTopic?.questions || []) : (flow === 'legacy' ? (activeLegacy?.questions || []) : [])
  const currentIndex = questions.findIndex(question => !Object.hasOwn(answers, question.id))

  function reset({ keepProblem = true } = {}) {
    setFlow('')
    setTopicId('')
    setLegacyId('')
    setSafety(null)
    setNoMatch(false)
    setEmptyMessage('')
    setAnswers({})
    setResult(null)
    setChecks({})
    if (!keepProblem) setProblem('')
  }

  function startTopic(id, safetyContext = null) {
    reset()
    setTopicId(id)
    setSafety(safetyContext)
    setFlow('topic')
  }

  function startLegacy(id) {
    reset()
    setLegacyId(id)
    setFlow('legacy')
  }

  async function loadOtherDisputes(safetyContext = null) {
    reset()
    setSafety(safetyContext)
    setFlow('other-disputes')
    setBusy(true)
    try {
      const other = await request('/api/topic-guidance', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ topic_id: 'other-disputes', answers: {} }) })
      setResult(withoutTodoLabels(other))
    } catch {
      setResult(null)
      setLoadError('General guidance could not be loaded. Please try again in a moment.')
    } finally { setBusy(false) }
  }

  function startFromText(event) {
    event?.preventDefault()
    const cleaned = problem.trim()
    setEmptyMessage('')
    if (!cleaned) {
      setEmptyMessage('Write a few words, or choose one of the topics below.')
      return
    }
    setProblem(cleaned)
    const match = matchTopicText(cleaned, topicData?.topics || [])
    if (match.kind === 'safety') {
      setNoMatch(false)
      if (match.selfHarm) {
        reset()
        setSafety(match)
        setFlow('self-harm')
      } else if (topicMap[match.topicId]) {
        startTopic(match.topicId, match)
      } else {
        startTopic('women-safety', match)
      }
      return
    }
    if (match.kind === 'other-disputes') {
      void loadOtherDisputes()
      return
    }
    if (match.kind === 'legacy') {
      startLegacy(match.topicId)
      return
    }
    if (match.kind === 'topic' && topicMap[match.topicId]) {
      startTopic(match.topicId)
      return
    }
    setFlow('')
    setResult(null)
    setNoMatch(true)
  }

  useEffect(() => {
    if (!autoStarted.current && topicData && location.state?.problem?.trim()) {
      autoStarted.current = true
      startFromText()
    }
  }, [topicData, location.state])

  async function submitTopic() {
    setBusy(true)
    try {
      const response = await request('/api/topic-guidance', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ topic_id: topicId, answers }) })
      setResult(withoutTodoLabels(response))
      setChecks({})
    } catch {
      setLoadError('Guidance could not be prepared. Your description was not sent; please try again.')
    } finally { setBusy(false) }
  }

  function fallbackLegacy(id) {
    if (id === 'salary') return { category: 'Employment: Private Sector', explanation: 'Unpaid salary may relate to employment and wage rules. The applicable rules and process are not verified here; a lawyer or legal aid can confirm.', next_steps: ['Keep work and payment records you already have.', 'If safe, ask the employer in writing for the payment status.', 'Contact legal aid at 15100 to ask how to reach the District Legal Services Authority.'], documents: ['Work agreement or offer letter', 'Payslips or payment records', 'Messages about salary or work'], professional_help: 'Ask a lawyer or legal aid promptly if you received a notice, order or termination document with a date.' }
    if (id === 'product') return { category: 'Other common problems: Product or refund', explanation: 'A product or refund issue may relate to consumer processes. The applicable rules are not verified here; a lawyer or legal aid can confirm.', next_steps: ['Keep the receipt, order record, photos and warranty if available.', 'If safe, ask the seller in writing for the response or resolution.', 'Ask legal aid at 15100 how to find local legal help.'], documents: ['Invoice or order record', 'Photos and warranty papers', 'Messages with the seller'], professional_help: 'Ask a lawyer if you received a formal notice, face a significant loss, or are unsure what a document requests.' }
    return { category: 'Other common problems: Legal notice or legal aid', explanation: 'A notice may relate to a legal process. Its meaning and any dates need review; a lawyer or legal aid can confirm.', next_steps: ['Keep every page and the envelope or delivery details.', 'Note any dates without assuming what they mean.', 'Contact legal aid at 15100 or an advocate to review it.'], documents: ['The complete notice', 'Envelope or delivery record', 'Related letters and agreements'], professional_help: 'Seek help promptly if the notice includes a date, hearing or request you do not understand.' }
  }

  async function submitLegacy() {
    setBusy(true)
    try {
      const response = await request('/api/guidance', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ scenario: legacyId, answers }) })
      setResult(withoutTodoLabels(response))
    } catch { setResult(fallbackLegacy(legacyId)) }
    finally { setBusy(false) }
  }

  function chooseAnswer(questionId, option) {
    setAnswers(previous => ({ ...previous, [questionId]: option }))
  }

  const questionList = useMemo(() => (activeTopic?.questions || []).map(question => ({ ...question, options: question.options.includes('Skip') ? question.options : [...question.options, 'Skip'] })), [activeTopic])
  const visibleQuestions = flow === 'topic' ? questionList : questions
  const visibleCurrentIndex = visibleQuestions.findIndex(question => !Object.hasOwn(answers, question.id))

  return <main className="wrap subpage">
    <EmergencyBox safety={safety}/>
    {flow === 'self-harm' ? <section className="self-harm-support" role="status">
      <HeartHandshake size={27}/><h1>You deserve support.</h1>
      <p>If you might hurt yourself now, try to stay near a trusted adult or person and call 112 if there is immediate danger.</p>
      <p>You do not need to explain what happened here. You can tell someone you trust, such as a family member, teacher or another adult nearby.</p>
      <button className="button button-outline" onClick={() => reset({ keepProblem: false })}><RotateCcw size={16}/> Clear and start over</button>
    </section> : <>
      <PageIntro eyebrow="GUIDANCE" title="What do you need help with?">Describe the issue or choose a topic. Your description stays in this browser.</PageIntro>
      {!flow && !result && <section className="problem-entry">
        <form onSubmit={startFromText}><label htmlFor="problem-description">What is happening?</label><textarea id="problem-description" value={problem} onChange={event => { setProblem(event.target.value); setEmptyMessage('') }} placeholder="Try: “I need help with domestic violence” or “A child is being made to work.”" rows={4}/><button className="button button-green" type="submit">Get Guidance <ArrowRight size={16}/></button></form>
        {emptyMessage && <p className="empty-guidance-message" role="status">{emptyMessage}</p>}
        {noMatch && <p className="topic-match-message" role="status">I couldn't match that yet. Please choose the closest topic</p>}
        {loadError && <p className="error-message" role="alert">{loadError}</p>}
        <section className="topic-directory" aria-label="Choose a guidance topic">
          {topicData ? topicData.groups.map(group => <section className="topic-group" key={group.id}><h2>{group.title}</h2><div className="topic-card-grid">{group.topic_ids.map(id => {
            const topic = topicMap[id]
            if (!topic) return null
            return <article className="topic-choice-card" key={id}><button className="topic-card-main" onClick={() => startTopic(id)}><span className="topic-card-icon"><MessageCircle size={20}/></span><b>{topic.title}</b><p>{topic.short_description}</p><span className="small-link">Choose this topic <ArrowRight size={14}/></span></button>{id === 'employment-private' && <button className="topic-card-extra" onClick={() => startLegacy('salary')}>Unpaid salary quick flow</button>}</article>
          })}</div></section>) : <p>{loadError || 'Loading topics…'}</p>}
        </section>
        <section className="other-problems"><h2>Other common problems</h2><div className="topic-card-grid"><article className="topic-choice-card"><button className="topic-card-main" onClick={() => startLegacy('product')}><b>Product or refund</b><p>Use the existing guided questions for a product or service issue.</p><span className="small-link">Start this flow <ArrowRight size={14}/></span></button></article><article className="topic-choice-card"><button className="topic-card-main" onClick={() => startLegacy('aid')}><b>Legal notice</b><p>Use the existing guided questions to prepare for legal aid or a notice review.</p><span className="small-link">Start this flow <ArrowRight size={14}/></span></button></article><article className="topic-choice-card"><button className="topic-card-main" onClick={() => void loadOtherDisputes()}><b>Other disputes</b><p>General steps for a landlord, rent, deposit or another dispute.</p><span className="small-link">Show general steps <ArrowRight size={14}/></span></button></article></div></section>
      </section>}

      {(flow === 'topic' || flow === 'legacy') && !result && <div className="navigator-layout"><section className="navigator-main chat-flow"><button className="back-link back-button" onClick={() => reset()}><ArrowLeft size={15}/> Back to topics</button>
        {safety ? <div className="safety-flow-note"><b>You do not need to describe what happened.</b><p>These optional questions do not ask for names or incident details. Choose Skip whenever you prefer.</p></div> : <div className="chat-message user-message"><b>Your description (kept in this browser)</b><p>{problem}</p></div>}
        <div className="chat-transcript">{visibleQuestions.slice(0, visibleCurrentIndex < 0 ? visibleQuestions.length : visibleCurrentIndex + 1).map((question, index) => <div className="chat-turn" key={question.id}><div className="chat-message assistant-message"><b>Question {index + 1} of {visibleQuestions.length}</b><p>{question.prompt || question.label}</p></div>{Object.hasOwn(answers, question.id) && <div className="chat-message user-answer">{answers[question.id]}</div>}{index === visibleCurrentIndex && <div className="answer-options chat-options">{question.options.map(option => <button key={option} onClick={() => chooseAnswer(question.id, option)}>{option}<ArrowRight size={14}/></button>)}</div>}</div>)}</div>
        {visibleCurrentIndex < 0 && <button className="button button-green navigator-submit" disabled={busy} onClick={flow === 'topic' ? submitTopic : submitLegacy}>{busy ? 'Preparing your guidance…' : 'Get my guidance'} <ArrowRight size={16}/></button>}
        {loadError && <p className="error-message" role="alert">{loadError}</p>}
      </section><aside className="navigator-aside"><div className="aside-card"><MessageCircle size={20}/><h3>Your answers guide these next steps</h3><p>The typed description stays in this browser. Only the selected topic and answer choices are sent to prepare guidance.</p></div></aside></div>}

      {(flow === 'other-disputes' || result) && result && <div className="navigator-layout"><section className="navigator-main"><button className="back-link back-button" onClick={() => reset()}><ArrowLeft size={15}/> Back to topics</button>{result.topic_id ? <TopicGuidance result={result} checks={checks} setChecks={setChecks}/> : <LegacyGuidance result={result} problem={problem}/>}</section><aside className="navigator-aside"><div className="aside-card soft"><b>Need a fresh start?</b><p>Choose another topic whenever you are ready.</p><button className="inline-button" onClick={() => reset({ keepProblem: false })}><RotateCcw size={15}/> Start again</button></div></aside></div>}
      {busy && flow === 'other-disputes' && <p className="loading-guidance" role="status">Preparing general steps…</p>}
      <div className="navigator-disclaimer"><Disclaimer/></div>
      {!result && flow !== 'topic' && flow !== 'legacy' && <div className="prepare-prompt"><span>Next step</span><h3>Would you like to prepare for a conversation with a lawyer?</h3><p>Organise your situation into a factual summary and useful questions.</p><Link to="/prepare" className="button button-outline">Prepare for legal help <ArrowRight size={16}/></Link></div>}
    </>}
  </main>
}
