import { useEffect, useState } from 'react'
import { MapPin, Info } from 'lucide-react'
import { PageIntro, ResourceLink } from '../components/Shared'
import { request } from '../services/api'

// TODO: verify the district list and any future contact details against the official KSLSA directory.
const districts = ['Bagalkot', 'Ballari', 'Belagavi', 'Bengaluru Rural', 'Bengaluru Urban', 'Bidar', 'Chamarajanagar', 'Chikkaballapur', 'Chikkamagaluru', 'Chitradurga', 'Dakshina Kannada', 'Davanagere', 'Dharwad', 'Gadag', 'Hassan', 'Haveri', 'Kalaburagi', 'Kodagu', 'Kolar', 'Koppal', 'Mandya', 'Mysuru', 'Raichur', 'Ramanagara', 'Shivamogga', 'Tumakuru', 'Udupi', 'Uttara Kannada', 'Vijayapura', 'Vijayanagara', 'Yadgir']
const whatToBring = ['ID', 'Any income proof', 'Documents about the problem']

export default function Help() {
  const [district, setDistrict] = useState('')
  const [districtContacts, setDistrictContacts] = useState([])
  const [checklist, setChecklist] = useState({})

  useEffect(() => {
    let active = true
    request('/api/dlsa-contacts')
      .then(data => { if (active) setDistrictContacts(data.districts || []) })
      .catch(() => { if (active) setDistrictContacts([]) })
    return () => { active = false }
  }, [])

  const selectedContact = districtContacts.find(contact => contact.district === district)
  const verifiedContact = selectedContact?.verified === true ? selectedContact : null

  function selectDistrict(event) {
    setDistrict(event.target.value)
    setChecklist({})
  }

  return <main className="wrap subpage">
    <PageIntro eyebrow="FIND LEGAL HELP" title="Find legal aid in Karnataka.">Select your district for office guidance and a short checklist.</PageIntro>
    <div className="aid-banner"><span><Info size={20}/></span><div><b>Eligibility depends on your circumstances.</b><p>Ask the authority to confirm.</p></div></div>
    <section className="panel location-panel">
      <div><span className="location-icon"><MapPin size={19}/></span><h2>Karnataka</h2></div>
      <div className="location-controls"><label htmlFor="district-select">District<select id="district-select" value={district} onChange={selectDistrict}><option value="">Select a district</option>{districts.map(name => <option key={name} value={name}>{name}</option>)}</select></label></div>
    </section>

    {!district && <p className="district-prompt" role="status">Select a district to see where to go for free legal aid.</p>}
    {district && <section className="district-result-card panel" aria-live="polite">
      <div className="district-card-heading"><MapPin size={21}/><h2>{district} District Legal Services Authority (DLSA)</h2></div>
      <div className="district-card-section"><h3>Where to go in person</h3><p>the DLSA office or the Front Office at the district court complex</p></div>
      <div className="district-card-section"><h3>Call for legal aid</h3><p>NALSA helpline: <a href="tel:15100">15100</a></p></div>
      <div className="district-card-section"><h3>Official Karnataka directory</h3><ResourceLink sourceId="kslsaOfficialDirectory">Open the KSLSA directory of District Legal Services Authorities</ResourceLink></div>
      <div className="district-card-section"><h3>What to bring</h3><ul className="dlsa-checklist">{whatToBring.map((item, index) => <li key={item}><label><input type="checkbox" checked={Boolean(checklist[index])} onChange={event => setChecklist(previous => ({ ...previous, [index]: event.target.checked }))}/><span>{item}</span></label></li>)}</ul></div>
      {verifiedContact ? <section className="district-verified-contact"><h3>Verified district contact</h3>{verifiedContact.address && <p>{verifiedContact.address}</p>}{verifiedContact.phone && <p><a href={`tel:${verifiedContact.phone}`}>{verifiedContact.phone}</a></p>}{verifiedContact.email && <p><a href={`mailto:${verifiedContact.email}`}>{verifiedContact.email}</a></p>}</section> : <p className="district-unverified">District contact details are not verified yet. Please use the official directory.</p>}
    </section>}

    <div className="help-grid"><section className="panel official-card"><span className="official-seal">KSLSA</span><div className="eyebrow">KARNATAKA</div><h2>Karnataka State Legal Services Authority</h2><ResourceLink sourceId="kslsaHome">KSLSA website</ResourceLink></section><section className="panel official-card"><span className="official-seal national">IN</span><div className="eyebrow">INDIA</div><h2>National Legal Services Authority</h2><ResourceLink sourceId="nalsaFaq">Legal aid FAQs</ResourceLink></section></div>
  </main>
}
