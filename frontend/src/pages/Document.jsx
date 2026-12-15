import { useState } from 'react'
import { FileText, Upload, X, LoaderCircle, Clipboard, Check, RotateCcw } from 'lucide-react'
import { PageIntro } from '../components/Shared'
import { Disclaimer } from '../components/Layout'
import { request } from '../services/api'

function formatExplanation(result) {
  const sections = [
    ['In simple terms', [result.summary]],
    ['Important dates', (result.important_dates || []).map(item => `${item.date} — ${item.label}`)],
    ['Money mentioned', (result.money_items || []).map(item => `${item.amount}: ${item.relates_to}`)],
    ['What the document asks you to do', result.actions_required || []],
    ['What may happen if you do not comply', result.consequences_if_not_complied || []],
    ['Unfamiliar terms', (result.unfamiliar_terms || []).map(item => `${item.term}: ${item.definition}${item.definition_source === 'AI-generated definition' ? ' (AI-generated definition)' : ''}`)],
    ['Questions for a lawyer', result.questions_for_lawyer || []],
    ['Things that are unclear in the document', result.uncertainties || []],
  ]
  return sections.map(([title, lines]) => `${title}\n${lines.length ? lines.map(line => `• ${line}`).join('\n') : 'No item was identified in this section.'}`).join('\n\n')
}

