import { useEffect, useState } from 'react'
import Bibliography from './Bibliography'
import Presentation from './presentation/Presentation'

const YEAR = new Date().getFullYear()

// The site is the clickable presentation plus its bibliography. The 3D/2D box diagram is kept in
// DiagramApp.tsx but no longer shown.

// Hash routing (#bibliography) so refreshes work on GitHub Pages without a 404 fallback.
function useHash() {
  const [hash, setHash] = useState(() => window.location.hash)
  useEffect(() => {
    const onChange = () => setHash(window.location.hash)
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])
  return hash
}

function App() {
  const showBibliography = useHash() === '#bibliography'

  useEffect(() => {
    document.title = showBibliography ? 'Corrugated Bibliography' : 'Corrugated Metabolism'
    window.scrollTo(0, 0)
  }, [showBibliography])

  return showBibliography ? <Bibliography year={YEAR} /> : <Presentation />
}

export default App
