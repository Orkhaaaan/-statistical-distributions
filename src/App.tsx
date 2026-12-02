import { lazy, Suspense, useLayoutEffect, type ReactNode } from 'react'
import { NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { useDarkMode } from './lib/hooks'
import { useLang } from './i18n'

const Landing = lazy(() => import('./pages/Landing/Landing'))
const Playground = lazy(() => import('./pages/Playground/Playground'))
const SimLab = lazy(() => import('./pages/SimLab/SimLab'))
const TestLab = lazy(() => import('./pages/TestLab/TestLab'))
const MLPage = lazy(() => import('./pages/ML/MLPage'))
const Challenges = lazy(() => import('./pages/Challenges/Challenges'))
const CheatSheet = lazy(() => import('./pages/CheatSheet/CheatSheet'))
const Report = lazy(() => import('./pages/CheatSheet/Report'))

const NAV = [
  { to: '/', label: 'Story', az: 'Hekayə', end: true },
  { to: '/playground/chisq', label: 'Playground', az: 'Oyun meydançası', match: '/playground' },
  { to: '/simulate', label: 'Simulation Lab', az: 'Simulyasiya', },
  { to: '/tests', label: 'Test Lab', az: 'Fərziyyə testləri' },
  { to: '/ml', label: 'Where AI uses this', az: 'Süni intellektdə' },
  { to: '/challenges', label: 'Challenges', az: 'Tapşırıqlar' },
  { to: '/cheatsheet', label: 'Cheat sheet', az: 'Xülasə' },
]

function Logo() {
  return (
    <svg width="26" height="26" viewBox="0 0 32 32" aria-hidden>
      <path d="M3 25 C 9 25, 11 7, 16 7 S 23 25, 29 25" fill="none" stroke="var(--c-normal)" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="16" cy="7" r="2.6" fill="var(--c-chisq)" />
    </svg>
  )
}

/** Scroll to top once the (lazy) page has actually mounted. */
function Top({ children }: { children: ReactNode }) {
  useLayoutEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }) }, [])
  return <>{children}</>
}

export default function App() {
  const [dark, toggleDark] = useDarkMode()
  const { pathname } = useLocation()
  const { L, lang, setLang } = useLang()

  return (
    <div className="min-h-screen bg-bg text-ink">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-surface focus:px-3 focus:py-2">
        {L('Skip to content', 'Məzmuna keç')}
      </a>
      <header className="no-print sticky top-0 z-40 border-b border-line bg-bg/85 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center gap-4 px-5 py-3">
          <NavLink to="/" className="flex shrink-0 items-center gap-2">
            <Logo />
            <span className="font-display text-[15px] font-semibold tracking-tight">{L('The Normal Family', 'Normal Ailəsi')}</span>
          </NavLink>
          <nav aria-label={L('Main', 'Əsas menyu')} className="-mx-2 flex flex-1 items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {NAV.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                end={n.end}
                className={({ isActive }) => {
                  const active = isActive || (n.match && pathname.startsWith(n.match))
                  return `whitespace-nowrap rounded-md px-2.5 py-1.5 text-[13px] transition-colors ${active ? 'bg-surface-2 font-medium text-ink' : 'text-muted hover:text-ink'}`
                }}
              >
                {L(n.label, n.az)}
              </NavLink>
            ))}
          </nav>
          <div role="radiogroup" aria-label={L('Language', 'Dil')} className="flex shrink-0 rounded-md border border-line p-0.5 text-[12px] font-medium">
            {(['az', 'en'] as const).map((l) => (
              <button key={l} type="button" role="radio" aria-checked={lang === l} onClick={() => setLang(l)}
                className={`rounded px-2 py-0.5 uppercase transition-colors ${lang === l ? 'bg-ink text-bg' : 'text-muted hover:text-ink'}`}>
                {l}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={toggleDark}
            aria-label={dark ? L('Switch to light mode', 'İşıqlı rejimə keç') : L('Switch to dark mode', 'Qaranlıq rejimə keç')}
            className="shrink-0 rounded-md border border-line p-1.5 text-muted hover:text-ink"
          >
            {dark ? (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
            ) : (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" /></svg>
            )}
          </button>
        </div>
      </header>
      <main id="main">
        <Suspense fallback={<div className="p-10 text-muted">{L('Loading…', 'Yüklənir…')}</div>}>
          <Routes>
            <Route path="/" element={<Top key="Landing"><Landing /></Top>} />
            <Route path="/playground/:family" element={<Top key="Playground"><Playground /></Top>} />
            <Route path="/simulate" element={<Top key="SimLab"><SimLab /></Top>} />
            <Route path="/tests" element={<Top key="TestLab"><TestLab /></Top>} />
            <Route path="/ml" element={<Top key="MLPage"><MLPage /></Top>} />
            <Route path="/challenges" element={<Top key="Challenges"><Challenges /></Top>} />
            <Route path="/cheatsheet" element={<Top key="CheatSheet"><CheatSheet /></Top>} />
            <Route path="/report" element={<Top key="Report"><Report /></Top>} />
            <Route path="*" element={<Top key="Landing"><Landing /></Top>} />
          </Routes>
        </Suspense>
      </main>
      <footer className="no-print mx-auto max-w-7xl px-5 py-10 text-xs text-muted">
        {L('Probability Theory and Mathematical Statistics · χ², t and F built from a single Normal. All numbers computed in-browser and verified against scipy.stats.',
          'Ehtimal nəzəriyyəsi və riyazi statistika · χ², t və F bir Normal ədəddən qurulur. Bütün ədədlər brauzerdə hesablanır və scipy.stats ilə yoxlanılıb.')}
      </footer>
    </div>
  )
}