export default function Document() {
  const [file, setFile] = useState(null)
  const [text, setText] = useState('')
  const [result, setResult] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)

  async function explain() {
    setError('')
    setResult(null)
    setBusy(true)
    try {
      let payload
      if (file) {
        payload = await request('/api/documents/explain', {
          method: 'POST',
          headers: { 'Content-Type': 'application/pdf', 'X-Filename': encodeURIComponent(file.name) },
          body: file,
        })
      } else {
        payload = await request('/api/documents/explain-text', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text }),
        })
      }
      setResult(payload)
    } catch (requestError) {
      setError(requestError.message || 'The document could not be processed. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  function choose(selected) {
    setResult(null)
    setError('')
    if (selected && !selected.name.toLowerCase().endsWith('.pdf')) {
      setFile(null)
      setError('Choose a PDF file. Other file types are not supported.')
      return
    }
    setFile(selected || null)
    if (selected) setText('')
  }

  function clearAndStartOver() {
    setFile(null)
    setText('')
    setResult(null)
    setError('')
    setCopied(false)
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(formatExplanation(result))
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      setError('Copy is unavailable in this browser. You can select and copy the explanation text.')
    }
  }

  return <main className="wrap subpage">
    <PageIntro eyebrow="EXPLAIN MY DOCUMENT" title="Make legal language easier to follow.">Paste text or add a PDF. We will help identify the main points, dates and questions to consider.</PageIntro>
    <div className="document-layout">
      <section className="document-input panel" aria-labelledby="document-input-title">
        <h2 id="document-input-title">Share a document</h2>
        <p>Paste text or choose a text-based PDF. Scanned-image OCR is not supported.</p>
        <div className="drop-zone">
          {file ? <div className="file-pill"><FileText size={19}/><span><b>{file.name}</b><small>{(file.size / 1024 / 1024).toFixed(2)} MB · PDF</small></span><button type="button" onClick={() => choose(null)} aria-label="Remove selected PDF"><X size={17}/></button></div> : <label className="upload-label"><input type="file" accept="application/pdf,.pdf" onChange={event => choose(event.target.files?.[0])}/><span className="upload-icon"><Upload size={21}/></span><b>Choose a PDF file</b><small>PDF only · Size limit is set by the server</small></label>}
        </div>
        <div className="or-divider"><span>OR PASTE TEXT</span></div>
        <label className="visually-hidden" htmlFor="document-text">Document text</label>
        <textarea id="document-text" className="document-textarea" value={text} onChange={event => { setText(event.target.value); setFile(null); setResult(null) }} placeholder="Paste the text you want explained…" maxLength={30000} aria-describedby="document-text-limit"/>
        <div className="char-count" id="document-text-limit">{text.length.toLocaleString()} / 30,000 characters. Text beyond this limit is not included.</div>
        {error && <p className="error-message" role="alert">{error}</p>}
        <div className="document-actions">
          <button type="button" disabled={busy || (!file && !text.trim())} className="button button-green explain-button" onClick={explain}>
            {busy ? <><LoaderCircle className="spin" size={19} aria-hidden="true"/> Explaining…</> : <><FileText size={18}/> Get explanation</>}
          </button>
          <button type="button" disabled={busy || (!file && !text && !result && !error)} className="button button-outline clear-button" onClick={clearAndStartOver}><RotateCcw size={18}/> Clear and start over</button>
        </div>
        <p className="privacy-note">Your document is processed to generate this explanation and is not stored by NyayaSetu. If Gemini is enabled, up to 12,000 extracted characters are sent to Google for explanation.</p>
      </section>

      <section className="document-result panel" aria-labelledby="document-result-title" aria-live="polite" aria-busy={busy}>
        {!result ? <div className="empty-result"><span><FileText size={28}/></span><h2 id="document-result-title">{busy ? 'Reading your document' : 'Your explanation will appear here'}</h2><p>{busy ? 'Please wait while the document is processed.' : 'The explanation will separate dates, money, requests, possible consequences and unclear details.'}</p>{busy && <div className="loading-indicator"><LoaderCircle className="spin" size={28}/><span>Working…</span></div>}</div> : <>
          <div className="result-head"><div><span className="eyebrow">PLAIN-LANGUAGE OVERVIEW</span><h2 id="document-result-title">Document explanation</h2><span className={result.ai_generated ? 'ai-explanation-label' : 'rule-explanation-label'}>{result.ai_generated ? 'AI-generated explanation, not verified legal advice' : 'Rule-based explanation (AI unavailable)'}</span></div><button type="button" className="copy-button" onClick={copy}>{copied ? <Check size={18}/> : <Clipboard size={18}/>} {copied ? 'Copied' : 'Copy explanation'}</button></div>
          {result.document_truncated && <p className="truncation-note" role="status">Only part of the extracted text was included because of the text limit. Check the full document yourself.</p>}
          <div className="explain-section"><h3>In simple terms</h3><p>{result.summary}</p></div>
          <div className="explain-section"><h3>Important dates</h3>{result.important_dates?.length ? <ul>{result.important_dates.map((item, index) => <li key={`${item.date}-${index}`}><b>{item.date}</b> — {item.label}</li>)}</ul> : <p>No clear date was identified in the text.</p>}</div>
          <div className="explain-section"><h3>Money mentioned</h3>{result.money_items?.length ? <ul>{result.money_items.map((item, index) => <li key={`${item.amount}-${index}`}><b>{item.amount}</b> — {item.relates_to}</li>)}</ul> : <p>No money-related amount or phrase was identified in the text.</p>}</div>
          <div className="explain-section"><h3>What the document asks you to do</h3>{result.actions_required?.length ? <ul>{result.actions_required.map((item, index) => <li key={index}>{item}</li>)}</ul> : <p>No clear action for the reader was identified in the text.</p>}</div>
          <div className="explain-section"><h3>What may happen if you do not comply</h3>{result.consequences_if_not_complied?.length ? <ul>{result.consequences_if_not_complied.map((item, index) => <li key={index}>{item}</li>)}</ul> : <p>No consequence was identified in the text.</p>}</div>
          <div className="explain-section"><h3>Unfamiliar terms</h3>{result.unfamiliar_terms?.length ? <ul>{result.unfamiliar_terms.map((item, index) => <li key={`${item.term}-${index}`}><b>{item.term}:</b> {item.definition}{item.definition_source === 'AI-generated definition' && <small className="definition-source">AI-generated definition</small>}</li>)}</ul> : <p>No term with a definition was identified in the text.</p>}</div>
          <div className="explain-section question-section"><h3>Questions for a lawyer</h3>{result.questions_for_lawyer?.length ? <ol>{result.questions_for_lawyer.map((item, index) => <li key={index}>{item}</li>)}</ol> : <p>No questions were generated. Please review the document with a lawyer.</p>}</div>
          <div className="explain-section"><h3>Things that are unclear in the document</h3>{result.uncertainties?.length ? <ul>{result.uncertainties.map((item, index) => <li key={index}>{item}</li>)}</ul> : <p>No specific uncertainty was identified automatically. Check the original document for missing context.</p>}</div>
          <p className="result-caveat">{result.disclaimer}</p>
          {import.meta.env.DEV && result.debug_error && <pre className="ai-debug-error">{result.debug_error}</pre>}
        </>}
      </section>
    </div>
    <div className="document-privacy"><div><b>Keep sensitive information safe</b><p>Consider removing identity numbers, bank details and other personal information before sharing text.</p></div><b>Only share a document you have permission to share.</b></div>
    <div className="navigator-disclaimer"><Disclaimer/></div>
  </main>
}
