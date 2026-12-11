import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import './index.css'
import { initCloudCmsSync } from './utils/cloudSync'

// Handle Vite dynamic import (chunk) errors on new deployments safely without infinite loop
window.addEventListener('vite:preloadError', (event: any) => {
  const reloadKey = 'leniva_last_preload_reload'
  const lastReload = Number(sessionStorage.getItem(reloadKey) || 0)
  const now = Date.now()
  if (now - lastReload > 10000) {
    sessionStorage.setItem(reloadKey, String(now))
    console.warn('Vite chunk preload error detected after new deployment, refreshing once...', event)
    window.location.reload()
  } else {
    console.error('Repeated Vite preload error, preventing reload loop:', event)
  }
})

const rootElement = document.getElementById('root')!

const mountApp = () => {
  ReactDOM.createRoot(rootElement).render(
    <React.StrictMode>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </React.StrictMode>,
  )
}

// 1. If this browser already has a synced CMS snapshot, mount immediately (0ms) and sync in background.
// 2. If this is a brand-new domain/visitor with empty localStorage, wait up to 4s for PostgreSQL CMS state first
//    so the live Admin-published design renders statically on the very first paint without flashing defaults.
if (typeof window !== 'undefined') {
  const hasLocalCmsSnapshot = Boolean(window.localStorage.getItem('leniva_cms_updated_at_v1'))
  if (hasLocalCmsSnapshot) {
    mountApp()
    initCloudCmsSync({ timeoutMs: 4000 }).catch(err => {
      console.warn('Cloud CMS background sync non-fatal warning:', err)
    })
  } else {
    initCloudCmsSync({ timeoutMs: 4000 })
      .catch(err => {
        console.warn('Cloud CMS initial sync non-fatal warning:', err)
      })
      .finally(() => {
        mountApp()
      })
  }
} else {
  mountApp()
}


