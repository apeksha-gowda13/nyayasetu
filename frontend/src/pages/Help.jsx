import { useState } from 'react'
import { MapPin, Info } from 'lucide-react'
import { PageIntro, ResourceLink } from '../components/Shared'

// TODO: verify against the official KSLSA directory.
const districts=['Bagalkot','Ballari','Belagavi','Bengaluru Rural','Bengaluru Urban','Bidar','Chamarajanagar','Chikkaballapur','Chikkamagaluru','Chitradurga','Dakshina Kannada','Davanagere','Dharwad','Gadag','Hassan','Haveri','Kalaburagi','Kodagu','Kolar','Koppal','Mandya','Mysuru','Raichur','Ramanagara','Shivamogga','Tumakuru','Udupi','Uttara Kannada','Vijayapura','Vijayanagara','Yadgir']

export default function Help(){
  const [district,setDistrict]=useState('')
  return <main className="wrap subpage">
    <PageIntro eyebrow="FIND LEGAL HELP" title="A real person can help you move forward.">Legal Services Authorities provide free legal services to people eligible under the law. Get started with official resources below.</PageIntro>
    <div className="aid-banner"><span><Info size={20}/></span><div><b>Eligibility depends on the law and your circumstances.</b><p>Ask the authority directly about eligibility and the application process. NyayaSetu cannot confirm whether an individual qualifies.</p></div></div>
    <section className="panel location-panel"><div><span className="location-icon"><MapPin size={19}/></span><h2>Karnataka</h2><p>Select your district to find its District Legal Services Authority information.</p></div><div className="location-controls"><label htmlFor="district-select">District<select id="district-select" value={district} onChange={e=>setDistrict(e.target.value)}><option value="">Select a district</option>{districts.map(d=><option key={d}>{d}</option>)}</select></label></div></section>
    <p className="review-note">TODO: verify against the official KSLSA directory. The district list may need updating.</p>
    <div className="help-grid"><section className="panel official-card"><span className="official-seal">KSLSA</span><div className="eyebrow">STATE AUTHORITY · KARNATAKA</div><h2>Karnataka State Legal Services Authority</h2><p>The state authority can direct you to the appropriate district or taluka authority.</p><ResourceLink sourceId="kslsaHome">Visit official KSLSA website</ResourceLink></section><section className="panel official-card"><span className="official-seal national">IN</span><div className="eyebrow">NATIONAL AUTHORITY</div><h2>National Legal Services Authority</h2><p>Learn how legal aid works, who may be eligible and how to contact a Legal Services Institution.</p><ResourceLink sourceId="nalsaFaq">Read official legal aid FAQs</ResourceLink></section></div>
    {district&&<section className="district-result panel"><div><MapPin size={18}/><div><b>{district} District Legal Services Authority</b><p>Contact details not verified yet. Please use the official directory.</p></div></div><ResourceLink sourceId="kslsaDirectory">Open official Karnataka DLSA directory</ResourceLink></section>}
  </main>
}
