import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
export function Eyebrow({children}){return <div className="eyebrow"><span/>{children}</div>}
export function PageIntro({eyebrow,title,children}){return <div className="page-intro"><Eyebrow>{eyebrow}</Eyebrow><h1>{title}</h1><p>{children}</p></div>}
export function ResourceLink({href,children}){return <a className="resource-link" href={href} target="_blank" rel="noreferrer">{children}<ArrowUpRight size={15}/></a>}
export function CTA({title,body,link,label}){return <div className="cta"><div><h3>{title}</h3><p>{body}</p></div><Link className="button button-white" to={link}>{label}<ArrowUpRight size={16}/></Link></div>}
