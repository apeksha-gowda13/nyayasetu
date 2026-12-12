import { Routes, Route } from 'react-router-dom'
import { Header, Footer } from './components/Layout'
import Home from './pages/Home'
import Rights from './pages/Rights'
import Navigator from './pages/Navigator'
import Document from './pages/Document'
import Prepare from './pages/Prepare'
import Help from './pages/Help'
function NotFound(){return <main className="wrap subpage"><h1>Page not found</h1><p>This page may have moved.</p><a className="button button-green" href="/">Go home</a></main>}
export default function App(){return <><Header/><Routes><Route path="/" element={<Home/>}/><Route path="/rights" element={<Rights/>}/><Route path="/rights/:category" element={<Rights/>}/><Route path="/navigator" element={<Navigator/>}/><Route path="/documents" element={<Document/>}/><Route path="/prepare" element={<Prepare/>}/><Route path="/help" element={<Help/>}/><Route path="*" element={<NotFound/>}/></Routes><Footer/></>}
