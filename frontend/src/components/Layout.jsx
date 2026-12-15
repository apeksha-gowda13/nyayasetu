import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { Scale, Menu, X, ChevronDown } from 'lucide-react'
import sources from '../data/sources.json'

const links = [['/','Home'], ['/navigator','Guidance'], ['/documents','Documents'], ['/rights','Rights'], ['/help','Legal help']]
export function Header() {
  const [open, setOpen] = useState(false)
  return <header className="header"><div className="nav wrap"><Link to="/" className="brand"><span className="brand-mark"><Scale size={19}/></span><span>Nyaya<span className="brand-light">Setu</span><small>LEGAL CLARITY FOR EVERYONE</small></span></Link><button className="mobile-menu" onClick={()=>setOpen(!open)} aria-label="Toggle navigation">{open?<X/>:<Menu/>}</button><nav className={open?'nav-links open':'nav-links'}>{links.map(([to,label])=><NavLink key={to} to={to} end={to==='/'} onClick={()=>setOpen(false)}>{label}</NavLink>)}<button className="language">EN <ChevronDown size={14}/></button></nav></div></header>
}
export function Footer(){return <footer className="footer"><div className="wrap footer-grid"><div><Link to="/" className="brand footer-brand"><span className="brand-mark"><Scale size={19}/></span><span>Nyaya<span className="brand-light">Setu</span><small>LEGAL CLARITY FOR EVERYONE</small></span></Link><p>Plain-language legal information.</p></div><div><b>Explore</b><Link to="/rights">Rights guides</Link><Link to="/navigator">Guidance</Link><Link to="/help">Legal help</Link></div><div><b>Important</b><a href="#disclaimer">Disclaimer</a><a href="#privacy">Privacy</a><a href={sources.indiaCodeHome.url} target="_blank" rel="noreferrer">Official sources ↗</a></div></div><div className="wrap footer-bottom">© 2026 NyayaSetu </div></footer>}
export function Disclaimer(){return <div className="disclaimer" id="disclaimer"><span>ⓘ</span><div><b>Legal information, not legal advice</b><p id="privacy">NyayaSetu provides general information to support your understanding. It is not a substitute for advice from a qualified advocate. Laws and procedures can change; check official sources and seek professional help for your situation. Uploaded documents are processed in memory and are not saved by this MVP.</p></div></div>}
