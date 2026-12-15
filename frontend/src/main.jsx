import React from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.jsx'
import sources from './data/sources.json'
import './styles.css'

const fontStylesheet = document.createElement('link')
fontStylesheet.rel = 'stylesheet'
fontStylesheet.href = sources.googleFonts.url
document.head.append(fontStylesheet)

createRoot(document.getElementById('root')).render(<BrowserRouter><App /></BrowserRouter>)
