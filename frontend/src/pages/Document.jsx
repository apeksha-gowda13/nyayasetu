import { useState } from 'react'
import { FileText, Upload, X, LoaderCircle, Clipboard, Check } from 'lucide-react'
import { PageIntro } from '../components/Shared'
import { Disclaimer } from '../components/Layout'
import { request } from '../services/api'

export default function Document(){
  const [file,setFile]=useState(null)
  const [text,setText]=useState('')
  const [result,setResult]=useState(null)
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const [copied,setCopied]=useState(false)

  async function explain(){
    setError('')
    setBusy(true)
    try{
      let payload
      if(file){
        const form=new FormData()
        form.append('file',file)
        payload=await request('/api/documents/explain',{method:'POST',body:form})
      }else{
        payload=await request('/api/documents/explain-text',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text})})
      }
      setResult(payload)
    }catch(e){
      setError(e.message||'Could not process this document. Please try again.')
    }finally{
      setBusy(false)
    }
  }

  async function choose(selected){
    setResult(null)
    setError('')
    if(selected&&selected.size>8*1024*1024){
      setError('This file is larger than 8 MB. Please choose a smaller PDF.')
      return
    }
    setFile(selected||null)
  }

  async function copy(){
    const parts=[result.summary,'Important dates:',...result.important_dates,'Money mentioned:',...(result.money_mentioned||[]),'What the document asks you to do:',...result.requested_actions,'Terms:',...result.terms,'Questions for a lawyer:',...result.questions_for_lawyer]
    await navigator.clipboard.writeText(parts.join('\n'))
    setCopied(true)
    setTimeout(()=>setCopied(false),1800)
  }

  return <main className="wrap subpage">
    <PageIntro eyebrow="EXPLAIN MY DOCUMENT" title="Make legal language easier to follow.">Paste text or add a PDF. We’ll help identify the main points, dates and questions to consider.</PageIntro>
    <div className="document-layout">
      <section className="document-input panel">
        <h2>Share a document</h2><p>We process the text to create a plain-language explanation. Your document is not saved.</p>
        <div className="drop-zone">{file?<div className="file-pill"><FileText size={19}/><span><b>{file.name}</b><small>{(file.size/1024/1024).toFixed(2)} MB · PDF</small></span><button onClick={()=>choose(null)} aria-label="Remove file"><X size={17}/></button></div>:<label className="upload-label"><input type="file" accept="application/pdf,.pdf" onChange={e=>choose(e.target.files?.[0])}/><span className="upload-icon"><Upload size={21}/></span><b>Drop a PDF here or <u>browse files</u></b><small>PDF only · Maximum file size 8 MB</small></label>}</div>
        <div className="or-divider"><span>OR PASTE TEXT</span></div>
        <textarea className="document-textarea" value={text} onChange={e=>{setText(e.target.value);setFile(null);setResult(null)}} placeholder="Paste the text you want explained…" maxLength={30000}/>
        <div className="char-count">{text.length.toLocaleString()} / 30,000 characters</div>
        {error&&<p className="error-message">{error}</p>}
        <button disabled={busy||(!file&&!text.trim())} className="button button-green explain-button" onClick={explain}>{busy?<><LoaderCircle className="spin" size={17}/> Reading your document…</>:<><FileText size={17}/> Explain this document</>}</button>
        <div className="privacy-note"><span>🔒</span>Processed in memory. We don’t keep a copy. If Gemini is enabled, extracted text (up to 12,000 characters) is sent to Google for explanation.</div>
      </section>
      <section className="document-result panel">{!result?<div className="empty-result"><span><FileText size={26}/></span><h3>Your explanation will appear here</h3><p>We’ll summarise the main purpose, identify dates and requests, and suggest questions you might ask a lawyer.</p><ul><li>Plain-language summary</li><li>Dates and requested actions</li><li>Terms to clarify</li><li>Five questions for an advocate</li></ul></div>:<>
        <div className="result-head"><div><span className="eyebrow">PLAIN-LANGUAGE OVERVIEW</span><h2>Document explanation</h2>{result.ai_generated&&<span className="ai-explanation-label">AI-generated explanation, not verified legal advice</span>}</div><button className="copy-button" onClick={copy}>{copied?<Check size={15}/>:<Clipboard size={15}/>} {copied?'Copied':'Copy explanation'}</button></div>
        <div className="explain-section"><h3>In simple terms</h3><p>{result.summary}</p></div>
        <div className="explain-section"><h3>Important dates</h3><ul>{result.important_dates.map((item,i)=><li key={i}>{item}</li>)}</ul></div>
        <div className="explain-section"><h3>Money mentioned</h3><ul>{(result.money_mentioned||[]).map((item,i)=><li key={i}>{item}</li>)}</ul>{!(result.money_mentioned||[]).length&&<p>No money-related sentence was identified.</p>}</div>
        <div className="explain-section"><h3>What the document asks you to do</h3><ul>{result.requested_actions.map((item,i)=><li key={i}>{item}</li>)}</ul></div>
        <div className="explain-section"><h3>Unfamiliar terms</h3><ul>{result.terms.map((item,i)=><li key={i}>{item}</li>)}</ul></div>
        <div className="explain-section question-section"><h3>Five questions you could ask a lawyer</h3><ol>{result.questions_for_lawyer.map((item,i)=><li key={i}>{item}</li>)}</ol></div>
        <p className="result-caveat">{result.disclaimer}</p>
        {import.meta.env.DEV&&result.debug_error&&<pre className="ai-debug-error">{result.debug_error}</pre>}
      </>}</section>
    </div>
    <div className="document-privacy"><div><b>Keep sensitive information safe</b><p>Consider removing identity numbers, bank details and other personal information before sharing text.</p></div><b>Never upload a document you do not have permission to share.</b></div>
    <div className="navigator-disclaimer"><Disclaimer/></div>
  </main>
}
