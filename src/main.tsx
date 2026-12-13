import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { registerSW } from 'virtual:pwa-register'

// új verzió esetén azonnal frissít, hogy ne a régi gyorsítótárazott app fusson
registerSW({ immediate: true, onNeedRefresh() { location.reload() } })

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
