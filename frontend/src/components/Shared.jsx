import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import sources from '../data/sources.json'
export function Eyebrow({children}){return <div className="eyebrow"><span/>{children}</div>}
export function PageIntro({eyebrow,title,children}){return <div className="page-intro"><Eyebrow>{eyebrow}</Eyebrow><h1>{title}</h1><p>{children}</p></div>}
export function ResourceLink({sourceId,children}){const entry=sources[sourceId],source=entry.url?entry:sources[entry.sourceId];return <a className="resource-link" href={source.url} target="_blank" rel="noopener noreferrer">{entry.linkText||children}<ArrowUpRight size={15}/></a>}
export function CTA({title,body,link,label}){return <div className="cta"><div><h3>{title}</h3><p>{body}</p></div><Link className="button button-white" to={link}>{label}<ArrowUpRight size={16}/></Link></div>}
