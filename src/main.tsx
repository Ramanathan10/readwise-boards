import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { loadLook, saveLook } from './appearance'
import './style.css'

// Applies the saved theme to the phone's status bar too.
saveLook(loadLook())

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
