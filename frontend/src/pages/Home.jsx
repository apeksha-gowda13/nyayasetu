import { Link, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { ArrowRight, ArrowUpRight, BriefcaseBusiness, ShoppingBag, Heart, Baby, Accessibility, Landmark, FileText, MessageCircle, Check, Scale, HandHeart } from 'lucide-react'
import { categories } from '../data/categories'
import { Disclaimer } from '../components/Layout'
import { Eyebrow } from '../components/Shared'

const iconMap = { BriefcaseBusiness, ShoppingBag, Heart, Baby, Accessibility, Landmark }

export default function Home() {
  const [problem, setProblem] = useState('')
  const navigate = useNavigate()

  function getGuidance(event) {
    event.preventDefault()
    if (problem.trim()) navigate('/navigator', { state: { problem: problem.trim() } })
  }

  return <>
    <section className="hero">
      <div className="wrap hero-grid">
        <div className="hero-copy">
          <Eyebrow>LEGAL HELP, MADE CLEAR</Eyebrow>
          <h1>Know your rights.<br/><em>Choose your next step.</em></h1>
          <p>Plain-language legal information for everyday problems.</p>
          <form className="hero-problem-form" onSubmit={getGuidance}>
            <label htmlFor="hero-problem">Describe your problem</label>
            <textarea id="hero-problem" value={problem} onChange={event => setProblem(event.target.value)} placeholder="Try: “I need help with domestic violence” or “A child is being made to work.”" rows={3}/>
            <button type="submit" className="button button-green" disabled={!problem.trim()}>Get guidance <ArrowRight size={17}/></button>
          </form>
          <div className="hero-actions"><Link className="text-link" to="/rights">Browse rights guides <ArrowUpRight size={16}/></Link></div>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="art-orbit orbit-one"/><div className="art-orbit orbit-two"/><div className="art-sun"/>
          <div className="art-card"><span className="art-icon"><Scale size={25}/></span><span className="art-card-lines"><i/><i/><i/></span><span className="art-check"><Check size={14}/></span></div>
          <div className="art-leaf leaf-a"/><div className="art-leaf leaf-b"/><div className="art-dot dot-a"/><div className="art-dot dot-b"/>
        </div>
      </div>
    </section>

    <section className="quick-panel wrap" aria-label="Start here">
      <div className="quick-label"><div><b>Start here</b></div></div>
      <Link to="/navigator"><MessageCircle/><span><b>Understand a problem</b></span><ArrowRight className="quick-arrow"/></Link>
      <Link to="/documents"><FileText/><span><b>Explain a document</b></span><ArrowRight className="quick-arrow"/></Link>
      <Link to="/help"><HandHeart/><span><b>Find legal help</b></span><ArrowRight className="quick-arrow"/></Link>
    </section>

    <section className="section wrap rights-preview">
      <div className="section-head">
        <div><Eyebrow>RIGHTS GUIDES</Eyebrow><h2>Clear answers for everyday questions.</h2></div>
        <p>Browse plain-language guides and check their official sources.</p>
      </div>
      <div className="category-grid">{categories.map(category => {
        const Icon = iconMap[category.icon]
        return <Link key={category.id} to={`/rights/${category.id}`} className="category-card">
          <span className={`category-icon ${category.color}`}><Icon size={20}/></span>
          <span className="card-arrow"><ArrowUpRight size={16}/></span>
          <h3>{category.title}</h3><p>{category.description}</p>
        </Link>
      })}</div>
    </section>

    <section className="wrap"><Disclaimer/></section>
  </>
}
