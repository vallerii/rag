import { useState, useEffect, useRef, lazy, Suspense } from 'react'
import { BOOKING_URL } from './config'
import { rememberLead } from './check/data'
import { getLang, dateLocale } from './i18n'
import LangSwitch from './LangSwitch'
import { currentPath, isServer, siteOrigin, ssr } from './ssr'
import { COMPANY, phoneHref, socialLinks } from './company'
import { BRAND_ICONS } from './brandIcons'
import { AgbBody, DatenschutzBody, ImpressumBody, LEGAL_UPDATED, PRICE_FACTS } from './legal/LegalPages'
import CompanySearch from './check/CompanySearch'
import HomePage, { HOME_FAQ } from './home/HomePage'
import SiteHeader from './home/SiteHeader'
import { accent } from './home/accent'
import CheckPage from './check/CheckPage'
import CabinetPage from './check/CabinetPage'
import BerichtPage from './check/BerichtPage'
import { ForgotPasswordPage, LoginPage, ResetPasswordPage } from './check/AuthPages'
import OrderPage from './check/OrderPage'
import AccountStep from './check/AccountStep'
import type { OrderItem } from './check/data'

// ─────────────────────────────────────────────────────────────────────────────
// SHARED ILLUSTRATION PRIMITIVES
// ─────────────────────────────────────────────────────────────────────────────

// Faint hexagonal mesh lines — reference background texture
function MeshLines({ w = 200, h = 150 }: { w?: number; h?: number }) {
  const lines = []
  for (let x = 0; x <= w; x += 28) lines.push(<line key={`v${x}`} x1={x} y1={0} x2={x} y2={h} stroke="#e8e8e8" strokeWidth="0.8" />)
  for (let y = 0; y <= h; y += 28) lines.push(<line key={`h${y}`} x1={0} y1={y} x2={w} y2={y} stroke="#e8e8e8" strokeWidth="0.8" />)
  // diagonal accents
  lines.push(<line key="d1" x1={0} y1={0} x2={w} y2={h} stroke="#eeeeee" strokeWidth="0.6" />)
  lines.push(<line key="d2" x1={w} y1={0} x2={0} y2={h} stroke="#eeeeee" strokeWidth="0.6" />)
  return <>{lines}</>
}

// Floating avatar circle — person initial bubble
function Avatar({ cx, cy, r = 18, bg = '#F0EEEA', border = '#D9D6D0', label = 'MK', fontSize = 7 }: {
  cx: number; cy: number; r?: number; bg?: string; border?: string; label?: string; fontSize?: number
}) {
  return (
    <g>
      <circle cx={cx} cy={cy} r={r + 2} fill="white" opacity="0.7" />
      <circle cx={cx} cy={cy} r={r} fill={bg} stroke={border} strokeWidth="1.2" />
      <text x={cx} y={cy + fontSize * 0.38} textAnchor="middle" fontSize={fontSize} fontWeight="700"
        fill="#101114" fontFamily="Satoshi, 'RAG Cyrillic Sans', Inter, sans-serif">{label}</text>
    </g>
  )
}

// Star rating badge chip
function RatingBadge({ x, y, rating, source = 'G' }: { x: number; y: number; rating: string; source?: string }) {
  return (
    <g>
      <rect x={x} y={y} width="46" height="18" rx="9" fill="white" stroke="#e5e7eb" strokeWidth="1" />
      <text x={x + 7} y={y + 12} fontSize="8" fontWeight="700" fill={source === 'G' ? '#4285F4' : '#00b67a'}
        fontFamily="Satoshi, 'RAG Cyrillic Sans', Inter, sans-serif">{source}</text>
      <text x={x + 16} y={y + 12} fontSize="7.5" fontWeight="600" fill="#f59e0b" fontFamily="Satoshi, 'RAG Cyrillic Sans', Inter, sans-serif">★</text>
      <text x={x + 24} y={y + 12} fontSize="7.5" fontWeight="700" fill="#030712" fontFamily="Satoshi, 'RAG Cyrillic Sans', Inter, sans-serif">{rating}</text>
    </g>
  )
}

// Violet map pin
function PinIcon({ cx, cy, scale = 1 }: { cx: number; cy: number; scale?: number }) {
  const s = scale
  return (
    <g transform={`translate(${cx - 9 * s}, ${cy - 20 * s}) scale(${s})`}>
      <path d="M9 0C4.03 0 0 4.03 0 9c0 6.75 9 19 9 19s9-12.25 9-19C18 4.03 13.97 0 9 0z" fill="#101114" />
      <circle cx="9" cy="9" r="3.5" fill="white" />
    </g>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// WHY ONE SERVICE — CONNECTED CHANNELS ILLUSTRATION
// ─────────────────────────────────────────────────────────────────────────────

function IllustConnected() {
  const channels = [
    { cx: 40, cy: 50, bg: '#fee2e2', border: '#fca5a5', label: 'G' },
    { cx: 88, cy: 28, bg: '#fef3c7', border: '#fcd34d', label: 'AI' },
    { cx: 136, cy: 28, bg: '#dbeafe', border: '#93c5fd', label: '★' },
    { cx: 184, cy: 50, bg: '#d1fae5', border: '#6ee7b7', label: '📢' },
    { cx: 112, cy: 68, bg: '#F3F1EE', border: '#D9D6D0', label: '📷' },
  ]
  return (
    <svg viewBox="0 0 224 96" fill="none" width="100%" height="96" aria-hidden>
      {/* Disconnected state */}
      {channels.map((c, i) => (
        <g key={i}>
          <circle cx={c.cx} cy={c.cy} r={18} fill={c.bg} stroke={c.border} strokeWidth="1.5" />
          <text x={c.cx} y={c.cy + 4} textAnchor="middle" fontSize="9" fontWeight="700" fill="#374151" fontFamily="Satoshi, 'RAG Cyrillic Sans', Inter, sans-serif">{c.label}</text>
        </g>
      ))}
      {/* Connected lines (appearing after arrow) */}
      {[
        [40, 50, 88, 28], [88, 28, 136, 28], [136, 28, 184, 50],
        [40, 50, 112, 68], [184, 50, 112, 68], [88, 28, 112, 68], [136, 28, 112, 68],
      ].map(([x1, y1, x2, y2], i) => (
        <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#D9D6D0" strokeWidth="1.5" strokeDasharray="3 2" strokeLinecap="round" />
      ))}
      {/* Central hub */}
      <circle cx={112} cy={68} r={22} fill="#101114" opacity="0.12" />
      <circle cx={112} cy={68} r={14} fill="#101114" />
      <text x={112} y={72.5} textAnchor="middle" fontSize="9" fontWeight="700" fill="white" fontFamily="Satoshi, 'RAG Cyrillic Sans', Inter, sans-serif">OrtsFuchs</text>
    </svg>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// SOLUTION SECTION ILLUSTRATIONS — 6 modules
// ─────────────────────────────────────────────────────────────────────────────

function IllustMapsProfile() {
  return (
    <div style={{ height: 120, backgroundColor: '#F7F6F4', borderRadius: '10px 10px 0 0', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 18 }}>
      {/* Google Maps pin */}
      <svg width="52" height="66" viewBox="0 0 52 66" fill="none">
        <path d="M26 0C11.64 0 0 11.64 0 26c0 18.2 26 40 26 40S52 44.2 52 26C52 11.64 40.36 0 26 0z" fill="#EA4335"/>
        <path d="M26 0C11.64 0 0 11.64 0 26c0 18.2 26 40 26 40V0z" fill="#C5221F" opacity="0.3"/>
        <circle cx="26" cy="26" r="11" fill="white"/>
        <text x="26" y="31" textAnchor="middle" fontSize="11" fontWeight="900" fill="#4285F4" fontFamily="Arial, sans-serif">G</text>
      </svg>
      {/* Google Business Profile store icon */}
      <svg width="52" height="52" viewBox="0 0 48 48" fill="none">
        <rect width="48" height="48" rx="10" fill="#1A73E8"/>
        {/* Awning stripes */}
        <path d="M6 22h36v2H6z" fill="white" opacity="0.3"/>
        <path d="M6 18l6-8h24l6 8H6z" fill="#1558B0"/>
        <path d="M10 18l4-8h4l-4 8h-4zM18 18l2-8h4l-2 8h-4zM26 18l-2-8h4l2 8h-4zM34 18l-4-8h4l4 8h-4z" fill="white" opacity="0.25"/>
        <rect x="10" y="22" width="28" height="20" rx="2" fill="white" opacity="0.15"/>
        <rect x="16" y="28" width="16" height="14" rx="2" fill="white" opacity="0.9"/>
        <text x="24" y="38" textAnchor="middle" fontSize="10" fontWeight="900" fill="#1A73E8" fontFamily="Arial, sans-serif">G</text>
      </svg>
    </div>
  )
}

function IllustAIOptimization() {
  return (
    <div style={{ height: 120, backgroundColor: '#F7F6F4', borderRadius: '10px 10px 0 0', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 20 }}>
      {/* ChatGPT */}
      <svg width="56" height="56" viewBox="0 0 56 56" fill="none">
        <circle cx="28" cy="28" r="28" fill="white" stroke="#e5e7eb" strokeWidth="1.5"/>
        <path d="M28 12c-5 0-9.3 3-11.2 7.3a9 9 0 00.3 17.4A12 12 0 0028 44a12 12 0 0010.9-7.3 9 9 0 00.3-17.4A12 12 0 0028 12z" fill="none" stroke="#10a37f" strokeWidth="2"/>
        <path d="M20 28h16M28 20v16" stroke="#10a37f" strokeWidth="1.5" strokeLinecap="round"/>
        <circle cx="28" cy="28" r="4" fill="#10a37f"/>
      </svg>
      {/* Perplexity */}
      <svg width="56" height="56" viewBox="0 0 56 56" fill="none">
        <circle cx="28" cy="28" r="28" fill="#1C1C1E"/>
        {/* Perplexity asterisk/snowflake */}
        <line x1="28" y1="14" x2="28" y2="42" stroke="white" strokeWidth="2.5" strokeLinecap="round"/>
        <line x1="14" y1="28" x2="42" y2="28" stroke="white" strokeWidth="2.5" strokeLinecap="round"/>
        <line x1="18.1" y1="18.1" x2="37.9" y2="37.9" stroke="white" strokeWidth="2.5" strokeLinecap="round"/>
        <line x1="37.9" y1="18.1" x2="18.1" y2="37.9" stroke="white" strokeWidth="2.5" strokeLinecap="round"/>
        <rect x="21" y="21" width="14" height="14" rx="2" fill="#1C1C1E"/>
        <rect x="23" y="23" width="10" height="10" rx="1.5" fill="none" stroke="white" strokeWidth="1.5"/>
      </svg>
    </div>
  )
}

function IllustWebsiteSearch() {
  return (
    <div style={{ height: 120, backgroundColor: '#F7F6F4', borderRadius: '10px 10px 0 0', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 18 }}>
      {/* browser window with a clear page structure */}
      <svg width="120" height="80" viewBox="0 0 120 80" fill="none">
        <rect x="0.75" y="0.75" width="118.5" height="78.5" rx="7" fill="#fff" stroke="#e5e7eb" strokeWidth="1.5" />
        <path d="M0 14h120" stroke="#e5e7eb" strokeWidth="1.5" />
        <circle cx="10" cy="7.5" r="2" fill="#EA4335" />
        <circle cx="18" cy="7.5" r="2" fill="#FBBC05" />
        <circle cx="26" cy="7.5" r="2" fill="#34A853" />
        <rect x="10" y="22" width="46" height="7" rx="3.5" fill="#101114" />
        <rect x="10" y="34" width="72" height="4" rx="2" fill="#DEDCD7" />
        <rect x="10" y="42" width="62" height="4" rx="2" fill="#DEDCD7" />
        <rect x="10" y="54" width="30" height="14" rx="4" fill="#101114" />
        <rect x="46" y="54" width="30" height="14" rx="4" fill="none" stroke="#DEDCD7" strokeWidth="1.5" />
        <rect x="88" y="22" width="22" height="46" rx="4" fill="#f2f2f7" />
      </svg>
      {/* Google search glyph */}
      <svg width="52" height="52" viewBox="0 0 48 48" fill="none">
        <circle cx="21" cy="21" r="14" fill="none" stroke="#4285F4" strokeWidth="4" />
        <path d="M31.5 31.5L42 42" stroke="#34A853" strokeWidth="4" strokeLinecap="round" />
        <path d="M21 7a14 14 0 0114 14" stroke="#EA4335" strokeWidth="4" strokeLinecap="round" fill="none" />
        <path d="M7 21a14 14 0 0114-14" stroke="#FBBC05" strokeWidth="4" strokeLinecap="round" fill="none" />
      </svg>
    </div>
  )
}

function IllustCitations() {
  return (
    <div style={{ height: 120, backgroundColor: '#F7F6F4', borderRadius: '10px 10px 0 0', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 14 }}>
      {[0, 1, 2].map(i => (
        <svg key={i} width="64" height="76" viewBox="0 0 64 76" fill="none">
          <rect x="0.75" y="0.75" width="62.5" height="74.5" rx="7" fill="#fff" stroke="#e5e7eb" strokeWidth="1.5" />
          <rect x="10" y="12" width="26" height="5" rx="2.5" fill="#101114" />
          <rect x="10" y="24" width="44" height="3.5" rx="1.75" fill="#DEDCD7" />
          <rect x="10" y="33" width="36" height="3.5" rx="1.75" fill="#DEDCD7" />
          <rect x="10" y="42" width="40" height="3.5" rx="1.75" fill="#DEDCD7" />
          <circle cx="16" cy="60" r="6" fill={i === 2 ? '#101114' : '#34A853'} opacity={i === 2 ? 1 : 0.9} />
          <path d={i === 2 ? 'M13.4 60l1.9 1.9 3.4-3.6' : 'M13.4 60l1.9 1.9 3.4-3.6'} stroke="#fff" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <rect x="27" y="57" width="24" height="3.5" rx="1.75" fill="#DEDCD7" />
        </svg>
      ))}
    </div>
  )
}

function IllustReviews() {
  return (
    <div style={{ height: 120, backgroundColor: '#F7F6F4', borderRadius: '10px 10px 0 0', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 22 }}>
      {/* Trustpilot green star */}
      <svg width="60" height="60" viewBox="0 0 60 60" fill="none">
        <rect width="60" height="60" rx="10" fill="#00b67a"/>
        {/* Star shape */}
        <path d="M30 10l5.9 18.1H54L39.1 38.8l5.9 18.1L30 46.2 15 56.9l5.9-18.1L6 28.1h18.1z" fill="white"/>
      </svg>
      {/* Google G multicolor */}
      <svg width="60" height="60" viewBox="0 0 60 60" fill="none">
        <circle cx="30" cy="30" r="30" fill="white" stroke="#e5e7eb" strokeWidth="1.5"/>
        {/* Google G */}
        <path d="M42 30.5c0-.9-.1-1.8-.2-2.6H30v5h6.7c-.3 1.6-1.2 2.9-2.5 3.8v3.1h4c2.3-2.1 3.8-5.2 3.8-9.3z" fill="#4285F4"/>
        <path d="M30 45c3.2 0 5.9-1.1 7.9-2.9l-4-3.1c-1.1.7-2.4 1.1-3.9 1.1-3 0-5.5-2-6.4-4.8H19.4v3.2C21.4 42.6 25.4 45 30 45z" fill="#34A853"/>
        <path d="M23.6 35.3c-.2-.7-.4-1.5-.4-2.3s.1-1.6.4-2.3v-3.2H19.4c-.8 1.6-1.4 3.4-1.4 5.5s.5 3.9 1.4 5.5l4.2-3.2z" fill="#FBBC05"/>
        <path d="M30 22.9c1.7 0 3.2.6 4.4 1.7l3.3-3.3C35.9 19.3 33.2 18 30 18c-4.6 0-8.6 2.4-10.6 6.1l4.2 3.2c.9-2.8 3.4-4.4 6.4-4.4z" fill="#EA4335"/>
      </svg>
      {/* Stars */}
      <div style={{ fontSize: 18, color: '#f59e0b', lineHeight: 1 }}>★★★★★</div>
    </div>
  )
}

function IllustSocial() {
  return (
    <div style={{ height: 120, backgroundColor: '#F7F6F4', borderRadius: '10px 10px 0 0', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 20 }}>
      {/* Instagram */}
      <svg width="60" height="60" viewBox="0 0 60 60" fill="none">
        <defs>
          <radialGradient id="igBg" cx="30%" cy="107%" r="130%">
            <stop offset="0%" stopColor="#feda75"/>
            <stop offset="30%" stopColor="#fa7e1e"/>
            <stop offset="60%" stopColor="#d62976"/>
            <stop offset="80%" stopColor="#962fbf"/>
            <stop offset="100%" stopColor="#4f5bd5"/>
          </radialGradient>
        </defs>
        <rect width="60" height="60" rx="14" fill="url(#igBg)"/>
        <rect x="14" y="14" width="32" height="32" rx="8" fill="none" stroke="white" strokeWidth="2.5"/>
        <circle cx="30" cy="30" r="8" fill="none" stroke="white" strokeWidth="2.5"/>
        <circle cx="41" cy="19" r="2.5" fill="white"/>
      </svg>
      {/* Facebook */}
      <svg width="60" height="60" viewBox="0 0 60 60" fill="none">
        <circle cx="30" cy="30" r="30" fill="#1877F2"/>
        <path d="M37 30h-5v18h-6V30h-3v-6h3v-3.5C26 16.6 28.1 14 33 14h4v6h-2.5c-1.4 0-1.5.5-1.5 1.5V24h4.5l-.5 6z" fill="white"/>
      </svg>
    </div>
  )
}

function IllustAds() {
  return (
    <div style={{ height: 120, backgroundColor: '#F7F6F4', borderRadius: '10px 10px 0 0', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 20 }}>
      {/* Google G multicolor */}
      <svg width="60" height="60" viewBox="0 0 60 60" fill="none">
        <circle cx="30" cy="30" r="30" fill="white" stroke="#e5e7eb" strokeWidth="1.5"/>
        <path d="M42 30.5c0-.9-.1-1.8-.2-2.6H30v5h6.7c-.3 1.6-1.2 2.9-2.5 3.8v3.1h4c2.3-2.1 3.8-5.2 3.8-9.3z" fill="#4285F4"/>
        <path d="M30 45c3.2 0 5.9-1.1 7.9-2.9l-4-3.1c-1.1.7-2.4 1.1-3.9 1.1-3 0-5.5-2-6.4-4.8H19.4v3.2C21.4 42.6 25.4 45 30 45z" fill="#34A853"/>
        <path d="M23.6 35.3c-.2-.7-.4-1.5-.4-2.3s.1-1.6.4-2.3v-3.2H19.4c-.8 1.6-1.4 3.4-1.4 5.5s.5 3.9 1.4 5.5l4.2-3.2z" fill="#FBBC05"/>
        <path d="M30 22.9c1.7 0 3.2.6 4.4 1.7l3.3-3.3C35.9 19.3 33.2 18 30 18c-4.6 0-8.6 2.4-10.6 6.1l4.2 3.2c.9-2.8 3.4-4.4 6.4-4.4z" fill="#EA4335"/>
      </svg>
      {/* Meta ∞ */}
      <svg width="60" height="60" viewBox="0 0 60 60" fill="none">
        <circle cx="30" cy="30" r="30" fill="white" stroke="#e5e7eb" strokeWidth="1.5"/>
        <defs>
          <linearGradient id="metaGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#0081FB"/>
            <stop offset="100%" stopColor="#00C3FF"/>
          </linearGradient>
        </defs>
        {/* Meta infinity mark */}
        <path d="M14 30c0-4.4 2.8-8 7-8 2.6 0 4.6 1.4 6.4 3.8.6.8 1.2 1.7 1.6 2.4.4-.7 1-1.6 1.6-2.4C32.4 23.4 34.4 22 37 22c4.2 0 7 3.6 7 8 0 4.4-2.8 8-7 8-2.6 0-4.6-1.4-6.4-3.8-.6-.8-1.2-1.7-1.6-2.4-.4.7-1 1.6-1.6 2.4C25.6 36.6 23.6 38 21 38c-4.2 0-7-3.6-7-8z" fill="none" stroke="url(#metaGrad)" strokeWidth="3.5"/>
      </svg>
    </div>
  )
}

function IllustOffline() {
  return (
    <div style={{ height: 120, backgroundColor: '#F7F6F4', borderRadius: '10px 10px 0 0', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      {/* Outdoor digital billboard glyph */}
      <svg width="72" height="90" viewBox="0 0 72 90" fill="none">
        {/* Screen frame */}
        <rect x="4" y="4" width="64" height="46" rx="6" fill="#1D1D20" stroke="#374151" strokeWidth="1.5"/>
        {/* Screen bezel inset */}
        <rect x="8" y="8" width="56" height="38" rx="4" fill="#111827"/>
        {/* Colourful ad content on screen */}
        <rect x="8" y="8" width="56" height="38" rx="4" fill="url(#bbGrad)"/>
        <defs>
          <linearGradient id="bbGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#101114"/>
            <stop offset="50%" stopColor="#101114"/>
            <stop offset="100%" stopColor="#0ea5e9"/>
          </linearGradient>
        </defs>
        <text x="36" y="26" textAnchor="middle" fontSize="7" fontWeight="700" fill="white" fontFamily="Arial, sans-serif">Ihr Unternehmen</text>
        <rect x="14" y="29" width="44" height="3" rx="1.5" fill="white" opacity="0.35"/>
        <text x="36" y="39" textAnchor="middle" fontSize="6" fontWeight="600" fill="white" fontFamily="Arial, sans-serif">Jetzt geöffnet · Rufen Sie an</text>
        {/* Stand */}
        <rect x="32" y="50" width="8" height="22" rx="2" fill="#6b7280"/>
        {/* Base */}
        <rect x="22" y="70" width="28" height="7" rx="3.5" fill="#9ca3af"/>
        {/* Feet */}
        <rect x="20" y="75" width="10" height="4" rx="2" fill="#6b7280"/>
        <rect x="42" y="75" width="10" height="4" rx="2" fill="#6b7280"/>
      </svg>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// TRANSFORMATION GALLERY ILLUSTRATIONS
// ─────────────────────────────────────────────────────────────────────────────


// ─────────────────────────────────────────────────────────────────────────────
// SMALL UTILITY ICONS
// ─────────────────────────────────────────────────────────────────────────────
function IconCheck() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
      <circle cx="9" cy="9" r="9" fill="#101114" />
      <path d="M5 9.5l3 3 5-6" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
function IconX() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
      <circle cx="9" cy="9" r="9" fill="#e5e7eb" />
      <path d="M6 6l6 6M12 6l-6 6" stroke="#9ca3af" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  )
}
function IconChevron({ open }: { open: boolean }) {
  return (
    <svg width="18" height="18" viewBox="0 0 20 20" fill="none"
      style={{ transform: open ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.25s', flexShrink: 0 }}>
      <path d="M5 7.5l5 5 5-5" stroke="#4b5563" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
function MapPin({ color = '#101114' }: { color?: string }) {
  return (
    <svg width="20" height="24" viewBox="0 0 24 28" fill="none">
      <path d="M12 0C7.03 0 3 4.03 3 9c0 6.75 9 19 9 19s9-12.25 9-19c0-4.97-4.03-9-9-9z" fill={color} />
      <circle cx="12" cy="9" r="3.5" fill="#fff" />
    </svg>
  )
}
function Stars() {
  return (
    <div style={{ display: 'flex', gap: 2 }}>
      {[...Array(5)].map((_, i) => (
        <svg key={i} width="13" height="13" viewBox="0 0 14 14" fill="#f59e0b">
          <path d="M7 1l1.6 4.9H14l-4.1 3 1.6 4.9L7 11 2.5 13.8l1.6-4.9L0 5.9h5.4L7 1z" />
        </svg>
      ))}
    </div>
  )
}
function GLogo() {
  return (
    <svg width="16" height="16" viewBox="0 0 20 20" fill="none">
      <path d="M19.6 10.23c0-.68-.06-1.36-.18-2H10v3.77h5.4a4.62 4.62 0 01-2 3.04v2.53h3.23c1.9-1.75 2.97-4.33 2.97-7.34z" fill="#4285F4" />
      <path d="M10 20c2.7 0 4.97-.9 6.63-2.43l-3.23-2.53c-.9.6-2.04.96-3.4.96-2.6 0-4.8-1.76-5.6-4.12H1.07v2.6A9.99 9.99 0 0010 20z" fill="#34A853" />
      <path d="M4.4 11.88A6 6 0 014.16 10c0-.65.11-1.28.24-1.88V5.52H1.07A9.99 9.99 0 000 10c0 1.61.39 3.14 1.07 4.48l3.33-2.6z" fill="#FBBC05" />
      <path d="M10 3.96c1.47 0 2.79.5 3.83 1.5l2.87-2.87C14.96.99 12.7 0 10 0A9.99 9.99 0 001.07 5.52l3.33 2.6C5.2 5.72 7.4 3.96 10 3.96z" fill="#EA4335" />
    </svg>
  )
}
function GMapsLogo() {
  return (
    <svg width="16" height="16" viewBox="0 0 20 20" fill="none">
      <path d="M10 1C6.13 1 3 4.13 3 8c0 5.25 7 12 7 12s7-6.75 7-12c0-3.87-3.13-7-7-7z" fill="#EA4335" />
      <circle cx="10" cy="8" r="2.5" fill="#fff" />
    </svg>
  )
}
function ChatGPTLogo() {
  return (
    <svg width="16" height="16" viewBox="0 0 20 20" fill="none">
      <rect width="20" height="20" rx="5" fill="#10a37f" />
      <path d="M10 4.5a5.5 5.5 0 110 11 5.5 5.5 0 010-11z" fill="none" stroke="#fff" strokeWidth="1.4" />
      <circle cx="10" cy="10" r="2" fill="#fff" />
    </svg>
  )
}
function TrustpilotLogo() {
  return (
    <svg width="16" height="16" viewBox="0 0 20 20" fill="none">
      <rect width="20" height="20" rx="5" fill="#00b67a" />
      <path d="M10 3.5l1.8 5.5H17l-4.6 3.3 1.8 5.5L10 14.5 5.8 17.8l1.8-5.5L3 9l5.2 0L10 3.5z" fill="#fff" />
    </svg>
  )
}
function PerplexityLogo() {
  return (
    <svg width="16" height="16" viewBox="0 0 20 20" fill="none">
      <rect width="20" height="20" rx="5" fill="#1e2226" />
      <path d="M10 3v14M5 7l5-4 5 4M5 13l5 4 5-4" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// SHARED: booking days + SlotPicker (reused in nav modal and audit quiz)
// ─────────────────────────────────────────────────────────────────────────────
// ─────────────────────────────────────────────────────────────────────────────
// MOTION / LAYOUT HELPERS
// ─────────────────────────────────────────────────────────────────────────────
const EASE = 'cubic-bezier(0.16,1,0.3,1)'
// Inhaltsbreite = Kopfzeile (1280 − 2 × 48): Text und Blöcke beginnen auf der Linie der Wortmarke.
const SHELL: React.CSSProperties = { maxWidth: 1184, margin: '0 auto', width: '100%' }

function useInView(threshold = 0.15) {
  const ref = useRef<any>(null)
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); obs.disconnect() } }, { threshold })
    obs.observe(el)
    return () => obs.disconnect()
  }, [threshold])
  return { ref, seen }
}

function Reveal({ children, delay = 0, style, className = '', threshold = 0.15 }: {
  children: React.ReactNode; delay?: number; style?: React.CSSProperties; className?: string; threshold?: number
}) {
  const { ref, seen } = useInView(threshold)
  return (
    <div ref={ref} className={`rv ${seen ? 'in' : ''} ${className}`} style={{ ...style, ['--d' as any]: `${delay}s` }}>
      {children}
    </div>
  )
}

/** Headline that reveals line by line behind a mask. Pass an array of lines. */
function MaskHeading({ lines, className = '', style, delay = 0 }: {
  lines: React.ReactNode[]; className?: string; style?: React.CSSProperties; delay?: number
}) {
  const { ref, seen } = useInView(0.2)
  return (
    <h2 ref={ref} className={`mask display ${seen ? 'in' : ''} ${className}`} style={style}>
      {lines.map((l, i) => (
        <span key={i} className="mask-line">
          <span style={{ ['--d' as any]: `${delay + i * 0.09}s` }}>{l}</span>
        </span>
      ))}
    </h2>
  )
}

function Counter({ to, suffix = '', prefix = '', duration = 1600 }: { to: number; suffix?: string; prefix?: string; duration?: number }) {
  const { ref, seen } = useInView(0.4)
  const [v, setV] = useState(0)
  useEffect(() => {
    if (!seen) return
    let raf = 0
    const t0 = performance.now()
    const tick = (t: number) => {
      const p = Math.min((t - t0) / duration, 1)
      setV(Math.round(to * (1 - Math.pow(1 - p, 3))))
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [seen, to, duration])
  return <span ref={ref}>{prefix}{v}{suffix}</span>
}

/** Крупная контурная метка на карте — ставится только в пустые поля, вне текста. */
function PinMark({ size = 150, color, opacity }: { size?: number; color: string; opacity: number }) {
  return (
    <svg width={size} height={size * 1.34} viewBox="0 0 100 134" fill="none" style={{ opacity, display: 'block' }}>
      <circle cx="50" cy="46" r="45" stroke={color} strokeWidth="1" strokeDasharray="5 11" opacity="0.7" />
      <circle cx="50" cy="46" r="30" stroke={color} strokeWidth="1" strokeDasharray="3 9" opacity="0.45" />
      <path d="M50 8c-14.9 0-27 12.1-27 27 0 20.2 27 54 27 54s27-33.8 27-54c0-14.9-12.1-27-27-27z"
        stroke={color} strokeWidth="2.4" strokeLinejoin="round" />
      <circle cx="50" cy="35" r="9.5" stroke={color} strokeWidth="2.4" />
      <path d="M38 108h24" stroke={color} strokeWidth="1.4" opacity="0.5" />
    </svg>
  )
}

/** Контурный пин стиля D (синий). */
function PinD({ size = 64, opacity = 1, filled = false }: { size?: number; opacity?: number; filled?: boolean }) {
  return (
    <svg aria-hidden width={size} height={size * 1.3} viewBox="0 0 40 52" fill="none" style={{ display: 'block', opacity }}>
      <path d="M20 2C10.1 2 2 9.9 2 19.6 2 32.5 20 50 20 50s18-17.5 18-30.4C38 9.9 29.9 2 20 2z"
        fill={filled ? '#101114' : 'none'} stroke="#101114" strokeWidth="2" strokeLinejoin="round" />
      <circle cx="20" cy="19" r="6" fill={filled ? '#fff' : 'none'} stroke={filled ? '#fff' : '#101114'} strokeWidth="2" />
    </svg>
  )
}

/**
 * Recto (24.11.2026): statt Stadtplan-Kacheln und Pins nur ein weiches, atmendes Orange-Licht
 * wie hinter dem Porträt-Fächer der Startseite (.rx-halo). Props bleiben für bestehende Aufrufe.
 */
function MapBackdrop({ fade = 'center' }: { tone?: 'dark' | 'light' | 'electric'; shift?: number; pins?: boolean; fade?: 'center' | 'left' | 'none' }) {
  return (
    <div aria-hidden style={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none' }}>
      <div className="rx-soft-halo" style={{ left: fade === 'left' ? '72%' : '50%' }} />
    </div>
  )
}

/** Konzentrische Ringe (Scan) — hinter UI-Mockups. */
function RingsBackdrop({ size = 640, color = '#E4E1DB', style }: { size?: number; color?: string; style?: React.CSSProperties }) {
  const radii = [0.14, 0.25, 0.36, 0.47]
  return (
    <div aria-hidden style={{ position: 'absolute', width: size, height: size, pointerEvents: 'none', ...style }}>
      {radii.map((r, i) => (
        <span key={r} style={{
          position: 'absolute', left: '50%', top: '50%', width: size * r * 2, height: size * r * 2,
          transform: 'translate(-50%,-50%)', borderRadius: '50%',
          border: `1px ${i === radii.length - 1 ? 'dashed' : 'solid'} ${color}`,
        }} />
      ))}
    </div>
  )
}

/** Punktraster in einer Ecke einer hellen Sektion. */
function DotsCorner(_: { style?: React.CSSProperties }) {
  // Recto: keine Punktraster mehr (ruhige Flächen).
  return null
}

type ChannelKind = 'ki' | 'maps' | 'search' | 'social' | 'profile' | 'website' | 'plus'

/** Linien-Icons der Kanäle — ersetzen die frühere Nummerierung 01–04. */
function ChannelIcon({ kind, size = 22 }: { kind: ChannelKind; size?: number }) {
  const p = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true }
  switch (kind) {
    case 'ki': return <svg {...p}><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" /><path d="M19 16l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z" /></svg>
    case 'maps': case 'profile': return <svg {...p}><path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z" /><circle cx="12" cy="10" r="2.5" /></svg>
    case 'search': return <svg {...p}><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4.5 4.5" /></svg>
    case 'social': return <svg {...p}><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c0-3.6 2.9-6.5 6.5-6.5s6.5 2.9 6.5 6.5" /><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 13.8c2.1.8 3.5 3 3.5 6.2" /></svg>
    case 'website': return <svg {...p}><rect x="3" y="4" width="18" height="15" rx="2.5" /><path d="M3 9h18" /><path d="M7 6.5h.01M10 6.5h.01" /></svg>
    case 'plus': return <svg {...p}><path d="M12 5v14M5 12h14" /></svg>
  }
}

/** Kanal-Slug / -Id → Icon-Art. */
function channelKindOf(key: string): ChannelKind {
  if (/ki|ai-|search-optim|citation/.test(key)) return 'ki'
  if (/maps|profil|review/.test(key)) return 'maps'
  if (/social/.test(key)) return 'social'
  if (/website|search/.test(key)) return 'search'
  return 'maps'
}

function IconTile({ kind, small = false }: { kind: ChannelKind; small?: boolean }) {
  return <span className={`d-tile${small ? ' d-tile-sm' : ''}`}><ChannelIcon kind={kind} /></span>
}

function CheckDot() {
  return <span className="d-check" aria-hidden><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg></span>
}

/** Фон-текстура из случайных пересечений — линии под разными углами, скрещивающиеся по полю. */
function CrossBackdrop({ tone = 'dark' }: { tone?: 'dark' | 'light' }) {
  const base = tone === 'light' ? '7,7,12' : '255,255,255'
  // [x1, y1, x2, y2, толщина, прозрачность]
  const lines: [number, number, number, number, number, number][] = [
    [-80, 300, 430, -40, 2.6, 0.2],
    [40, -40, 690, 300, 2, 0.14],
    [300, 300, 1000, -40, 3, 0.24],
    [540, -40, 1150, 300, 2, 0.15],
    [-80, 128, 1280, 44, 2.4, 0.18],
    [-80, 36, 1280, 196, 2, 0.13],
    [770, -40, 1280, 232, 2.6, 0.2],
    [130, 300, 600, -40, 2, 0.12],
    [880, 300, 1280, 52, 2, 0.16],
    [-80, 214, 560, 300, 2.4, 0.17],
    [1010, -40, 1280, 140, 2, 0.13],
    [200, -40, 260, 300, 2, 0.1],
    [660, 300, 720, -40, 2.4, 0.14],
  ]
  return (
    <div aria-hidden style={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none' }}>
      <svg viewBox="0 0 1200 260" preserveAspectRatio="xMidYMid slice" fill="none"
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}>
        {lines.map(([x1, y1, x2, y2, w, a], i) => (
          <line key={i} x1={x1} y1={y1} x2={x2} y2={y2}
            stroke={`rgba(${base},${a})`} strokeWidth={w} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        ))}
      </svg>
    </div>
  )
}

/** Фон секции результатов — ступенчатый график роста в нижней трети. */
function GrowthBackdrop() {
  const line = 'rgba(255,255,255,0.2)'
  const faint = 'rgba(255,255,255,0.11)'
  const nodes: [number, number][] = [[14, 88], [28, 84], [40, 80], [54, 74], [68, 70], [82, 63], [96, 58]]
  return (
    <div aria-hidden style={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none' }}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" fill="none"
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}>
        <g vectorEffect="non-scaling-stroke">
          {/* ось */}
          <line x1="-2" y1="93" x2="102" y2="93" stroke={line} strokeWidth="1" vectorEffect="non-scaling-stroke" />
          {[6, 18, 30, 42, 54, 66, 78, 90].map(x => (
            <line key={x} x1={x} y1="93" x2={x} y2="95.4" stroke={line} strokeWidth="1" vectorEffect="non-scaling-stroke" />
          ))}
          {/* вертикали от узлов к оси */}
          {nodes.map(([x, y]) => (
            <line key={`d${x}`} x1={x} y1={y} x2={x} y2="93" stroke={faint} strokeWidth="1" strokeDasharray="3 6" vectorEffect="non-scaling-stroke" />
          ))}
          {/* ступени */}
          <path d="M2 91 H14 V88 H28 V84 H40 V80 H54 V74 H68 V70 H82 V63 H96 V58 H104"
            stroke="rgba(255,255,255,0.34)" strokeWidth="3" vectorEffect="non-scaling-stroke" />
        </g>
      </svg>
      {nodes.map(([x, y]) => (
        <span key={`n${x}`} style={{
          position: 'absolute', left: `${x}%`, top: `${y}%`, transform: 'translate(-50%,-50%)',
          width: 9, height: 9, borderRadius: '50%', border: '1.5px solid rgba(255,255,255,0.5)',
        }} />
      ))}
    </div>
  )
}

/** Фон секции аудита — концентрический скан из нижнего правого угла. */
function ScanBackdrop() {
  const ring = (step: number, a: number, w = 1) =>
    `repeating-radial-gradient(circle at 84% 116%, rgba(255,255,255,0) 0 ${step}px, rgba(255,255,255,${a}) ${step}px ${step + w}px)`
  return (
    <div aria-hidden style={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none' }}>
      <div style={{ position: 'absolute', inset: 0, backgroundImage: ring(132, 0.14) }} />
      <div style={{ position: 'absolute', inset: 0, backgroundImage: ring(528, 0.22, 2) }} />
      <span style={{
        position: 'absolute', left: '84%', top: '116%', transform: 'translate(-50%,-50%)',
        width: 18, height: 18, borderRadius: '50%', backgroundColor: 'rgba(255,255,255,0.3)',
      }} />
    </div>
  )
}

/** Фон финального CTA — расходящиеся полосы, «развилка» на стыке половин. */
function ForkBackdrop({ tone, dir }: { tone: 'light' | 'dark'; dir: 'up' | 'down' }) {
  const c = tone === 'light' ? 'rgba(16,17,20,0.3)' : 'rgba(255,255,255,0.3)'
  const cSoft = tone === 'light' ? 'rgba(16,17,20,0.16)' : 'rgba(255,255,255,0.16)'
  const oy = dir === 'up' ? 106 : -6
  const targets: [number, number][] = dir === 'up'
    ? [[66, -8], [78, -10], [90, -12], [104, -4], [110, 30]]
    : [[66, 108], [78, 110], [90, 112], [104, 104], [110, 70]]
  return (
    <div aria-hidden style={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none' }}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" fill="none"
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}>
        {targets.map(([x, y], i) => (
          <line key={i} x1="102" y1={oy} x2={x} y2={y}
            stroke={i === 2 ? c : cSoft} strokeWidth={i === 2 ? 3 : 1.6} vectorEffect="non-scaling-stroke" />
        ))}
      </svg>
      <span style={{
        position: 'absolute', left: '100%', top: `${oy}%`, transform: 'translate(-50%,-50%)',
        width: 18, height: 18, borderRadius: '50%', border: `2px solid ${c}`,
      }} />
    </div>
  )
}

/** Фон секции «Die Lücken» — разорванные линии, пропуски складываются в диагональный разлом. */
function GapsBackdrop() {
  const rows = 16
  const lines: React.ReactElement[] = []
  for (let i = 0; i < rows; i++) {
    const y = 24 + i * 58
    const t = i / (rows - 1)
    const gx = 180 + t * 900 + Math.sin(i * 1.7) * 70      // центр основного пропуска
    const gw = 200 + Math.sin(i * 0.9) * 90                 // его ширина
    const op = 0.55 + Math.sin(i * 0.6) * 0.25
    const a1 = Math.max(0, gx - gw / 2)
    const a2 = Math.min(1600, gx + gw / 2)
    lines.push(<line key={`a${i}`} x1="-40" y1={y} x2={a1} y2={y} opacity={op} />)
    if (i % 3 === 1) {
      // второй, короткий разрыв ближе к правому краю
      const bx = 1180 + Math.sin(i) * 120
      lines.push(<line key={`b${i}`} x1={a2} y1={y} x2={bx - 55} y2={y} opacity={op} />)
      lines.push(<line key={`c${i}`} x1={bx + 55} y1={y} x2="1640" y2={y} opacity={op} />)
    } else {
      lines.push(<line key={`b${i}`} x1={a2} y1={y} x2="1640" y2={y} opacity={op} />)
    }
    // засечки на краях разрыва
    lines.push(<line key={`t1${i}`} x1={a1} y1={y - 6} x2={a1} y2={y + 6} opacity={op * 0.8} />)
    lines.push(<line key={`t2${i}`} x1={a2} y1={y - 6} x2={a2} y2={y + 6} opacity={op * 0.8} />)
  }

  return (
    <div aria-hidden style={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none' }}>
      <svg width="100%" height="100%" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" fill="none"
        style={{ display: 'block', opacity: 0.13 }}>
        <g stroke="#ffffff" strokeWidth="1" strokeLinecap="square">{lines}</g>
      </svg>
    </div>
  )
}

/** Kicker über Überschriften: Großbuchstaben in Markenblau, optional mit Icon. */
function Kicker({ children, tone = 'dark', icon }: { children: React.ReactNode; tone?: 'dark' | 'light'; icon?: ChannelKind }) {
  return (
    <p className="kick" style={tone === 'light' ? { color: 'rgba(255,255,255,0.85)' } : undefined}>
      {icon && <ChannelIcon kind={icon} size={18} />}{children}
    </p>
  )
}

/** Scroll progress 0..1 through an element. */
function useScrollProgress() {
  const ref = useRef<any>(null)
  const [p, setP] = useState(0)
  useEffect(() => {
    const onScroll = () => {
      const el = ref.current
      if (!el) return
      const r = el.getBoundingClientRect()
      const vh = window.innerHeight
      const total = r.height + vh * 0.4
      const done = vh * 0.8 - r.top
      setP(Math.max(0, Math.min(1, done / total)))
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll) }
  }, [])
  return { ref, p }
}

const PLATFORMS: { Logo: React.ComponentType; name: string }[] = [
  { Logo: GLogo, name: 'Google' },
  { Logo: GMapsLogo, name: 'Google Maps' },
  { Logo: ChatGPTLogo, name: 'ChatGPT' },
  { Logo: PerplexityLogo, name: 'Perplexity' },
  { Logo: TrustpilotLogo, name: 'Trustpilot' },
]

function PlatformMarquee({ tone = 'light' }: { tone?: 'light' | 'dark' }) {
  const col = tone === 'light' ? '#6E6D88' : '#6E6D88'
  const items = [...PLATFORMS, ...PLATFORMS, ...PLATFORMS, ...PLATFORMS]
  const Track = () => (
    <div className="marquee-track" aria-hidden>
      {items.map(({ Logo, name }, i) => (
        <span key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, whiteSpace: 'nowrap' }}>
          <Logo />
          <span style={{ fontSize: 15, fontWeight: 700, color: col, letterSpacing: '0.01em' }}>{name}</span>
          <span style={{ color: '#D9D6D0', fontSize: 16, marginLeft: 10 }}>·</span>
        </span>
      ))}
    </div>
  )
  return <div className="marquee"><Track /><Track /></div>
}

function generateBookingDays() {
  const days: { label: string; date: string }[] = []
  const d = new Date()
  while (days.length < 6) {
    d.setDate(d.getDate() + 1)
    const dow = d.getDay()
    if (dow !== 0 && dow !== 6) {
      days.push({
        label: d.toLocaleDateString(dateLocale(), { weekday: 'short', day: 'numeric', month: 'short' }),
        date: d.toLocaleDateString(dateLocale(), { weekday: 'long', day: 'numeric', month: 'long' }),
      })
    }
  }
  return days
}

const BOOKING_SLOTS = ['09:00', '11:00', '14:00', '16:00']

function SlotPicker({ onConfirm }: { onConfirm: (day: { label: string; date: string }, slot: string) => void }) {
  const [selDay, setSelDay] = useState<number | null>(null)
  const [selSlot, setSelSlot] = useState<string | null>(null)
  const days = generateBookingDays()

  return (
    <div>
      {/* Day tabs */}
      <div style={{ display: 'flex', gap: 6, overflowX: 'auto', marginBottom: 16, paddingBottom: 4 }}>
        {days.map((d, i) => (
          <button key={i} onClick={() => { setSelDay(i); setSelSlot(null) }}
            style={{ flexShrink: 0, padding: '8px 14px', borderRadius: 999, border: `1px solid ${selDay === i ? '#101114' : 'rgba(16,17,20,0.14)'}`, backgroundColor: selDay === i ? '#F0EEEA' : '#f9fafb', color: selDay === i ? '#101114' : '#4b5563', fontWeight: 600, fontSize: 11, cursor: 'pointer', fontFamily: 'inherit', transition: 'all 0.15s', whiteSpace: 'nowrap' }}>
            {d.label}
          </button>
        ))}
      </div>
      {/* Time slots */}
      {selDay !== null && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 18 }}>
          {BOOKING_SLOTS.map(slot => (
            <button key={slot} onClick={() => setSelSlot(slot)}
              style={{ padding: '12px', borderRadius: 14, border: `1px solid ${selSlot === slot ? '#101114' : 'rgba(16,17,20,0.14)'}`, backgroundColor: selSlot === slot ? '#101114' : '#fff', color: selSlot === slot ? '#fff' : '#030712', fontWeight: 600, fontSize: 14, cursor: 'pointer', fontFamily: 'inherit', transition: 'all 0.15s', boxShadow: selSlot === slot ? '0 1px 2px rgba(0,0,0,0.12)' : 'none' }}>
              {slot}
            </button>
          ))}
        </div>
      )}
      <button
        disabled={selDay === null || selSlot === null}
        onClick={() => { if (selDay !== null && selSlot !== null) onConfirm(days[selDay], selSlot) }}
        style={{ backgroundColor: selDay !== null && selSlot !== null ? '#101114' : '#e5e7eb', color: selDay !== null && selSlot !== null ? '#fff' : '#9ca3af', fontWeight: 600, fontSize: 14, padding: '13px 22px', borderRadius: 999, border: 'none', cursor: selDay !== null && selSlot !== null ? 'pointer' : 'not-allowed', width: '100%', fontFamily: 'inherit', transition: 'all 0.2s' }}>
        Buchung bestätigen
      </button>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// BOOK CALL MODAL
// ─────────────────────────────────────────────────────────────────────────────
// Dieselben vier Leistungen wie auf /leistungen und der Startseite.
const serviceOptions = () => modules.map(m => m.label)

function BookCallModal({ onClose }: { onClose: () => void }) {
  const [modalStep, setModalStep] = useState<1 | 2 | 3>(1)
  const [bName, setBName] = useState('')
  const [bService, setBService] = useState('')
  const [bEmail, setBEmail] = useState('')
  const [bookedDay, setBookedDay] = useState<{ label: string; date: string } | null>(null)
  const [bookedSlot, setBookedSlot] = useState<string | null>(null)

  const canContinue = bName.trim() !== '' && bService !== '' && bEmail.includes('@')

  const handleClose = () => {
    // Reset on close
    setModalStep(1); setBName(''); setBService(''); setBEmail(''); setBookedDay(null); setBookedSlot(null)
    onClose()
  }

  return (
    <div
      onClick={handleClose}
      style={{ position: 'fixed', inset: 0, zIndex: 200, backgroundColor: 'rgba(16,17,20,0.55)', backdropFilter: 'blur(6px)', WebkitBackdropFilter: 'blur(6px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <div
        onClick={e => e.stopPropagation()}
        style={{ backgroundColor: '#fff', borderRadius: 26, boxShadow: '0 40px 90px rgba(16,17,20,0.35)', maxWidth: 460, width: '100%', padding: 36, position: 'relative' }}>

        {/* Close button */}
        <button onClick={handleClose} style={{ position: 'absolute', top: 16, right: 16, background: 'none', border: 'none', cursor: 'pointer', color: '#5c5c5c', lineHeight: 1, padding: 4 }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M18 6L6 18" /><path d="M6 6l12 12" /></svg>
        </button>

        {/* ── Step 1: form ── */}
        {modalStep === 1 && (
          <>
            <h2 style={{ fontWeight: 700, fontSize: 22, color: '#030712', marginBottom: 6, letterSpacing: '-0.4px' }}>Sagen Sie uns, was Sie brauchen</h2>
            <p style={{ fontSize: 14, fontWeight: 400, color: '#4b5563', marginBottom: 24, lineHeight: 1.6 }}>Wir verbinden Sie mit dem passenden Spezialisten.</p>
            <input
              value={bName} onChange={e => setBName(e.target.value)}
              placeholder="Ihr Name"
              style={{ width: '100%', padding: '11px 13px', border: '1px solid rgba(16,17,20,0.14)', borderRadius: 14, fontSize: 14, fontFamily: 'inherit', outline: 'none', marginBottom: 10, boxSizing: 'border-box' }} />
            <select
              value={bService} onChange={e => setBService(e.target.value)}
              style={{ width: '100%', padding: '11px 13px', border: '1px solid rgba(16,17,20,0.14)', borderRadius: 14, fontSize: 14, fontFamily: 'inherit', outline: 'none', marginBottom: 10, boxSizing: 'border-box', backgroundColor: '#fff', color: bService ? '#030712' : '#9ca3af', appearance: 'auto' }}>
              <option value="" disabled>Service auswählen</option>
              {serviceOptions().map(s => <option key={s} value={s}>{s}</option>)}
            </select>
            <input
              value={bEmail} onChange={e => setBEmail(e.target.value)}
              type="email" placeholder="E-Mail-Adresse"
              style={{ width: '100%', padding: '11px 13px', border: '1px solid rgba(16,17,20,0.14)', borderRadius: 14, fontSize: 14, fontFamily: 'inherit', outline: 'none', marginBottom: 20, boxSizing: 'border-box' }} />
            <button
              disabled={!canContinue}
              onClick={() => canContinue && setModalStep(2)}
              style={{ width: '100%', padding: '13px', borderRadius: 999, border: 'none', backgroundColor: canContinue ? '#101114' : '#d1d5db', color: '#fff', fontWeight: 500, fontSize: 15, cursor: canContinue ? 'pointer' : 'not-allowed', fontFamily: 'inherit', transition: 'background 0.15s' }}>
              Weiter
            </button>
          </>
        )}

        {/* ── Step 2: slot picker ── */}
        {modalStep === 2 && (
          <>
            <h2 style={{ fontWeight: 700, fontSize: 22, color: '#030712', marginBottom: 6, letterSpacing: '-0.4px' }}>Wählen Sie einen Termin für Ihren Anruf</h2>
            <p style={{ fontSize: 14, fontWeight: 400, color: '#4b5563', marginBottom: 20, lineHeight: 1.6 }}>
              Wählen Sie einen passenden Termin. Ein Berater bespricht live mit Ihnen die Ergebnisse Ihres Sichtbarkeits-Checks.
            </p>
            <SlotPicker onConfirm={(day, slot) => { setBookedDay(day); setBookedSlot(slot); setModalStep(3) }} />
          </>
        )}

        {/* ── Step 3: confirmation ── */}
        {modalStep === 3 && (
          <div style={{ textAlign: 'center' }}>
            <div style={{ width: 52, height: 52, borderRadius: '50%', backgroundColor: '#F0EEEA', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 18px' }}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="12" fill="#101114" /><path d="M7 12.5l3.5 3.5 6.5-7" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </div>
            <h2 style={{ fontWeight: 700, fontSize: 22, color: '#030712', marginBottom: 12, letterSpacing: '-0.4px' }}>Ihr Termin ist gebucht!</h2>
            <div style={{ backgroundColor: '#F0EEEA', border: '1px solid #E4E1DB', borderRadius: 12, padding: '14px 16px', marginBottom: 16, textAlign: 'left' }}>
              <div style={{ fontSize: 11, fontWeight: 600, color: '#101114', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 6 }}>Ihr Termin</div>
              <p style={{ fontSize: 14, fontWeight: 700, color: '#030712', marginBottom: 4 }}>
                {bookedDay?.date} um {bookedSlot} Uhr · {bService}
              </p>
              <p style={{ fontSize: 13, color: '#4b5563', margin: 0 }}>
                Wir senden eine Kalendereinladung an <strong>{bEmail}</strong>
              </p>
            </div>
            <p style={{ fontSize: 11, color: '#9ca3af', lineHeight: 1.6, marginBottom: 20, fontStyle: 'italic' }}>
              Hinweis (Build): Hierfür wird ein echtes Terminbuchungssystem (Cal.com / Calendly) benötigt, das mit dem Buchungsschritt nach dem Sichtbarkeits-Check geteilt wird. Ein einziges Verfügbarkeitssystem sollte hinter beiden Einstiegspunkten stehen.
            </p>
            <button onClick={handleClose}
              style={{ padding: '11px 28px', borderRadius: 12, border: '1.5px solid #d1d5db', backgroundColor: '#fff', color: '#030712', fontWeight: 500, fontSize: 14, cursor: 'pointer', fontFamily: 'inherit' }}>
              Schließen
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// PREISE (25.09.2026) — Die Website ist ein eigenes Produkt: drei Pakete pro Monat.
// Social-Media-Betreuung ist das Add-on: zu jedem Paket dazu — oder ganz allein.
// Das Google-Unternehmensprofil (149 € einmalig) bleibt als separater Einstieg.
// Quelle: Produktkatalog «OrtsFuchs · Каталог продуктов» vom 24.09.2026.
// ─────────────────────────────────────────────────────────────────────────────
type PackageId = 'onepager' | 'local' | 'aiplus'
type PackageOrder = { pkg: PackageId | null; social: boolean }

const PROFILE_PRICE = '149 €'

const WEBSITE_PACKAGES: { id: PackageId; tag: string; name: string; price: number; thesis: string; forWhom: string; highlightsTitle: string; highlights: string[]; includes: string[] }[] = [
  {
    id: 'onepager', tag: 'Einstieg', name: 'One Pager', price: 30,
    thesis: 'Ein professioneller Auftritt im Netz: schnell und günstig.',
    forWhom: 'Für Sie, wenn es noch gar keine Website gibt.',
    highlightsTitle: 'Für den Start',
    highlights: ['Website auf einer Seite', 'Hosting und Technik inklusive'],
    includes: ['Leistungen und Kontakt klar aufgebaut', 'Optimiert für das Smartphone'],
  },
  {
    id: 'local', tag: 'Standard', name: 'Local Website', price: 299,
    thesis: 'Ihre Website bringt jeden Monat mehr Anfragen über Google aus Ihrer Stadt und Region.',
    forWhom: 'Für Sie, wenn Kunden Sie über Google finden sollen.',
    highlightsTitle: 'Jeden Monat',
    highlights: ['3 neue Artikel zu Fragen Ihrer Kunden', 'SEO laufend aktualisiert', 'Änderungen und Betreuung'],
    includes: [
      'Ihre jetzige Website verbessert oder neu gebaut',
      'Website mit einer Seite pro Leistung und Ort',
      'Google-Unternehmensprofil eingerichtet',
      'Bericht jedes Quartal: Besucher und Anfragen',
    ],
  },
  {
    id: 'aiplus', tag: 'Premium', name: 'AI Plus', price: 499,
    thesis: 'Wir arbeiten auch außerhalb Ihrer Website, damit Google, Karten und KI-Assistenten Sie empfehlen.',
    forWhom: 'Für Sie, wenn Konkurrenten öfter empfohlen werden als Sie.',
    highlightsTitle: 'Zusätzlich zu Local Website',
    highlights: ['5 statt 3 Artikel im Monat', 'Erwähnungen und Links auf anderen Seiten', 'Google-Profil laufend gepflegt, Antworten auf Bewertungen', 'KI-Monitor und Monatsbericht'],
    includes: [
      'Automatische Bitte um Bewertung nach jedem Auftrag',
      'Verzeichnisse inkl. Bing Places und Apple Maps, überall mit gleichen Daten',
      'Jeden Monat 10 Kundenfragen an ChatGPT',
      'Dazu alles aus Local Website',
    ],
  },
]

// Rest der Leistungen eines Pakets: eingeklappt, damit die Karten gleich kompakt bleiben.
function MoreIncludes({ items }: { items: string[] }) {
  const [open, setOpen] = useState(false)
  if (!items.length) return null
  return (
    <div style={{ borderTop: '1px solid var(--divider)', paddingTop: 14 }}>
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open}
        style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, width: '100%', padding: '4px 0', background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left' }}>
        <span className="kick" style={{ fontSize: 11.5, color: 'var(--muted)' }}>Außerdem enthalten ({items.length})</span>
        <span aria-hidden style={{ width: 26, height: 26, borderRadius: 999, backgroundColor: 'var(--brand-soft)', color: 'var(--electric)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, fontWeight: 700, transform: open ? 'rotate(45deg)' : 'none', transition: 'transform .3s ease' }}>+</span>
      </button>
      {open && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 10 }}>
          {items.map(x => (
            <div key={x} style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
              {checkIcon()}<span style={{ fontSize: 14, lineHeight: 1.5, color: 'var(--muted)' }}>{x}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// Was ein Paket ausmacht: hervorgehoben über dem Trenner, der Rest darunter.
function PackageHighlights({ title, items, strong = false }: { title: string; items: string[]; strong?: boolean }) {
  return (
    <div style={{ padding: '16px 18px', borderRadius: 16, backgroundColor: strong ? 'var(--brand-soft)' : 'var(--bone)', border: `1px solid ${strong ? '#D9D6D0' : 'var(--border)'}` }}>
      <p className="kick" style={{ fontSize: 11.5, margin: '0 0 10px', color: strong ? 'var(--electric)' : 'var(--muted)' }}>{title}</p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {items.map(x => (
          <div key={x} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
            {checkIcon()}<span style={{ fontSize: 15, fontWeight: 700, lineHeight: 1.45 }}>{x}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

// Vergleichstabelle unter den Website-Paketen (/preise).
// Idee: Local Website arbeitet an Ihrer Website, AI Plus zusätzlich überall außerhalb.
type CompareCell = boolean | string
const PACKAGE_COMPARE: { group: string; rows: { label: string; cells: [CompareCell, CompareCell, CompareCell] }[] }[] = [
  {
    group: 'Ihre Website',
    rows: [
      { label: 'Ihre jetzige Website', cells: ['neu gebaut', 'verbessert oder neu gebaut', 'verbessert oder neu gebaut'] },
      { label: 'Seiten', cells: ['1 Seite', 'pro Leistung und Ort', 'pro Leistung und Ort'] },
      { label: 'Neue Artikel', cells: [false, '3 pro Monat', '5 pro Monat'] },
      { label: 'SEO laufend aktualisiert', cells: [false, true, true] },
      { label: 'Hosting und Technik', cells: [true, true, true] },
    ],
  },
  {
    group: 'Außerhalb Ihrer Website',
    rows: [
      { label: 'Google-Unternehmensprofil', cells: [false, 'eingerichtet', 'laufend gepflegt'] },
      { label: 'Bewertungen sammeln', cells: [false, false, 'nach jedem Auftrag'] },
      { label: 'Links und Erwähnungen auf anderen Seiten', cells: [false, false, true] },
      { label: 'Verzeichnisse, überall gleiche Daten', cells: [false, false, true] },
      { label: 'KI-Monitor: 10 Fragen an ChatGPT im Monat', cells: [false, false, true] },
    ],
  },
  {
    group: 'Was Sie sehen',
    rows: [
      { label: 'Bericht', cells: [false, 'jedes Quartal', 'jeden Monat, mit KI-Antworten'] },
    ],
  },
]

function PackageCompare() {
  const cell = (v: CompareCell) => v === true ? checkIcon() : v === false ? <span style={{ color: 'var(--muted)', opacity: 0.6 }}>—</span> : <span style={{ fontSize: 14, fontWeight: 600, lineHeight: 1.35 }}>{v}</span>
  const cols = 'minmax(180px, 1.4fr) repeat(3, minmax(120px, 1fr))'
  const hi = (i: number) => i === 2 ? { backgroundColor: 'var(--brand-soft)' } : {}
  return (
    <Reveal delay={0.08}>
      <style>{`@media (max-width: 640px) {
  .cmp-table { min-width: 0 !important; }
  .cmp-row { grid-template-columns: repeat(3, minmax(0, 1fr)) !important; }
  .cmp-label { grid-column: 1 / -1; padding: 12px 0 4px !important; }
  .cmp-cell { border-top: none !important; padding: 4px 8px 12px !important; }
  .cmp-cell span { font-size: 13px !important; }
  .cmp-blank { display: none; }
  .cmp-head { padding: 10px 8px !important; }
}`}</style>
      <div className="d-card-flat" style={{ marginTop: 'clamp(12px, 1.4vw, 18px)', padding: 'clamp(22px, 2.4vw, 32px)', border: '1px solid var(--border)' }}>
        <h2 className="display" style={{ fontSize: 'clamp(21px, 1.9vw, 27px)', lineHeight: 1.2, margin: '0 0 8px' }}>{accent('Pakete im Vergleich')}</h2>
        <p style={{ fontSize: 15, lineHeight: 1.6, color: 'var(--muted)', margin: '0 0 20px', maxWidth: 640 }}>Local Website arbeitet an Ihrer Website. AI Plus arbeitet zusätzlich überall dort, wo man Sie sonst noch sucht: im Google-Profil, in Verzeichnissen, auf anderen Seiten und in der KI-Suche.</p>
        <div style={{ overflowX: 'auto', margin: '0 -4px' }}>
          <div role="table" aria-label="Pakete im Vergleich" className="cmp-table" style={{ minWidth: 620, padding: '0 4px' }}>
            <div role="row" className="cmp-row" style={{ display: 'grid', gridTemplateColumns: cols, alignItems: 'end' }}>
              <span role="columnheader" className="cmp-blank" />
              {WEBSITE_PACKAGES.map((p, i) => (
                <div role="columnheader" key={p.id} className="cmp-head" style={{ padding: '12px 14px', borderRadius: '14px 14px 0 0', ...hi(i) }}>
                  <div style={{ fontWeight: 700, fontSize: 15 }}>{p.name}</div>
                  <div style={{ fontSize: 13, color: 'var(--muted)' }}>{p.price} € / Monat</div>
                </div>
              ))}
            </div>
            {PACKAGE_COMPARE.map(g => (
              <div key={g.group} role="rowgroup">
                <div role="row" className="cmp-row" style={{ display: 'grid', gridTemplateColumns: cols }}>
                  <span role="cell" className="eyebrow cmp-label" style={{ fontSize: 11, color: 'var(--electric)', padding: '18px 0 8px' }}>{g.group}</span>
                  {[0, 1, 2].map(i => <span key={i} role="cell" className="cmp-blank" style={hi(i)} />)}
                </div>
                {g.rows.map(r => (
                  <div role="row" key={r.label} className="cmp-row" style={{ display: 'grid', gridTemplateColumns: cols, alignItems: 'stretch' }}>
                    <span role="rowheader" className="cmp-label" style={{ fontSize: 14.5, lineHeight: 1.45, padding: '11px 12px 11px 0', borderTop: '1px solid var(--line)' }}>{r.label}</span>
                    {r.cells.map((v, i) => (
                      <span role="cell" key={i} className="cmp-cell" style={{ display: 'flex', alignItems: 'center', padding: '11px 14px', borderTop: '1px solid var(--line)', ...hi(i) }}>{cell(v)}</span>
                    ))}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </Reveal>
  )
}

const SOCIAL_ADDON = {
  name: 'Social-Media-Betreuung', price: 199,
  thesis: 'Regelmäßig präsent in sozialen Netzwerken, ohne selbst planen und posten zu müssen.',
  includes: [
    'Ein Hauptkanal nach Wahl: dort, wo Ihre Kunden sind',
    'Beratungsgespräch zum Start: Ziele, Leistungen, Einsatzgebiet',
    'Zielgruppenanalyse: wer Ihre Kunden sind und was sie sehen wollen',
    'Positionierung: wofür man Ihren Betrieb kennen soll',
    'Analyse Ihres bestehenden Profils oder Aufbau von null',
    'Profil-Optimierung: Name, Bio, Kategorie, Kontakt-Buttons und Highlights, damit man Sie in der Suche findet und sofort versteht, wer Sie sind',
    'Redaktionsplan jeden Monat zur Freigabe',
    '3 Beiträge pro Woche und 3 Stories am Tag (wo der Kanal Stories hat)',
    'Weitere Kanäle auf Wunsch gegen Aufpreis',
  ],
}

function useEscape(onClose: () => void) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
}

const orderInput: React.CSSProperties = { width: '100%', padding: '11px 13px', border: '1px solid rgba(16,17,20,0.14)', borderRadius: 12, fontSize: 14, fontFamily: 'inherit', outline: 'none', marginBottom: 8, boxSizing: 'border-box', color: 'var(--ink)', backgroundColor: '#fff' }

function OrderShell({ onClose, children }: { onClose: () => void; children: React.ReactNode }) {
  useEscape(onClose)
  return (
    <div onClick={onClose} className="order-overlay"
      style={{ position: 'fixed', inset: 0, zIndex: 200, backgroundColor: 'rgba(16,17,20,0.55)', backdropFilter: 'blur(6px)', WebkitBackdropFilter: 'blur(6px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, overflowY: 'auto' }}>
      <div role="dialog" aria-modal="true" aria-labelledby="order-title" onClick={e => e.stopPropagation()}
        style={{ backgroundColor: '#fff', color: 'var(--ink)', borderRadius: 24, boxShadow: '0 40px 90px rgba(16,17,20,0.35)', maxWidth: 540, width: '100%', padding: 'clamp(22px, 4vw, 34px)', position: 'relative', margin: 'auto' }}>
        <button onClick={onClose} aria-label="Schließen" style={{ position: 'absolute', top: 14, right: 14, background: 'none', border: 'none', cursor: 'pointer', color: '#5c5c5c', lineHeight: 1, padding: 4 }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M18 6L6 18" /><path d="M6 6l12 12" /></svg>
        </button>
        {children}
      </div>
    </div>
  )
}

function OrderRow({ label, value, unit }: { label: string; value: string; unit: string }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, fontSize: 13.5 }}>
      <span>{label}</span>
      <strong style={{ whiteSpace: 'nowrap' }}>{value} <span style={{ fontWeight: 500, color: 'var(--muted)' }}>{unit}</span></strong>
    </div>
  )
}

function OrderDone({ name, contact, summary, onClose }: { name: string; contact: string; summary: React.ReactNode; onClose: () => void }) {
  return (
    <div style={{ textAlign: 'center', padding: '8px 0' }}>
      <div style={{ width: 52, height: 52, borderRadius: '50%', backgroundColor: '#F0EEEA', color: '#101114', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px', fontSize: 24, fontWeight: 700 }}>✓</div>
      <h2 id="order-title" style={{ fontWeight: 700, fontSize: 21, margin: '0 0 10px' }}>Danke, {name.trim()}!</h2>
      <p style={{ fontSize: 14, color: 'var(--muted)', lineHeight: 1.7, margin: '0 0 16px' }}>
        Wir melden uns unter <strong style={{ color: 'var(--ink)' }}>{contact}</strong> und besprechen alles Weitere mit Ihnen.
      </p>
      <div style={{ textAlign: 'left', marginBottom: 18 }}>{summary}</div>
      <button type="button" onClick={onClose} style={{ padding: '10px 26px', borderRadius: 999, border: '1px solid rgba(16,17,20,0.15)', backgroundColor: '#fff', fontWeight: 500, fontSize: 14, cursor: 'pointer', fontFamily: 'inherit' }}>Schließen</button>
    </div>
  )
}

function SendButton({ enabled, onSend, label = 'Anfrage senden' }: { enabled: boolean; onSend: () => void; label?: string }) {
  return (
    <>
      <button type="button" disabled={!enabled} onClick={() => enabled && onSend()}
        style={{ width: '100%', marginTop: 16, padding: '13px 20px', borderRadius: 999, border: 'none', backgroundColor: enabled ? '#101114' : '#e5e7eb', color: enabled ? '#fff' : '#9ca3af', fontWeight: 600, fontSize: 14.5, cursor: enabled ? 'pointer' : 'default', fontFamily: 'inherit' }}>
        {label}
      </button>
      <p style={{ fontSize: 11.5, color: '#9ca3af', lineHeight: 1.6, margin: '10px 0 0' }}>
        Die Anfrage ist noch keine Bestellung. Wir klären alles persönlich mit Ihnen, bevor Kosten entstehen.
      </p>
    </>
  )
}

// Schritt 2 einer Paket-Anfrage: Konto anlegen/anmelden auf /anfrage (src/check/OrderPage.tsx).
function goToOrder(pkg: PackageId | 'profile' | null, social: boolean, web?: PackageId) {
  const sp = new URLSearchParams()
  if (pkg) sp.set('pkg', pkg)
  if (web) sp.set('web', web)
  if (social) sp.set('social', '1')
  sp.set('from', window.location.pathname)
  window.location.href = `/anfrage?${sp.toString()}`
}

/** Positionen einer Anfrage aus den URL-Parametern — Preise immer aus dem Katalog, nie aus der URL. */
function orderItemsFromUrl(): OrderItem[] {
  const sp = new URLSearchParams(window.location.search)
  const pkg = sp.get('pkg')
  const items: OrderItem[] = []
  if (pkg === 'profile') items.push({ id: 'profile', name: PROFILE_PACKAGE.name, price: PROFILE_PACKAGE.price, unit: 'einmalig' })
  const web = WEBSITE_PACKAGES.find(p => p.id === pkg) ?? (pkg === 'profile' ? WEBSITE_PACKAGES.find(p => p.id === sp.get('web')) : undefined)
  if (web) items.push({ id: web.id, name: web.name, price: web.price, unit: 'pro Monat' })
  if (sp.get('social') === '1') items.push({ id: 'social', name: SOCIAL_ADDON.name, price: SOCIAL_ADDON.price, unit: 'pro Monat' })
  return items
}

// Google-Unternehmensprofil — einmalige Einrichtung, ohne Website-Kopplung.
function ProfileOrderModal({ onClose, initialSocial = false, initialWeb = false }: { onClose: () => void; initialSocial?: boolean; initialWeb?: boolean }) {
  const [social, setSocial] = useState(initialSocial)
  const [web, setWeb] = useState(initialWeb)
  const onePager = WEBSITE_PACKAGES.find(w => w.id === 'onepager')!
  const summary = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, backgroundColor: '#F7F6F4', border: '1px solid #E4E1DB', borderRadius: 14, padding: '12px 16px' }}>
      <OrderRow label="Google-Unternehmensprofil" value={PROFILE_PRICE} unit="einmalig" />
      {social && <OrderRow label={SOCIAL_ADDON.name} value={`${SOCIAL_ADDON.price} €`} unit="pro Monat" />}
      {web && <OrderRow label={onePager.name} value={`${onePager.price} €`} unit="pro Monat" />}
    </div>
  )
  return (
    <OrderShell onClose={onClose}>
        <>
          <p className="eyebrow" style={{ fontSize: 9.5, color: 'var(--electric)', marginBottom: 10 }}>Einmalige Einrichtung</p>
          <h2 id="order-title" style={{ fontWeight: 700, fontSize: 22, letterSpacing: '-0.02em', margin: '0 0 6px', paddingRight: 28 }}>Google-Unternehmensprofil einrichten</h2>
          <p style={{ fontSize: 14, color: 'var(--muted)', lineHeight: 1.6, margin: '0 0 18px' }}>
            <strong style={{ color: 'var(--ink)' }}>{PROFILE_PRICE} einmalig</strong>. Wir erstellen oder optimieren Ihr Profil. Im nächsten Schritt legen Sie Ihren Kundenbereich an oder melden sich an.
          </p>
          <p className="eyebrow" style={{ fontSize: 9.5, color: 'rgba(16,17,20,0.45)', marginBottom: 8 }}>Optional dazu · monatlich</p>
          <label style={{ display: 'flex', gap: 12, alignItems: 'flex-start', cursor: 'pointer', padding: '11px 14px', borderRadius: 14, marginBottom: 14, border: `1px solid ${social ? '#101114' : 'rgba(16,17,20,0.12)'}`, backgroundColor: social ? '#F3F1EE' : '#fff', transition: 'all 0.2s ease' }}>
            <input type="checkbox" checked={social} onChange={() => setSocial(!social)} style={{ width: 18, height: 18, marginTop: 1, accentColor: '#101114', flexShrink: 0 }} />
            <span style={{ flex: 1, minWidth: 0 }}>
              <span style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
                <span style={{ fontWeight: 600, fontSize: 14.5 }}>{SOCIAL_ADDON.name}</span>
                <span style={{ fontWeight: 700, fontSize: 14.5, whiteSpace: 'nowrap' }}>{SOCIAL_ADDON.price} € <span style={{ fontWeight: 500, fontSize: 12.5, color: 'var(--muted)' }}>pro Monat</span></span>
              </span>
              <span style={{ display: 'block', fontSize: 12.5, lineHeight: 1.55, color: 'var(--muted)', marginTop: 3 }}>{SOCIAL_ADDON.thesis}</span>
            </span>
          </label>
          <label style={{ display: 'flex', gap: 12, alignItems: 'flex-start', cursor: 'pointer', padding: '11px 14px', borderRadius: 14, marginBottom: 14, border: `1px solid ${web ? '#101114' : 'rgba(16,17,20,0.12)'}`, backgroundColor: web ? '#F3F1EE' : '#fff', transition: 'all 0.2s ease' }}>
            <input type="checkbox" checked={web} onChange={() => setWeb(!web)} style={{ width: 18, height: 18, marginTop: 1, accentColor: '#101114', flexShrink: 0 }} />
            <span style={{ flex: 1, minWidth: 0 }}>
              <span style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
                <span style={{ fontWeight: 600, fontSize: 14.5 }}>{onePager.name}</span>
                <span style={{ fontWeight: 700, fontSize: 14.5, whiteSpace: 'nowrap' }}>{onePager.price} € <span style={{ fontWeight: 500, fontSize: 12.5, color: 'var(--muted)' }}>pro Monat</span></span>
              </span>
              <span style={{ display: 'block', fontSize: 12.5, lineHeight: 1.55, color: 'var(--muted)', marginTop: 3 }}>{onePager.thesis}</span>
            </span>
          </label>
          {summary}
          <p style={{ fontSize: 13, lineHeight: 1.6, color: 'var(--muted)', margin: '12px 0 0' }}>
            Tipp: In den Website-Paketen Local Website und AI Plus ist das Google-Profil bereits enthalten. Wechseln Sie innerhalb von 60 Tagen zu Local Website, rechnen wir die 149 € auf den ersten Monat an.{' '}
            <a href={'/preise'} onClick={onClose} className="ul" style={{ color: 'var(--electric)', fontWeight: 600 }}>Pakete ansehen →</a>
          </p>
          <SendButton enabled label="Weiter" onSend={() => goToOrder('profile', social, web ? 'onepager' : undefined)} />
        </>
    </OrderShell>
  )
}

// Website-Paket und/oder Social Media. Ein Paket (oder keins) + Social Media als Häkchen.
function PackageOrderModal({ initial, onClose }: { initial: PackageOrder; onClose: () => void }) {
  const [pkg, setPkg] = useState<PackageId | null>(initial.pkg)
  const [social, setSocial] = useState(initial.social)
  const chosen = WEBSITE_PACKAGES.find(p => p.id === pkg)
  const total = (chosen?.price ?? 0) + (social ? SOCIAL_ADDON.price : 0)
  const canSend = total > 0

  const option = (on: boolean, onToggle: () => void, title: string, price: number, note: string, type: 'radio' | 'checkbox') => (
    <label key={title} style={{ display: 'flex', gap: 12, alignItems: 'flex-start', cursor: 'pointer', padding: '11px 14px', borderRadius: 14, border: `1px solid ${on ? '#101114' : 'rgba(16,17,20,0.12)'}`, backgroundColor: on ? '#F3F1EE' : '#fff', transition: 'all 0.2s ease' }}>
      <input type={type} name={type === 'radio' ? 'rag-package' : undefined} checked={on} onChange={onToggle} onClick={type === 'radio' && on ? onToggle : undefined}
        style={{ width: 18, height: 18, marginTop: 1, accentColor: '#101114', flexShrink: 0 }} />
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
          <span style={{ fontWeight: 600, fontSize: 14.5 }}>{title}</span>
          <span style={{ fontWeight: 700, fontSize: 14.5, whiteSpace: 'nowrap' }}>{price} € <span style={{ fontWeight: 500, fontSize: 12.5, color: 'var(--muted)' }}>pro Monat</span></span>
        </span>
        <span style={{ display: 'block', fontSize: 12.5, lineHeight: 1.55, color: 'var(--muted)', marginTop: 3 }}>{note}</span>
      </span>
    </label>
  )

  const summary = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, backgroundColor: '#F7F6F4', border: '1px solid #E4E1DB', borderRadius: 14, padding: '12px 16px' }}>
      {chosen && <OrderRow label={chosen.name} value={`${chosen.price} €`} unit="pro Monat" />}
      {social && <OrderRow label={SOCIAL_ADDON.name} value={`${SOCIAL_ADDON.price} €`} unit="pro Monat" />}
      {total === 0
        ? <span style={{ fontSize: 13, color: 'var(--muted)' }}>Wählen Sie ein Paket oder Social Media.</span>
        : (chosen && social) && <div style={{ borderTop: '1px solid #E4E1DB', paddingTop: 6 }}><OrderRow label="Gesamt" value={`${total} €`} unit="pro Monat" /></div>}
    </div>
  )

  return (
    <OrderShell onClose={onClose}>
        <>
          <p className="eyebrow" style={{ fontSize: 9.5, color: 'var(--electric)', marginBottom: 10 }}>Monatliches Paket</p>
          <h2 id="order-title" style={{ fontWeight: 700, fontSize: 22, letterSpacing: '-0.02em', margin: '0 0 6px', paddingRight: 28 }}>Paket anfragen</h2>
          <p style={{ fontSize: 14, color: 'var(--muted)', lineHeight: 1.6, margin: '0 0 16px' }}>
            Wählen Sie eine Website, Social Media können Sie dazu nehmen oder allein buchen.
          </p>

          <p className="eyebrow" style={{ fontSize: 9.5, color: 'rgba(16,17,20,0.45)', marginBottom: 8 }}>Website</p>
          <div style={{ display: 'grid', gap: 8, marginBottom: 14 }}>
            {WEBSITE_PACKAGES.map(p => option(pkg === p.id, () => setPkg(pkg === p.id ? null : p.id), p.name, p.price, p.thesis, 'radio'))}
          </div>
          <p className="eyebrow" style={{ fontSize: 9.5, color: 'rgba(16,17,20,0.45)', marginBottom: 8 }}>{pkg ? 'Dazu' : 'Oder allein'}</p>
          <div style={{ display: 'grid', gap: 8, marginBottom: 16 }}>
            {option(social, () => setSocial(!social), SOCIAL_ADDON.name, SOCIAL_ADDON.price, SOCIAL_ADDON.thesis, 'checkbox')}
          </div>

          {summary}
          <SendButton enabled={canSend} label="Weiter" onSend={() => goToOrder(pkg, social)} />
        </>
    </OrderShell>
  )
}

// Google-Profil als eigenes Einmal-Paket in der Preisliste.
const PROFILE_PACKAGE = {
  tag: 'Einmalig', name: 'Google-Profil schlüsselfertig', price: 149,
  thesis: 'Ihr Profil bei Google Maps und in der Google-Suche: fertig eingerichtet, ohne Abo.',
  /** Angebot 23.10.2026: Anrechnung beim Wechsel zu Local Website (1. Monat 150 € statt 299 €). */
  upgrade: 'Wechseln Sie innerhalb von 60 Tagen zu Local Website, rechnen wir die 149 € auf den ersten Monat an.',
  includes: [
    'Neues Profil anlegen oder bestehendes übernehmen und bereinigen',
    'Bestätigung bei Google: das Profil gehört Ihnen',
    'Haupt- und Zusatzkategorien',
    'Leistungen mit Beschreibung und Einsatzgebiet',
    'Beschreibung, Öffnungszeiten, Telefon und Link zur Website',
    'Logo, Titelbild und Ihre ersten Fotos',
    'Link und QR-Code, mit denen Kunden Sie bewerten',
  ],
}

// Kontur-Nummer wie in den Kanalblöcken der Startseite (01 KI-Suche … 04 Social Media).
function OutlineNum({ n, dark = false, size = 'clamp(40px, 4vw, 56px)' }: { n: number | string; dark?: boolean; size?: string }) {
  return (
    // Nummern sind im Stil D verboten — nur noch ein neutraler Marker (nicht mehr eingebunden).
    <span aria-hidden data-n={String(n)} className="d-tile d-tile-sm" style={{ fontSize: size, opacity: dark ? 0.8 : 1 }}><ChannelIcon kind="plus" /></span>
  )
}

function PriceTag({ children, dark = false }: { children: React.ReactNode; dark?: boolean }) {
  return <span className="eyebrow" style={{ fontSize: 11, padding: '6px 11px', borderRadius: 999, backgroundColor: dark ? 'rgba(255,255,255,0.18)' : 'var(--brand-soft)', color: dark ? '#fff' : 'var(--electric)' }}>{children}</span>
}

// Preisliste für die Seite /preise: oben das Google-Profil (einmalig) über die volle Breite,
// darunter drei Website-Pakete (monatlich), dann Social Media als Add-on (auch einzeln).
function Pricing() {
  const [order, setOrder] = useState<PackageOrder | null>(null)
  const [profile, setProfile] = useState(false)
  const [profileSocial, setProfileSocial] = useState(false)
  return (
    <>
      {order && <PackageOrderModal initial={order} onClose={() => setOrder(null)} />}
      {profile && <ProfileOrderModal initialSocial={profileSocial} onClose={() => setProfile(false)} />}
      <style>{`@media (max-width: 900px) { .price-addon, .price-profile { grid-template-columns: 1fr !important; } }
@media (max-width: 560px) { .price-profile-list { grid-template-columns: 1fr !important; } }`}</style>
      <section id="pakete" style={{ backgroundColor: 'var(--bone)', padding: 'clamp(24px, 4vw, 56px) var(--rx-edge) clamp(56px, 6vw, 88px)' }}>
        <div style={{ ...SHELL }}>

          {/* 01 — Google-Profil schlüsselfertig, volle Breite */}
          <Reveal>
            <article className="price-profile d-card" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 0.9fr) minmax(0, 1.1fr)', gap: 'clamp(24px, 4vw, 64px)', alignItems: 'center', padding: 'clamp(24px, 3.2vw, 44px)' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 'clamp(14px, 1.6vw, 20px)', marginBottom: 20 }}>
                  <IconTile kind="maps" />
                  <PriceTag>{PROFILE_PACKAGE.tag}</PriceTag>
                </div>
                <h2 className="display" style={{ fontSize: 'clamp(24px, 2.4vw, 34px)', lineHeight: 1.15, margin: '0 0 12px' }}>{PROFILE_PACKAGE.name}</h2>
                <p style={{ fontSize: 15.5, lineHeight: 1.65, color: 'var(--muted)', margin: '0 0 18px', maxWidth: 440 }}>{PROFILE_PACKAGE.thesis}</p>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 10, cursor: 'pointer', padding: '9px 14px', borderRadius: 999, marginBottom: 22, border: `1px solid ${profileSocial ? '#101114' : 'rgba(16,17,20,0.14)'}`, backgroundColor: profileSocial ? '#F3F1EE' : '#fff', fontSize: 14, transition: 'all 0.2s ease' }}>
                  <input type="checkbox" checked={profileSocial} onChange={() => setProfileSocial(!profileSocial)} style={{ width: 17, height: 17, margin: 0, accentColor: '#101114' }} />
                  <span>+ {SOCIAL_ADDON.name}</span>
                  <strong style={{ whiteSpace: 'nowrap' }}>{SOCIAL_ADDON.price} €/Monat</strong>
                </label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px 22px', flexWrap: 'wrap' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'baseline', gap: 6 }}>
                    <span className="display" style={{ fontSize: 'clamp(36px, 3.4vw, 46px)', lineHeight: 1 }}>{PROFILE_PACKAGE.price} €</span>
                    <span style={{ fontSize: 14, color: 'var(--muted)' }}>einmalig</span>
                  </span>
                  <button type="button" onClick={() => setProfile(true)} className="btn btn-md btn-electric">Paket anfragen <span className="arw">→</span></button>
                </div>
                <p style={{ fontSize: 13.5, lineHeight: 1.6, color: 'var(--muted)', margin: '16px 0 0', maxWidth: 440 }}>{PROFILE_PACKAGE.upgrade}</p>
              </div>
              <div className="price-profile-list" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', columnGap: 'clamp(16px, 2vw, 32px)' }}>
                {PROFILE_PACKAGE.includes.map(it => (
                  <div key={it} style={{ display: 'flex', gap: 12, alignItems: 'flex-start', padding: '12px 0', borderTop: '1px solid var(--line)' }}>
                    {checkIcon()}<span style={{ fontSize: 14.5, lineHeight: 1.5 }}>{it}</span>
                  </div>
                ))}
              </div>
            </article>
          </Reveal>

          {/* 02–04 — Website-Pakete */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(270px, 1fr))', gap: 'clamp(12px, 1.4vw, 18px)', marginTop: 'clamp(12px, 1.4vw, 18px)' }}>
            {WEBSITE_PACKAGES.map((p, i) => {
              const dark = false
              const top = p.id === 'aiplus'
              return (
                <Reveal key={p.id} delay={0.06 * i}>
                  <article className={top ? 'd-card' : 'd-card-flat'} style={{ height: '100%', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', padding: 'clamp(22px, 2.4vw, 32px)', color: 'var(--ink)', border: top ? '2px solid var(--electric)' : '1px solid var(--border)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 20 }}>
                      <IconTile kind={p.id === 'aiplus' ? 'ki' : 'website'} small />
                      <PriceTag dark={dark}>{p.tag}</PriceTag>
                    </div>
                    <h2 className="display" style={{ fontSize: 'clamp(21px, 1.9vw, 27px)', lineHeight: 1.15, margin: '0 0 10px' }}>{p.name}</h2>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginBottom: 14 }}>
                      <span className="display" style={{ fontSize: 'clamp(34px, 3.2vw, 44px)', lineHeight: 1 }}>{p.price} €</span>
                      <span style={{ fontSize: 14, color: dark ? 'rgba(255,255,255,0.55)' : 'var(--muted)' }}>/ Monat</span>
                    </div>
                    <p style={{ fontSize: 15, lineHeight: 1.6, color: dark ? 'rgba(255,255,255,0.7)' : 'var(--muted)', margin: '0 0 12px' }}>{p.thesis}</p>
                    <p style={{ fontSize: 13.5, fontWeight: 600, lineHeight: 1.45, color: 'var(--electric)', margin: '0 0 18px' }}>{p.forWhom}</p>
                    <PackageHighlights title={p.highlightsTitle} items={p.highlights} strong={top} />
                    <div style={{ margin: '16px 0 22px' }}><MoreIncludes items={p.includes} /></div>
                    <button type="button" onClick={() => setOrder({ pkg: p.id, social: false })} className={`btn btn-md ${top ? 'btn-electric' : 'btn-ink'}`} style={{ marginTop: 'auto', alignSelf: 'flex-start' }}>
                      Paket anfragen <span className="arw">→</span>
                    </button>
                  </article>
                </Reveal>
              )
            })}
          </div>

          <PackageCompare />

          {/* + — Social Media, Add-on oder einzeln */}
          <Reveal delay={0.1}>
            <div className="price-addon" style={{ marginTop: 'clamp(12px, 1.4vw, 18px)', display: 'grid', gridTemplateColumns: 'minmax(0, 0.9fr) minmax(0, 1.1fr) auto', gap: 'clamp(20px, 3vw, 48px)', alignItems: 'center', padding: 'clamp(24px, 2.4vw, 32px)', borderRadius: 24, backgroundColor: 'var(--brand-soft)', border: '1px dashed #D9D6D0' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 'clamp(14px, 1.6vw, 20px)', marginBottom: 16 }}>
                  <span className="d-tile" style={{ backgroundColor: '#fff' }}><ChannelIcon kind="social" /></span>
                  <PriceTag>Add-on · auch einzeln</PriceTag>
                </div>
                <h2 className="display" style={{ fontSize: 'clamp(20px, 1.8vw, 25px)', lineHeight: 1.2, margin: '0 0 8px' }}>{SOCIAL_ADDON.name}</h2>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
                  <span className="display" style={{ fontSize: 30, lineHeight: 1 }}>{SOCIAL_ADDON.price} €</span>
                  <span style={{ fontSize: 14, color: 'var(--muted)' }}>/ Monat</span>
                </div>
              </div>
              <div>
                <p style={{ fontSize: 15, lineHeight: 1.6, color: 'var(--muted)', margin: '0 0 12px' }}>{SOCIAL_ADDON.thesis} Zu jedem Website-Paket dazu, oder ganz ohne Website.</p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {SOCIAL_ADDON.includes.map(it => (
                    <span key={it} style={{ fontSize: 13, fontWeight: 600, padding: '6px 11px', borderRadius: 999, backgroundColor: '#fff' }}>{it}</span>
                  ))}
                </div>
              </div>
              <button type="button" onClick={() => setOrder({ pkg: null, social: true })} className="btn btn-md btn-electric" style={{ whiteSpace: 'nowrap' }}>
                Social Media anfragen <span className="arw">→</span>
              </button>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  )
}

function PreisePage() {
  usePageMeta(
    'Preise: Google-Profil, Websites und Social Media | OrtsFuchs',
    'Google-Profil einmalig 149 €. Websites als Monatspaket ab 30 €, Social-Media-Betreuung 199 € im Monat. Alle Preise netto, ohne versteckte Kosten.',
  )
  return (
    <>
      <Nav />
      <main id="inhalt">
      <ContentHero
        crumbs={[{ label: 'Start', href: '/' }, { label: 'Preise' }]}
        kicker="PREISE"
        title={<>Klare Preise für Ihre <span className="serif italic-serif">lokale Sichtbarkeit</span></>}
        sub="Starten Sie mit dem Google-Profil, wählen Sie eine Website als Monatspaket, und nehmen Sie Social Media dazu oder einzeln."
      />
      <Pricing />
      <PriceFacts />
      <ContentCTA />
      </main>
      <Footer />
    </>
  )
}

// «Gut zu wissen» unter den Preisen: USt., Laufzeit, was dem Kunden gehört (Quelle: src/company.ts → TERMS).
function PriceFacts() {
  return (
    <section id="gut-zu-wissen" style={{ backgroundColor: 'var(--bone)', padding: '0 var(--rx-edge) clamp(40px, 5vw, 64px)' }}>
      <div style={{ ...SHELL }}>
        <Kicker>Gut zu wissen</Kicker>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16, marginTop: 18 }}>
          {PRICE_FACTS.map(([t, b]) => (
            <div key={t} className="d-card" style={{ padding: 'clamp(20px, 2.4vw, 28px)' }}>
              <h2 className="display" style={{ fontSize: 18, margin: '0 0 8px' }}>{t}</h2>
              <p style={{ fontSize: 15, lineHeight: 1.7, color: 'var(--muted)', margin: 0 }}>{b}</p>
            </div>
          ))}
        </div>
        <p style={{ fontSize: 14, color: 'var(--muted)', margin: '16px 0 0' }}>Alle Details in unseren <a href="/agb" className="d-link">AGB</a>.</p>
      </div>
    </section>
  )
}

// Impressum, Datenschutz, AGB — Texte in src/legal/LegalPages.tsx, Firmendaten in src/company.ts.
const LEGAL = {
  impressum: { title: 'Impressum', meta: 'Impressum von OrtsFuchs: Anbieter, Kontakt, Registerangaben.', Body: ImpressumBody },
  datenschutz: { title: 'Datenschutzerklärung', meta: 'Welche Daten OrtsFuchs auf der Website und im Kundenbereich verarbeitet, wozu und welche Rechte Sie haben. Keine Tracking-Cookies.', Body: DatenschutzBody },
  agb: { title: 'Allgemeine Geschäftsbedingungen', meta: 'AGB von OrtsFuchs für Unternehmen: Vertragsschluss, Laufzeit, Preise, was Ihnen bei Vertragsende gehört.', Body: AgbBody },
} as const
type LegalKind = keyof typeof LEGAL

function LegalPage({ kind }: { kind: LegalKind }) {
  const { title, meta, Body } = LEGAL[kind]
  usePageMeta(`${title} | OrtsFuchs`, meta)
  return (
    <>
      <Nav />
      <main id="inhalt">
        <ContentHero crumbs={[{ label: 'Start', href: '/' }, { label: title }]} kicker="RECHTLICHES" title={title} sub={`Stand: ${LEGAL_UPDATED}`} />
        <section style={{ backgroundColor: 'var(--paper)', padding: 'clamp(48px, 6vw, 80px) var(--rx-edge)' }}>
          <div style={{ ...SHELL }}><div style={{ maxWidth: 780 }}>
            {!isServer && getLang() === 'ru' && <p style={{ fontSize: 14, fontWeight: 600, margin: '0 0 24px' }}>Die Texte unten sind rechtlich nur auf Deutsch verbindlich.</p>}
            <Body />
          </div></div>
        </section>
      </main>
      <Footer />
    </>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// ROUTING HELPERS — plain-anchor navigation, no router lib. A link to a page
// anchor needs "/#anchor" from a standalone service page, but "#anchor" when
// already on the homepage.
// ─────────────────────────────────────────────────────────────────────────────
function isHomePath() {
  return typeof window === 'undefined' || window.location.pathname === '/'
}
function homeHref(anchor: string) {
  return isHomePath() ? `#${anchor}` : `/#${anchor}`
}

// ─────────────────────────────────────────────────────────────────────────────
// NAV
// ─────────────────────────────────────────────────────────────────────────────
function linkHref(target: string) {
  return target.startsWith('/') ? target : homeHref(target)
}

/** Aufklappmenü «Wo man Sie sucht» in der Recto-Kopfzeile (Hover, Fokus oder Klick; Esc schließt). */
function ServicesNavDropdown() {
  const [open, setOpen] = useState(false)
  // Kleine Schließverzögerung: der Zeiger darf die Lücke zwischen Link und Panel überqueren.
  const closeTimer = useRef<number | null>(null)
  const show = () => { if (closeTimer.current) window.clearTimeout(closeTimer.current); setOpen(true) }
  const hide = () => { if (closeTimer.current) window.clearTimeout(closeTimer.current); closeTimer.current = window.setTimeout(() => setOpen(false), 180) }
  useEffect(() => () => { if (closeTimer.current) window.clearTimeout(closeTimer.current) }, [])
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])
  return (
    <div className={`rx-menu${open ? ' is-open' : ''}`} onMouseEnter={show} onMouseLeave={hide}
      onFocus={show} onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) hide() }}>
      <a href="/leistungen" className="rx-menu-trigger" aria-expanded={open} aria-haspopup="true"
        onClick={e => { if (window.matchMedia('(hover: none)').matches && !open) { e.preventDefault(); setOpen(true) } }}>
        Wo man Sie sucht
        <svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden="true"><path d="M2 3.5l3 3 3-3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </a>
      <div className="rx-menu-bridge">
        <div className="rx-menu-panel">
          {modules.map(m => (
            <a key={m.slug} href={`/leistungen/${m.slug}`} className="rx-menu-item">
              <span className="rx-menu-icon"><ChannelIcon kind={channelKindOf(m.slug)} size={19} /></span>
              <span>
                <strong>{m.label}</strong>
                <small>{m.sentence}</small>
              </span>
            </a>
          ))}
          <a href="/leistungen" className="rx-menu-all">Überblick <span aria-hidden="true">→</span></a>
        </div>
      </div>
    </div>
  )
}

/** Navigation der Kopfzeile: Leistungen (Aufklappmenü), Preise, Ratgeber. */
function HeaderMenu() {
  return (
    <>
      <ServicesNavDropdown />
      <a href="/preise">Preise</a>
      <a href="/ratgeber">Ratgeber</a>
    </>
  )
}


function Nav() {
  // Recto-Kopfzeile wie auf der Startseite (src/home/SiteHeader.tsx). Auf Unterseiten führen die
  // Menüpunkte direkt zu den Leistungsseiten. responsiveCSS bleibt hier, weil es auf JEDER Seite mit
  // Navigation gebraucht wird (Footer-Raster, Leistungsseiten, /start …).
  return (
    <>
      <style>{responsiveCSS}</style>
      <SiteHeader menu={<HeaderMenu />} />
    </>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// HERO
// ─────────────────────────────────────────────────────────────────────────────
// Live-looking Maps ranking that lifts "your business" from #14 to #1 on a loop.
function RankPanel() {
  const [won, setWon] = useState(false)
  useEffect(() => {
    const id = setInterval(() => setWon(v => !v), 4200)
    return () => clearInterval(id)
  }, [])

  const comps = [
    { name: 'Mitbewerber Nr. 1', rating: '4,9', reviews: '338' },
    { name: 'Mitbewerber Nr. 2', rating: '4,8', reviews: '213' },
    { name: 'Mitbewerber Nr. 3', rating: '4,7', reviews: '185' },
  ]
  const H = 72
  const youIndex = won ? 0 : 3
  const rows = [
    ...comps.map((c, i) => ({ ...c, you: false, pos: won ? i + 1 : i })),
    { name: 'Ihr Unternehmen', rating: won ? '4,9' : '2,8', reviews: won ? '214' : '14', you: true, pos: youIndex },
  ]

  return (
    <div className="floaty" style={{ position: 'relative', width: '100%', maxWidth: 370 }}>
      <div style={{
        position: 'relative', backgroundColor: '#fff', borderRadius: 24, padding: 16,
        boxShadow: '0 40px 90px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.08)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '11px 14px', borderRadius: 999, backgroundColor: '#F2F2F5', marginBottom: 14 }}>
          <GMapsLogo />
          <span style={{ fontSize: 13, color: '#6A6C73', fontWeight: 500 }}>Dienstleister in meiner Nähe</span>
          <span className="blink" style={{ width: 1.5, height: 14, backgroundColor: 'var(--electric)', marginLeft: 'auto' }} />
        </div>

        <div style={{ position: 'relative', height: H * 4 }}>
          {rows.map(r => (
            <div key={r.name} style={{
              position: 'absolute', left: 0, right: 0, top: 0, height: H - 8,
              transform: `translateY(${r.pos * H}px)`,
              transition: `transform 0.95s ${EASE}, background-color 0.6s ease, box-shadow 0.6s ease`,
              display: 'flex', alignItems: 'center', gap: 12, padding: '0 14px',
              borderRadius: 16,
              backgroundColor: r.you ? (won ? '#F0EEEA' : '#FBFAF8') : '#FBFAF8',
              boxShadow: r.you && won ? 'inset 0 0 0 1.5px var(--electric)' : 'inset 0 0 0 1px rgba(16,17,20,0.06)',
              opacity: r.you ? 1 : won ? 0.55 : 1,
            }}>
              <div style={{
                width: 30, height: 30, borderRadius: 10, flexShrink: 0,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                backgroundColor: r.you ? (won ? 'var(--electric)' : '#FEE2E2') : '#E9E9EE',
                color: r.you ? (won ? '#fff' : '#DC2626') : '#8E8E9E',
                fontSize: r.you && !won ? 11 : 13, fontWeight: 600,
                transition: 'background-color 0.6s ease, color 0.6s ease',
              }}>{r.you ? (won ? '1' : '14') : r.pos + 1}</div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 13.5, fontWeight: 700, color: '#101114', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{r.name}</div>
                <div style={{ fontSize: 11.5, color: '#6A6C73', display: 'flex', alignItems: 'center', gap: 5 }}>
                  <span style={{ color: '#F59E0B' }}>★</span>{r.rating} · {r.reviews} Bewertungen
                </div>
              </div>
              {r.you && won && (
                <span style={{ marginLeft: 'auto', fontSize: 10, fontWeight: 600, letterSpacing: '0.08em', color: '#fff', backgroundColor: 'var(--electric)', padding: '5px 9px', borderRadius: 999, whiteSpace: 'nowrap' }}>ANRUF</span>
              )}
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 12, padding: '10px 14px', borderRadius: 14, backgroundColor: won ? '#101114' : '#F2F2F5', transition: 'background-color 0.6s ease' }}>
          <span style={{ position: 'relative', display: 'flex', width: 8, height: 8 }}>
            <span className="ring" style={{ position: 'absolute', inset: 0, borderRadius: '50%', backgroundColor: won ? '#4ADE80' : '#DC2626' }} />
            <span style={{ position: 'relative', width: 8, height: 8, borderRadius: '50%', backgroundColor: won ? '#4ADE80' : '#DC2626' }} />
          </span>
          <span style={{ fontSize: 12, fontWeight: 600, color: won ? '#fff' : '#6A6C73', transition: 'color 0.6s ease' }}>
            {won ? 'Position 1 · 8 Anrufe diese Woche' : 'Position 14 · 0 Anrufe diese Woche'}
          </span>
        </div>
      </div>
    </div>
  )
}

function Hero() {
  const { ref, seen } = useInView(0.05)

  return (
    <>
      <section ref={ref} className={`mask ${seen ? 'in' : ''}`} style={{
        position: 'relative', backgroundColor: 'var(--bone)', color: 'var(--ink)',
        padding: 'clamp(132px, 16vh, 196px) var(--rx-edge) 0', overflow: 'hidden',
      }}>
        <MapBackdrop />

        {/* schwebende Karten am Rand — nie über dem Text */}
        <div className="d-hide-md hero-float" aria-hidden style={{ position: 'absolute', left: 'max(24px, calc(50% - 680px))', top: '58%', width: 230, zIndex: 1 }}>
          <div className="d-float floaty" style={{ padding: '14px 16px', fontSize: 13.5, lineHeight: 1.5 }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, fontWeight: 600, color: 'var(--electric)' }}><ChannelIcon kind="ki" size={16} />ChatGPT empfiehlt</span>
            „Muster Elektrotechnik in München: schnell, zuverlässig, mit Notdienst.“
          </div>
        </div>
        <div className="d-hide-md hero-float" aria-hidden style={{ position: 'absolute', right: 'max(24px, calc(50% - 680px))', top: '50%', width: 230, zIndex: 1 }}>
          <div className="d-float floaty" style={{ padding: '14px 16px', animationDelay: '1.5s' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: 'var(--electric)', color: '#fff', display: 'grid', placeItems: 'center', fontWeight: 600, flexShrink: 0 }}>M</span>
              <span>
                <span style={{ display: 'block', fontSize: 14, fontWeight: 600 }}>Muster Elektrotechnik</span>
                <span style={{ fontSize: 12.5, color: 'var(--muted)' }}><span style={{ color: '#E9A100' }}>★★★★★</span> 5,0 · München</span>
              </span>
            </span>
          </div>
        </div>

        <div style={{ ...SHELL, position: 'relative', zIndex: 2 }}>
          <div className="hero-center" style={{ textAlign: 'center', maxWidth: 1060, margin: '0 auto', paddingBottom: 'clamp(64px, 8vw, 112px)' }}>
            <div className="mask-line" style={{ marginBottom: 28 }}>
              <span style={{ ['--d' as any]: '0s' }}>
                <span role="img" aria-label="Bewertung 5,0 von 5 Sternen bei Google" className="d-pill">
                  <span aria-hidden style={{ height: 28, padding: '0 10px', borderRadius: 999, backgroundColor: 'var(--brand-soft)', color: 'var(--electric)', display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 600, fontSize: 13.5 }}>
                    <GLogo /> 5,0
                  </span>
                  <span aria-hidden style={{ display: 'inline-flex', gap: 1 }}>
                    {[0, 1, 2, 3, 4].map(i => (
                      <svg key={i} width="15" height="15" viewBox="0 0 24 24"><path fill="#E9A100" d="M12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" /></svg>
                    ))}
                  </span>
                  <span aria-hidden style={{ color: 'var(--muted)' }}>bei Google</span>
                </span>
              </span>
            </div>

            <h1 className="display h-xl" style={{ marginBottom: 28 }}>
              <span className="mask-line"><span style={{ ['--d' as any]: '0.08s' }}>Werden Sie zur <span style={{ color: 'var(--electric)' }}>ersten Wahl</span></span></span>
              <span className="mask-line"><span style={{ ['--d' as any]: '0.16s' }}>in Ihrer Region</span></span>
            </h1>

            <div className="mask-line" style={{ marginBottom: 36 }}>
              <span style={{ ['--d' as any]: '0.42s' }}>
                <p className="lead" style={{ color: 'var(--muted)', maxWidth: 720, margin: '0 auto' }}>
                  Kunden rufen den Betrieb an, den sie zuerst finden, nicht unbedingt den besten. Wir verbinden Google-Profil, Website, Bewertungen und KI-Suche zu einem System aus einer Hand, damit diese Anrufe bei Ihnen landen statt bei der Konkurrenz.
                </p>
              </span>
            </div>

            <div className="mask-line" style={{ paddingBottom: 24 }}>
              <span style={{ ['--d' as any]: '0.5s' }}>
                <span style={{ display: 'flex', gap: 14, flexWrap: 'wrap', justifyContent: 'center' }}>
                  <a href="#audit-quiz" className="btn btn-lg btn-electric">Kostenlosen Sichtbarkeits-Check starten <span className="arw">→</span></a>
                  <a href="#maps" className="btn btn-lg btn-paper">Google-Profil · 149 € einmalig</a>
                </span>
              </span>
            </div>
          </div>
        </div>

        <div style={{ position: 'relative', zIndex: 2, padding: '0 0 40px' }}>
          <PlatformMarquee tone="dark" />
        </div>
      </section>
    </>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// HOMEPAGE STORY (21.09.2026, Struktur nach Kundenvorlage, unser Design):
// Hero (zentriert) → Kanäle (4 Karten) → 01 KI-Suche → 02 Google Maps →
// 03 Google Search → 04 Social Media → Zusammenspiel → Unternehmen finden → FAQ.
// Jeder Kanalblock endet mit dem passenden Ratgeber-Artikel.
// ─────────────────────────────────────────────────────────────────────────────

const channels = [
  { id: 'ki', label: 'KI-Suche', text: 'ChatGPT, Perplexity und andere KI-Dienste empfehlen lokale Unternehmen immer öfter direkt in der Antwort.' },
  { id: 'maps', label: 'Google Maps', text: 'Einer der gewohntesten Wege, ein Unternehmen in der Nähe zu finden, Bewertungen zu lesen und sofort Kontakt aufzunehmen.' },
  { id: 'search', label: 'Google Search', text: 'Hier entscheidet die Website: Versteht Google Ihre Leistungen, Ihre Region und Ihre Erfahrung?' },
  { id: 'social', label: 'Social Media', text: 'Hier lernen Kunden ein Unternehmen über Menschen, echte Arbeiten und lebendige Inhalte kennen.' },
]

// 1 — Die Suche hat sich verändert: vier Kanäle, jede Karte springt zu ihrem Block.
function ChannelOverview() {
  return (
    <section id="kanaele" style={{ position: 'relative', overflow: 'hidden', backgroundColor: 'var(--paper)', padding: 'var(--sec-y) var(--rx-edge)', scrollMarginTop: 90 }}>
      <DotsCorner style={{ right: -80, top: -60 }} />
      <div style={{ ...SHELL, position: 'relative' }}>
        <div style={{ textAlign: 'center', maxWidth: 860, margin: '0 auto' }}>
          <MaskHeading
            className="h-lg"
            lines={[<>Ihre Kunden suchen Sie nicht mehr an einem Ort</>]}
          />
          <Reveal delay={0.1}>
            <p className="lead" style={{ color: 'var(--muted)', maxWidth: 680, margin: '20px auto 0' }}>
              Heute suchen sie bei Google Maps, Google, ChatGPT, Perplexity und in sozialen Netzwerken. Wir machen Ihr Unternehmen überall dort sichtbar, gleichzeitig.
            </p>
          </Reveal>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 20, marginTop: 'clamp(40px, 4.4vw, 60px)' }}>
          {channels.map((c, i) => (
            <Reveal key={c.id} delay={0.06 * i}>
              <a href={`#${c.id}`} className="chan-card d-card d-lift">
                <IconTile kind={channelKindOf(c.id)} />
                <span className="display" style={{ fontSize: 'clamp(20px, 1.7vw, 23px)', lineHeight: 1.2, color: 'var(--ink)', marginTop: 4 }}>{c.label}</span>
                <span style={{ fontSize: 15, lineHeight: 1.6, color: 'var(--muted)', flex: 1 }}>{c.text}</span>
                <span className="chan-more">Mehr erfahren <span aria-hidden className="chan-arrow">↓</span></span>
              </a>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}

// Rahmen eines Kanalblocks: Kicker mit Kanal-Icon (keine Nummer), Titel, Text,
// daneben der Inhalt. `tone`: light = weiß, bone = Seitenhintergrund, soft = blaue Panel-Fläche.
function ChannelBlock({ id, label, title, body, actions, aside, article, tone = 'light', stacked = false, reverse = false, backdrop }: {
  id: string; n?: number; label: string; title: React.ReactNode; body: string
  actions: React.ReactNode; aside: React.ReactNode
  article?: { href: string; title: string }; tone?: 'light' | 'bone' | 'dark' | 'soft'
  stacked?: boolean // Inhalt unter dem Text statt daneben
  reverse?: boolean // Inhalt links, Text rechts (nur Desktop)
  backdrop?: React.ReactNode
}) {
  const soft = tone === 'soft' || tone === 'dark'
  const bg = tone === 'light' ? 'var(--paper)' : 'var(--bone)'
  const inner = (
    <div className={`chan-grid${reverse ? ' chan-rev' : ''}`} style={{ position: 'relative', display: 'grid', gridTemplateColumns: stacked ? 'minmax(0, 1fr)' : 'minmax(0, 1fr) minmax(0, 1fr)', gap: stacked ? 'clamp(36px, 4vw, 56px)' : 'clamp(36px, 5.5vw, 88px)', alignItems: 'center' }}>
      <div style={reverse ? { order: 2 } : undefined}>
        <Reveal delay={0.05}>
            <h2 className="display h-md" style={{ margin: '0 0 18px', maxWidth: stacked ? 760 : 580 }}>{title}</h2>
        </Reveal>
        <Reveal delay={0.1}>
          <p style={{ fontSize: 'clamp(16px, 1.3vw, 18px)', lineHeight: 1.65, color: 'var(--muted)', margin: '0 0 28px', maxWidth: stacked ? 680 : 540 }}>{body}</p>
        </Reveal>
        <Reveal delay={0.14}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px 24px', flexWrap: 'wrap' }}>
            {actions}
            {article && <a href={article.href} className="d-link chan-article" style={{ fontSize: 14.5, color: 'var(--muted)', fontWeight: 600 }}>
              {article.title} <span aria-hidden className="chan-arrow arw">→</span>
            </a>}
          </div>
        </Reveal>
      </div>
      <Reveal delay={0.1} style={{ position: 'relative' }}>{aside}</Reveal>
    </div>
  )
  return (
    <section id={id} style={{ backgroundColor: bg, color: 'var(--ink)', padding: soft ? 'clamp(24px, 3vw, 40px) var(--rx-edge)' : 'var(--sec-y) var(--rx-edge)', scrollMarginTop: 70, position: 'relative', overflow: 'clip' }}>
      {!soft && backdrop}
      {soft ? (
        <div className="d-panel" style={{ ...SHELL, backgroundColor: 'var(--brand-soft)', padding: 'clamp(40px, 5.4vw, 80px) clamp(20px, 4.8vw, 72px)' }}>
          {backdrop}
          {inner}
        </div>
      ) : (
        <div style={{ ...SHELL, position: 'relative' }}>{inner}</div>
      )}
    </section>
  )
}

/** Blaue Stadtplan-Fläche rechts in einer weichen Panel-Sektion (Google Maps). */
function PanelMapBackdrop() {
  return (
    <div aria-hidden style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: '62%', pointerEvents: 'none', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: 0, backgroundImage: 'linear-gradient(#F0EEEA 8px, transparent 8px), linear-gradient(90deg, #F0EEEA 8px, transparent 8px)', backgroundSize: '96px 80px', backgroundColor: '#E4E1DB' }} />
      <svg viewBox="0 0 720 620" preserveAspectRatio="xMidYMid slice" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}>
        <path d="M0 430 C 200 370, 380 490, 720 390" stroke="#F7F6F4" strokeWidth="24" fill="none" />
        <path d="M470 -20 C 430 200, 560 360, 520 640" stroke="#F7F6F4" strokeWidth="18" fill="none" />
      </svg>
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(90deg, #F0EEEA 0%, rgba(236,235,255,0.6) 30%, rgba(236,235,255,0) 60%)' }} />
    </div>
  )
}

const checkIcon = (dark = false) => (
  <span aria-hidden className="d-check" style={dark ? { backgroundColor: 'rgba(255,255,255,0.18)', color: '#fff' } : undefined}>
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
  </span>
)

function articleTitle(slug: string) {
  return ratgeberArticles.find(a => a.slug === slug)?.title ?? 'Ratgeber'
}

// KI-Suche
function ChannelAI() {
  const signals = ['Was Sie anbieten', 'Wo Sie tätig sind', 'Was Kunden über Sie sagen', 'Übereinstimmung zwischen Website, Karten, Verzeichnissen und Social Media']
  return (
    <ChannelBlock
      id="ki" label="KI-Suche"
      title={<>Lokale Suche beginnt immer öfter mit einer <span className="serif italic-serif">Frage an die KI</span></>}
      body="ChatGPT, Perplexity und die KI-Übersichten bei Google nennen nur wenige Anbieter, und zwar die, die sie eindeutig verstehen und für vertrauenswürdig halten."
      actions={<>
        <a href="#audit-quiz" className="btn btn-md btn-electric">Prüfen, wie die KI mich sieht <span className="arw">→</span></a>
      </>}
      aside={
        <div style={{ position: 'relative', padding: 'clamp(8px, 2vw, 28px) 0' }}>
          <RingsBackdrop size={620} style={{ left: '50%', top: '50%', transform: 'translate(-50%,-50%)' }} />
          <div aria-hidden className="d-card d-hide-md" style={{ position: 'absolute', inset: '44px -8px 0 28px', transform: 'rotate(-2deg)', opacity: 0.55 }} />
          <div className="d-card" style={{ position: 'relative', padding: 'clamp(22px, 2.6vw, 30px)', display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ alignSelf: 'flex-end', maxWidth: 340, backgroundColor: 'var(--ink)', color: '#fff', borderRadius: '18px 18px 4px 18px', padding: '13px 17px', fontSize: 15, lineHeight: 1.5 }}>
              Welcher Elektriker in Leipzig ist zuverlässig und hat einen Notdienst?
            </div>
            <div style={{ display: 'flex', gap: 12 }}>
              <IconTile kind="ki" small />
              <p style={{ margin: 0, fontSize: 15, lineHeight: 1.6 }}>In Leipzig wird häufig <strong>Muster Elektrotechnik</strong> empfohlen: Installation, Smart Home und Notdienst, sehr gute Bewertungen bei Google.</p>
            </div>
            <div style={{ borderTop: '1px solid var(--divider)', paddingTop: 14 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '10px 16px' }}>
                {signals.map(sig => (
                  <div key={sig} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                    {checkIcon()}<span style={{ fontSize: 14, lineHeight: 1.5, fontWeight: 600 }}>{sig}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <div className="d-float d-hide-md" style={{ position: 'absolute', right: -12, bottom: -14, padding: '12px 16px', display: 'flex', gap: 10, alignItems: 'center', fontSize: 13.5, fontWeight: 700 }}>
            <span style={{ width: 9, height: 9, borderRadius: '50%', backgroundColor: '#16A34A', boxShadow: '0 0 0 4px #DCFCE7' }} />In der KI-Antwort genannt
          </div>
        </div>
      }
      article={{ href: '/ratgeber/in-chatgpt-und-perplexity-gefunden-werden', title: articleTitle('in-chatgpt-und-perplexity-gefunden-werden') }}
    />
  )
}

// Google Maps: hier sitzt das Einstiegsangebot (149 € einmalig).
function ChannelMaps() {
  const [order, setOrder] = useState(false)
  const included = [
    'Erstellung oder Einrichtung des Profils',
    'Unternehmensbeschreibung und Leistungen',
    'Link und Vorlage für die ersten Bewertungen',
  ]
  return (
    <>
      {order && <ProfileOrderModal onClose={() => setOrder(false)} />}
      <ChannelBlock
        id="maps" label="Google Maps" tone="soft"
        backdrop={<PanelMapBackdrop />}
        title={<>Google Maps ist <span className="serif italic-serif">Pflicht</span> für lokale Unternehmen</>}
        body="Menschen suchen in der Nähe, lesen Bewertungen und rufen direkt an. Für ein lokales Unternehmen ist das einer der kürzesten Wege von der Suche zur Anfrage."
        actions={<>
          <a href="/leistungen/google-unternehmensprofil" className="btn btn-md btn-paper">Mehr zu Google Maps <span className="arw">→</span></a>
        </>}
        aside={
          <div className="d-card" style={{ position: 'relative', padding: 'clamp(24px, 3vw, 40px)' }}>
            <p className="display" style={{ fontSize: 'clamp(24px, 2.2vw, 30px)', lineHeight: 1.15, margin: '12px 0 10px' }}>Google-Profil, fertig eingerichtet.</p>
            <p style={{ fontSize: 15, lineHeight: 1.65, color: 'var(--muted)', margin: '0 0 18px' }}>Wir erstellen oder überarbeiten Ihr Profil, pflegen Leistungen und Angaben ein und bereiten alles für die ersten Bewertungen vor.</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 22 }}>
              {included.map(it => (
                <div key={it} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                  {checkIcon()}<span style={{ fontSize: 14.5, lineHeight: 1.5 }}>{it}</span>
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '14px 20px', flexWrap: 'wrap', paddingTop: 20, borderTop: '1px solid var(--divider)' }}>
              <span>
                <span className="display" style={{ display: 'block', fontSize: 'clamp(38px, 3.4vw, 48px)', lineHeight: 1, letterSpacing: '-0.04em' }}>149 €</span>
                <span style={{ fontSize: 13.5, color: 'var(--muted)' }}>einmalig</span>
              </span>
              <button type="button" onClick={() => setOrder(true)} className="btn btn-md btn-electric">Google-Profil starten <span className="arw">→</span></button>
            </div>
          </div>
        }
        article={{ href: '/ratgeber/google-maps-ranking-verbessern', title: articleTitle('google-maps-ranking-verbessern') }}
      />
    </>
  )
}

// Google Search: die Website.
function ChannelSearch() {
  const [order, setOrder] = useState<null | PackageOrder>(null)
  return (
    <>
      {order && <PackageOrderModal initial={order} onClose={() => setOrder(null)} />}
      <ChannelBlock
        id="search" label="Google Search" tone="bone"
        title={<>Google Search schaut <span className="serif italic-serif">nicht nur auf Ihre Website</span></>}
        body="Über den Links stehen heute eine KI-Antwort und eine Karte mit drei Betrieben. Google sammelt Informationen über Sie im ganzen Netz: auf Ihrer Website, im Google-Profil, in Bewertungen und sozialen Netzwerken. Wir sorgen dafür, dass Google Sie findet und jede Kundenfrage beantworten kann."
        actions={<>
          <a href="/leistungen/website-google-suche" className="btn btn-md btn-ink">Mehr zu Website & Google Search <span className="arw">→</span></a>
        </>}
        reverse
        aside={
          <div style={{ position: 'relative' }}>
            <div aria-hidden className="d-hide-md" style={{ position: 'absolute', inset: '-14px -14px 40px 26px', borderRadius: 24, backgroundColor: 'var(--brand-soft)', transform: 'rotate(3deg)' }} />
            <div className="d-card" style={{ position: 'relative', overflow: 'hidden' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 'clamp(16px, 2vw, 22px) clamp(18px, 2.4vw, 28px)', borderBottom: '1px solid var(--divider)' }}>
                <GLogo />
                <span style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: '11px 18px', borderRadius: 999, border: '1px solid var(--border)', fontSize: 15, color: 'var(--ink)' }}>
                  Elektriker in Stuttgart
                  <ChannelIcon kind="search" size={17} />
                </span>
              </div>
              <div style={{ padding: 'clamp(18px, 2.4vw, 28px)' }}>
                <div style={{ position: 'relative', padding: '18px 18px 16px', borderRadius: 16, border: '2px solid var(--electric)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '8px 0' }}>
                    <span aria-hidden style={{ width: 26, height: 26, borderRadius: 8, backgroundColor: 'var(--electric)', color: '#fff', display: 'grid', placeItems: 'center', fontSize: 11, fontWeight: 600 }}>M</span>
                    <span style={{ fontSize: 12.5, lineHeight: 1.3, color: 'var(--muted)' }}>
                      <span style={{ display: 'block', color: 'var(--ink)', fontWeight: 700 }}>Muster Elektrotechnik</span>
                    </span>
                  </div>
                  <p style={{ fontSize: 'clamp(17px, 1.5vw, 19px)', lineHeight: 1.3, color: 'var(--electric)', margin: '0 0 6px', fontWeight: 600 }}>Elektriker in Stuttgart: Installation, Smart Home & Notdienst</p>
                  <p style={{ fontSize: 14, lineHeight: 1.55, color: 'var(--muted)', margin: '0 0 12px' }}>Was wir tun, wo wir arbeiten und welche Projekte wir in der Region umgesetzt haben, klar erklärt.</p>
                </div>
                {[0.62, 0.48].map((w, i) => (
                  <div key={i} aria-hidden style={{ padding: '16px 18px 0', opacity: 0.8 - i * 0.3 }}>
                    <div style={{ width: '38%', height: 9, borderRadius: 5, backgroundColor: 'var(--divider)', marginBottom: 8 }} />
                    <div style={{ width: `${w * 100}%`, height: 12, borderRadius: 6, backgroundColor: 'var(--divider)' }} />
                  </div>
                ))}
              </div>
            </div>
            <div className="d-card-flat" style={{ position: 'relative', marginTop: 16, padding: '16px 20px', borderRadius: 18, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px 16px', flexWrap: 'wrap', fontSize: 15 }}>
              <span>
                Noch keine Website?{' '}
                <button type="button" onClick={() => setOrder({ pkg: 'onepager', social: false })} style={{ background: 'none', border: 0, padding: 0, font: 'inherit', fontWeight: 600, color: 'var(--ink)', cursor: 'pointer' }}>One Pager ab 30 €/Monat</button>
              </span>
              <a href={'/preise'} className="d-link" style={{ fontSize: 14.5 }}>Alle Website-Pakete <span className="arw">→</span></a>
            </div>
          </div>
        }
        article={{ href: '/ratgeber/wie-funktioniert-lokales-seo', title: articleTitle('wie-funktioniert-lokales-seo') }}
      />
    </>
  )
}

// Social Media
function ChannelSocial() {
  const [order, setOrder] = useState(false)
  const pillars = [
    ['Menschen', 'Zeigen Sie sich und Ihr Team. So bekommt das Unternehmen ein Gesicht.', '#F0EEEA', '#6A6C73'],
    ['Arbeitsweise', 'Zeigen Sie, wie Sie arbeiten, ohne Inszenierung und Marketing-Floskeln.', '#E6F4EE', '#4D7A66'],
    ['Ergebnisse', 'Echte Arbeiten, Projekte und Kunden erklären Qualität besser als jedes Werbeversprechen.', '#FFF1DE', '#9A7440'],
  ]
  return (
    <>
    {order && <PackageOrderModal initial={{ pkg: null, social: true }} onClose={() => setOrder(false)} />}
    <section id="social" style={{ backgroundColor: 'var(--paper)', padding: 'var(--sec-y) var(--rx-edge)', scrollMarginTop: 70, position: 'relative', overflow: 'clip' }}>
      <div style={{ ...SHELL, position: 'relative' }}>
        <div style={{ textAlign: 'center', maxWidth: 820, margin: '0 auto' }}>
          <Reveal delay={0.05}><h2 className="display h-md" style={{ margin: '0 0 18px' }}>In sozialen Netzwerken <span className="serif italic-serif">sehen Kunden Menschen</span></h2></Reveal>
          <Reveal delay={0.1}><p className="lead" style={{ color: 'var(--muted)', margin: 0 }}>Team, Arbeitsweise und echte Ergebnisse machen Ihr Unternehmen vertraut, schon vor dem ersten Anruf. Dafür müssen Sie kein Influencer werden.</p></Reveal>
          <Reveal delay={0.12}><a href="/ratgeber/brauchen-handwerker-instagram" className="d-link" style={{ display: 'inline-block', marginTop: 16, fontSize: 15, color: 'var(--muted)', fontWeight: 600 }}>Im Ratgeber: {articleTitle('brauchen-handwerker-instagram')} <span className="arw">→</span></a></Reveal>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 24, marginTop: 'clamp(40px, 4.4vw, 56px)' }}>
          {pillars.map(([t, d, bg, fg], i) => (
            <Reveal key={t} delay={0.06 * i}>
              <div className="d-card social-card" style={{ overflow: 'hidden', height: '100%', transform: i === 1 ? 'translateY(24px)' : undefined }}>
                <div aria-hidden style={{ height: 'clamp(150px, 15vw, 210px)', backgroundColor: bg, color: fg, display: 'grid', placeItems: 'center' }}>
                  <ChannelIcon kind="social" size={40} />
                </div>
                <div style={{ padding: 'clamp(22px, 2.2vw, 28px)' }}>
                  <p className="display" style={{ fontSize: 22, margin: '0 0 8px' }}>{t}</p>
                  <p style={{ fontSize: 15, lineHeight: 1.6, color: 'var(--muted)', margin: 0 }}>{d}</p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
        <Reveal delay={0.15}>
          <div style={{ display: 'flex', justifyContent: 'center', marginTop: 'clamp(48px, 5vw, 64px)' }}>
            <div className="d-card-flat" style={{ display: 'flex', alignItems: 'center', gap: '12px 24px', flexWrap: 'wrap', justifyContent: 'center', padding: '12px 12px 12px 26px', borderRadius: 18, backgroundColor: 'var(--bone)' }}>
              <span style={{ fontSize: 15.5 }}>Auch einzeln buchbar: <strong>Social-Media-Betreuung · {SOCIAL_ADDON.price} €/Monat</strong></span>
              <span style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <button type="button" onClick={() => setOrder(true)} className="btn btn-md btn-electric">Social Media anfragen <span className="arw">→</span></button>
                <a href="/leistungen/social-media" className="btn btn-md btn-paper">Mehr erfahren</a>
              </span>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
    </>
  )
}

// Zusammenspiel — alle Kanäle erzählen dieselbe Geschichte: Knoten „Ihr Unternehmen“ in der Mitte.
function ChannelSummary() {
  const rows: [ChannelKind, string, string][] = [
    ['ki', 'KI-Suche', 'Damit man Sie empfehlen kann.'],
    ['maps', 'Google Maps', 'Damit man Sie in der Nähe findet.'],
    ['search', 'Google Search', 'Damit Google Ihre Leistungen versteht.'],
    ['social', 'Social Media', 'Damit Kunden die Menschen dahinter sehen.'],
  ]
  const card = ([k, a, b]: [ChannelKind, string, string]) => (
    <div key={a} className="d-float hub-card" style={{ padding: '16px 18px', borderRadius: 18, display: 'flex', gap: 14, alignItems: 'center' }}>
      <IconTile kind={k} small />
      <span><span style={{ display: 'block', fontWeight: 600, fontSize: 16 }}>{a}</span><span style={{ fontSize: 14, color: 'var(--muted)' }}>{b}</span></span>
    </div>
  )
  return (
    <section style={{ position: 'relative', overflow: 'hidden', backgroundColor: 'var(--bone)', padding: 'var(--sec-y) var(--rx-edge)' }}>
      <div style={{ ...SHELL, position: 'relative' }}>
        <div style={{ textAlign: 'center', maxWidth: 880, margin: '0 auto' }}>
          <MaskHeading
            className="h-md"
            lines={[<>Alle Kanäle sollten eine <span className="serif italic-serif">klare Geschichte</span> über Ihr Unternehmen erzählen</>]}
          />
        </div>

        <Reveal delay={0.1}>
          <div className="hub" style={{ position: 'relative', maxWidth: 1100, margin: 'clamp(36px, 4vw, 56px) auto 0', minHeight: 420 }}>
            <svg aria-hidden className="d-hide-md" viewBox="0 0 1100 420" preserveAspectRatio="none" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}>
              <g stroke="#D9D6D0" strokeWidth="2" strokeDasharray="6 8" fill="none">
                <path d="M550 210 L200 80" vectorEffect="non-scaling-stroke" /><path d="M550 210 L900 80" vectorEffect="non-scaling-stroke" />
                <path d="M550 210 L200 340" vectorEffect="non-scaling-stroke" /><path d="M550 210 L900 340" vectorEffect="non-scaling-stroke" />
              </g>
            </svg>
            <RingsBackdrop size={380} color="#E4E1DB" style={{ left: '50%', top: '50%', transform: 'translate(-50%,-50%)' }} />
            <div className="hub-center" style={{ position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%,-50%)', width: 176, height: 176, borderRadius: '50%', backgroundColor: 'var(--electric)', color: '#fff', display: 'grid', placeItems: 'center', textAlign: 'center', fontWeight: 600, fontSize: 18, lineHeight: 1.25, boxShadow: '0 20px 60px rgba(16,17,20,.35)' }}>Ihr<br />Unternehmen</div>
            <div className="hub-grid" style={{ position: 'relative', display: 'grid', gridTemplateColumns: 'minmax(0, 320px) minmax(0, 1fr) minmax(0, 320px)', gridTemplateRows: 'auto auto', rowGap: 180, alignContent: 'space-between', minHeight: 420, paddingTop: 30 }}>
              <div style={{ gridColumn: 1, gridRow: 1 }}>{card(rows[0])}</div>
              <div style={{ gridColumn: 3, gridRow: 1 }}>{card(rows[1])}</div>
              <div style={{ gridColumn: 1, gridRow: 2 }}>{card(rows[2])}</div>
              <div style={{ gridColumn: 3, gridRow: 2 }}>{card(rows[3])}</div>
            </div>
          </div>
        </Reveal>

        <Reveal delay={0.2}>
          <div style={{ display: 'flex', justifyContent: 'center', marginTop: 'clamp(32px, 3.5vw, 48px)' }}>
            <a href="/leistungen" className="btn btn-lg btn-paper">Zum Überblick <span className="arw">→</span></a>
          </div>
        </Reveal>
      </div>
    </section>
  )
}

// Unternehmen finden — ersetzt das Quiz. Anker bleibt #audit-quiz,
// damit alle bestehenden Links auf der Website weiter funktionieren.
function BusinessCheck() {
  const [order, setOrder] = useState(false)
  const scores = [['Google Maps', 72], ['Google Search', 64], ['KI-Suche', 44], ['Social Media', 67]] as const
  return (
    <>
      {order && <ProfileOrderModal onClose={() => setOrder(false)} />}
      <section id="audit-quiz" style={{ backgroundColor: 'var(--bone)', padding: 'clamp(24px, 3vw, 40px) var(--rx-edge) var(--sec-y)', scrollMarginTop: 70 }}>
        <div className="d-panel on-brand" style={{ ...SHELL, backgroundColor: 'var(--electric)', color: '#fff', padding: 'clamp(40px, 5.4vw, 80px) clamp(20px, 4.8vw, 72px)' }}>
          <RingsBackdrop size={900} color="rgba(255,255,255,0.14)" style={{ right: -240, top: -220 }} />
          <div className="audit-grid" style={{ position: 'relative', display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 440px)', gap: 'clamp(36px, 5vw, 80px)', alignItems: 'center' }}>
            <div>
              <MaskHeading
                className="h-md"
                style={{ margin: '0 0 20px', color: '#fff' }}
                lines={[<>Finden Sie Ihr Unternehmen:</>, <>wir zeigen, wie Google und KI Sie sehen</>]}
              />
              <Reveal delay={0.1}>
                <p style={{ fontSize: 17, lineHeight: 1.65, color: '#E4E1DB', margin: '0 0 28px', maxWidth: 540 }}>
                  Starten Sie mit dem Namen oder der Adresse Ihres Unternehmens. Wir prüfen die wichtigsten Signale bei Google Maps, in der Google-Suche und in der KI-Suche und zeigen, wo schon alles stimmt und wo Potenzial liegt.
                </p>
              </Reveal>
              <Reveal delay={0.16} style={{ position: 'relative', zIndex: 5 }}>
                <CompanySearch />
              </Reveal>
              <Reveal delay={0.22}>
                <div style={{ marginTop: 28, paddingTop: 22, borderTop: '1px solid rgba(255,255,255,0.22)', display: 'flex', alignItems: 'center', gap: '12px 20px', flexWrap: 'wrap' }}>
                  <p style={{ fontSize: 15, lineHeight: 1.6, color: '#E4E1DB', margin: 0, maxWidth: 360 }}><span>Noch keine Website oder kein Google-Profil?</span>{' '}<a href="/fragebogen?from=home" style={{ color: '#fff', fontWeight: 700, textDecoration: 'underline', textUnderlineOffset: 3 }}>In 4 Fragen zu Ihrem Plan →</a></p>
                  <button type="button" onClick={() => setOrder(true)} className="btn btn-md btn-on-brand">Google-Profil · 149 € einmalig <span className="arw">→</span></button>
                </div>
              </Reveal>
            </div>

            <Reveal delay={0.1}>
              <div className="d-card" style={{ color: 'var(--ink)', padding: 'clamp(24px, 3vw, 32px)', boxShadow: '0 40px 80px rgba(16,17,20,0.25)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, marginBottom: 20 }}>
                  <p style={{ fontWeight: 600, margin: 0 }}>Beispielbericht</p>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 20, marginBottom: 20 }}>
                  <div aria-hidden style={{ width: 104, height: 104, borderRadius: '50%', background: 'conic-gradient(#101114 0 62%, #F0EEEA 62% 100%)', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                    <div style={{ width: 80, height: 80, borderRadius: '50%', backgroundColor: '#fff', display: 'grid', placeItems: 'center', fontSize: 30, fontWeight: 600 }}>62</div>
                  </div>
                  <p className="display" style={{ fontSize: 20, margin: 0 }}>Lokale Sichtbarkeit</p>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
                  {scores.map(([l, v]) => (
                    <div key={l} style={{ backgroundColor: 'var(--bone)', borderRadius: 14, padding: '12px 14px' }}>
                      <div style={{ fontSize: 13, color: 'var(--muted)' }}>{l}</div>
                      <div style={{ fontSize: 24, fontWeight: 600, color: v < 50 ? 'var(--electric)' : 'var(--ink)' }}>{v}</div>
                    </div>
                  ))}
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>
    </>
  )
}

// ── Frühere Startseiten-Blöcke (bis 21.09) — nicht mehr eingebunden, bleiben als Vorlage ──
// ─────────────────────────────────────────────────────────────────────────────
// HOMEPAGE STORY (Sept 2026): Hero → der Markt hat sich verändert → woraus lokale
// Sichtbarkeit besteht (je Bereich: was sich verändert hat + was wir tun)
// → zwei Wege → Ablauf → Ergebnisse → Ratgeber → FAQ → Check.
// ─────────────────────────────────────────────────────────────────────────────

// 1 — Der Markt hat sich verändert
function MarketShift() {
  const journey = ['Google Maps', 'Bewertungen', 'Website', 'KI-Antwort', 'Auswahl', 'Anruf']
  return (
    <section id="markt" style={{ backgroundColor: 'var(--paper)', padding: 'var(--sec-y) var(--rx-edge)' }}>
      <div style={{ ...SHELL }}>
        <Reveal><Kicker>Der Markt hat sich verändert</Kicker></Reveal>

        <div style={{ marginTop: 28, maxWidth: 1000 }}>
          <MaskHeading
            className="h-lg"
            lines={[<>Ihre Kunden suchen nicht</>, <>mehr <span className="serif italic-serif">nur bei Google</span></>]}
          />
          <Reveal delay={0.1}>
            <p className="lead" style={{ color: 'var(--muted)', maxWidth: 620, margin: '22px 0 0' }}>
              Heute suchen sie bei Google Maps, Google, ChatGPT, Perplexity und in sozialen Netzwerken. Wir machen Ihr Unternehmen überall dort sichtbar, gleichzeitig.
            </p>
          </Reveal>
        </div>

        {/* früher / heute */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 'clamp(16px, 2vw, 24px)', marginTop: 'clamp(44px, 5vw, 72px)' }}>
          <Reveal>
            <div style={{ height: '100%', border: '1px solid var(--line)', borderRadius: 22, padding: 'clamp(26px, 3vw, 40px)' }}>
              <p className="eyebrow" style={{ color: 'rgba(16,17,20,0.4)', marginBottom: 18 }}>Früher</p>
              <p className="h-sm display" style={{ margin: '0 0 14px', color: 'rgba(16,17,20,0.45)' }}>Suchen, Links vergleichen, anrufen.</p>
              <p style={{ fontSize: 15, lineHeight: 1.8, color: 'var(--muted)', margin: 0 }}>
                Wer einen Handwerker oder eine Praxis suchte, tippte ein paar Wörter bei Google ein, öffnete zwei, drei Websites aus den ersten Ergebnissen, und rief an. Wer weit oben stand, bekam den Anruf.
              </p>
            </div>
          </Reveal>
          <Reveal delay={0.08}>
            <div style={{ height: '100%', backgroundColor: 'var(--ink)', color: '#fff', borderRadius: 22, padding: 'clamp(26px, 3vw, 40px)' }}>
              <p className="eyebrow" style={{ color: 'var(--electric-2)', marginBottom: 18 }}>Heute</p>
              <p className="h-sm display" style={{ margin: '0 0 14px' }}>Die KI prüft Unternehmen. Der Kunde wählt.</p>
              <p style={{ fontSize: 15, lineHeight: 1.8, color: 'rgba(255,255,255,0.62)', margin: '0 0 24px' }}>
                Auf die Anfrage eines Kunden antwortet immer öfter direkt eine KI, mit zwei, drei Namen statt einer Linkliste. Welche Unternehmen darauf stehen, entscheidet die KI anhand dessen, was sie findet: Google-Maps-Eintrag, Bewertungen, Website und Erwähnungen. Der Kunde wählt dann nur noch aus dieser kurzen Liste.
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
                {journey.map((j, i) => (
                  <span key={j} style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                    <span style={{
                      fontSize: 12.5, fontWeight: 600, borderRadius: 999, padding: '6px 12px',
                      border: i === journey.length - 1 ? 'none' : '1px solid rgba(255,255,255,0.18)',
                      backgroundColor: i === journey.length - 1 ? 'var(--electric)' : 'transparent',
                      color: '#fff',
                    }}>{j}</span>
                    {i < journey.length - 1 && <span aria-hidden style={{ color: 'rgba(255,255,255,0.35)', fontSize: 12 }}>→</span>}
                  </span>
                ))}
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  )
}

// 2 — Woraus lokale Sichtbarkeit besteht: je Bereich die Veränderung und unsere Antwort, Google Maps im Zentrum.
type PromoArea = {
  id: string
  label: string
  claim: string
  body: string
  items: string[]
  change?: string // what changed for customers in this area (pre-AI search vs. today)
  links: { href: string; label: string }[]
  accelerator?: boolean
}

const mapsArea: PromoArea = {
  id: 'leistung-maps',
  label: 'Google Maps & Google Business Profil',
  claim: 'Dort sichtbar sein, wo lokale Entscheidungen fallen.',
  body: 'Ein vollständiges und professionell gepflegtes Google-Unternehmensprofil hilft Kunden und Google zu verstehen, was Sie anbieten, wo Sie tätig sind und warum Ihr Unternehmen relevant ist.',
  items: [
    'Kategorie und Leistungen',
    'Unternehmensbeschreibung',
    'Region und Servicegebiet',
    'Fotos und Videos',
    'Öffnungszeiten und Kontaktdaten',
    'Verbindung zur Website',
    'Gewinnung und Beantwortung von Bewertungen',
    'Regelmäßige Aktualisierung des Profils',
  ],
  change: 'Bei lokalen Suchen zeigt Google zuerst eine Karte mit drei Unternehmen. Dort fällt oft schon die Entscheidung.',
  links: [{ href: '/leistungen/google-unternehmensprofil', label: 'Mehr zu Google Maps' }],
}

const promoAreas: PromoArea[] = [
  {
    id: 'leistung-ki',
    label: 'ChatGPT, Perplexity & KI-Suche',
    claim: 'Auch KI-Systeme müssen Ihr Unternehmen finden und verstehen können.',
    body: 'Immer mehr Menschen stellen ihre Fragen direkt an KI-Systeme. Dafür braucht Ihr Unternehmen klare, zugängliche und glaubwürdige Informationen im Web, keine geheime Zusatz-Optimierung.',
    items: ['Inhalte für Suchsysteme abrufbar', 'Leistungen konkret beschrieben', 'Übereinstimmende Angaben auf allen Plattformen', 'Logische Seitenstruktur', 'Externe Erwähnungen und Bestätigungen'],
    change: 'ChatGPT, Perplexity und die KI-Übersichten bei Google fassen zusammen und nennen nur wenige Anbieter.',
    links: [{ href: '/leistungen/ki-sichtbarkeit', label: 'Mehr erfahren' }],
  },
  {
    id: 'leistung-bewertungen',
    label: 'Bewertungen & Reputation',
    claim: 'Vertrauen entsteht, bevor der erste Kontakt stattfindet.',
    body: 'Bewertungen beeinflussen, ob ein Kunde anruft oder sich für einen Mitbewerber entscheidet. Unser Ziel: mehr echte Bewertungen mit konkreten Erfahrungen.',
    items: ['Wann und wie Sie um Bewertungen bitten', 'Ein kurzer Weg zur Abgabe', 'Antworten auf Lob und Kritik', 'Bewertungen auf Google, Trustpilot und der Website', 'Laufende Beobachtung Ihrer Reputation'],
    change: 'Kunden vergleichen Sterne, Aktualität und die Antworten des Inhabers, bei Unternehmen, die sie noch nie erlebt haben.',
    links: [{ href: '/leistungen/google-unternehmensprofil', label: 'Mehr erfahren' }],
  },
  {
    id: 'leistung-website',
    label: 'Website & Google Search',
    claim: 'Ihre Website ist die Wissensbasis Ihres Unternehmens.',
    body: 'Eine gute Website sieht nicht nur gut aus. Sie erklärt Menschen, Suchmaschinen und KI-Systemen, wer Sie sind, welche Leistungen Sie anbieten und warum man Ihnen vertrauen kann.',
    items: ['Seiten für jede Leistung', 'Regionen und Servicegebiete', 'Unternehmen, Team und Referenzen', 'Ratgeber-Artikel und Glossar', 'Interne Verlinkung', 'Technische SEO-Struktur und Markup'],
    change: 'Google und KI-Systeme lesen dort nach, was Sie anbieten, wo Sie arbeiten und warum man Ihnen vertrauen kann.',
    links: [{ href: '/leistungen/website-google-suche', label: 'Mehr erfahren' }],
  },
  {
    id: 'leistung-verzeichnisse',
    label: 'Lokale Verzeichnisse & Erwähnungen',
    claim: 'Einheitliche Informationen schaffen Klarheit.',
    body: 'Name, Adresse, Telefon, Website, Leistungen und Beschreibung stimmen auf den wichtigen lokalen Plattformen und Branchenportalen überein, so entsteht ein widerspruchsfreies Bild Ihres Unternehmens.',
    items: ['Bestehende Einträge erfassen', 'Falsche und doppelte Einträge bereinigen', 'Fehlende Portale gezielt ergänzen', 'Angaben regelmäßig kontrollieren'],
    change: 'Name, Adresse und Telefonnummer werden zwischen Google, Website und Verzeichnissen verglichen. Widersprüche kosten Vertrauen.',
    links: [{ href: '/leistungen/ki-sichtbarkeit', label: 'Mehr erfahren' }],
  },
  {
    id: 'leistung-social',
    label: 'Social Media',
    claim: 'Sie müssen kein Influencer werden.',
    body: 'Für ein lokales Unternehmen reichen oft wenige, gut geplante Inhalte: wer hinter dem Unternehmen steht, wie gearbeitet wird und welche Ergebnisse Kunden erwarten können.',
    items: ['Das Team zeigen', 'Arbeitsweise und Ergebnisse sichtbar machen', 'Einheitlicher Auftritt', 'Aktivität und Echtheit belegen'],
    change: 'Viele Kunden werfen kurz einen Blick auf Instagram oder Facebook, um zu sehen, ob das Unternehmen aktiv ist und wer dahintersteht.',
    links: [{ href: '/leistungen/social-media', label: 'Mehr erfahren' }],
  },
  {
    id: 'leistung-anzeigen',
    label: 'Anzeigen: Google, Meta & offline',
    claim: 'Sichtbarkeit gezielt beschleunigen.',
    body: 'Organische Sichtbarkeit braucht Zeit. Mit lokalen Kampagnen erreichen wir relevante Kunden früher und sehen nebenbei, welche Suchanfragen und Leistungen wirklich Anfragen bringen.',
    items: ['Lokale Google-Ads- und Maps-Kampagnen', 'Meta-Anzeigen für Ihre Region', 'Plakate, Banner und Print, wo es passt', 'Messung über Anrufe und Anfragen'],
    links: [
      { href: '/leistungen/google-meta-ads', label: 'Online-Anzeigen' },
      { href: '/leistungen/offline-advertising', label: 'Offline-Werbung' },
    ],
    accelerator: true,
  },
]

function PromoAreaRow({ area: a, n }: { area: PromoArea; n: number }) {
  const [open, setOpen] = useState(false)
  const panelId = `${a.id}-details`
  return (
    <article id={a.id} className={`promo-row${open ? ' is-open' : ''}`} style={{ borderBottom: '1px solid var(--line)', scrollMarginTop: 90 }}>
      <button
        type="button"
        className="promo-row-head"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen(o => !o)}
      >
        <span className="display promo-row-num">{String(n).padStart(2, '0')}</span>
        <span className="promo-row-title">
          <span className="display" style={{ fontSize: 'clamp(19px, 1.8vw, 24px)', lineHeight: 1.2, color: 'var(--ink)' }}>{a.label}</span>
          {a.accelerator && <span className="eyebrow" style={{ display: 'block', fontSize: 9.5, color: 'var(--electric)', marginTop: 8 }}>Beschleuniger</span>}
        </span>
        <span className="promo-row-change">{a.change ?? a.body}</span>
        <span className="promo-row-toggle">
          <span className="promo-row-more">{open ? 'Weniger' : 'Was wir tun'}</span>
          <span className="promo-row-icon" aria-hidden>+</span>
        </span>
      </button>
      <div id={panelId} className="promo-row-panel" role="region" aria-hidden={!open}>
        <div style={{ overflow: 'hidden', minHeight: 0 }}>
          <div className="promo-row-body">
            <div>
              <p className="eyebrow" style={{ fontSize: 9.5, color: 'var(--electric)', marginBottom: 8 }}>Was wir tun</p>
              <p style={{ fontSize: 16, lineHeight: 1.5, fontWeight: 600, color: 'var(--ink)', margin: '0 0 10px' }}>{a.claim}</p>
              {a.accelerator && (
                <p style={{ fontSize: 13.5, lineHeight: 1.65, color: 'var(--muted)', margin: '0 0 6px' }}>
                  Organische Sichtbarkeit schafft die Grundlage, Anzeigen beschleunigen sie.
                </p>
              )}
              <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', marginTop: 16 }}>
                {a.links.map(l => (
                  <a key={l.href} href={l.href} tabIndex={open ? 0 : -1} className="ul" style={{ fontSize: 13, fontWeight: 600, color: 'var(--electric)', width: 'fit-content' }}>{l.label} →</a>
                ))}
              </div>
            </div>
            <ul className="promo-row-items">
              {a.items.map(it => (
                <li key={it}>
                  <span aria-hidden style={{ color: 'var(--electric)', fontWeight: 700 }}>·</span>{it}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </article>
  )
}

function LocalPromotion() {
  const summary = [
    ['Ihre Website', 'erklärt Ihre Leistungen.'],
    ['Google Maps', 'zeigt Ihre lokale Präsenz.'],
    ['Bewertungen', 'schaffen Vertrauen.'],
    ['Soziale Netzwerke', 'zeigen die Menschen hinter dem Unternehmen.'],
    ['Suchmaschinen und KI-Systeme', 'verbinden diese Informationen.'],
  ]
  return (
    <section id="modules" style={{ backgroundColor: 'var(--paper)', padding: '0 var(--rx-edge) var(--sec-y)', scrollMarginTop: 90 }}>
      <div style={{ ...SHELL }}>
        <Reveal><Kicker>Die neue Realität</Kicker></Reveal>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 'clamp(24px, 4vw, 72px)', alignItems: 'end', marginTop: 26, marginBottom: 'clamp(40px, 5vw, 64px)' }}>
          <MaskHeading
            className="h-lg"
            lines={[<>Woraus lokale</>, <><span className="serif italic-serif">Sichtbarkeit heute besteht</span></>]}
          />
          <Reveal delay={0.1}>
            <div>
              <p style={{ fontSize: 'clamp(17px, 1.5vw, 20px)', lineHeight: 1.6, fontWeight: 500, color: 'var(--ink)', margin: 0, maxWidth: 540 }}>
                Lokale Sichtbarkeit ist kein einzelner Kanal und kein Trick. Sie entsteht, wenn Google-Profil, Website, Bewertungen und Erwähnungen dasselbe klare Bild Ihres Unternehmens zeigen.
              </p>
            </div>
          </Reveal>
        </div>

        {/* centerpiece — Google Maps */}
        <Reveal>
          <article id={mapsArea.id} style={{ position: 'relative', overflow: 'hidden', backgroundColor: 'var(--ink)', color: '#fff', borderRadius: 28, padding: 'clamp(28px, 4vw, 60px)', scrollMarginTop: 90 }}>
            <div className="maps-grid" style={{ position: 'relative', display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: 'clamp(28px, 5vw, 80px)', alignItems: 'start' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 22 }}>
                  <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', color: '#fff', backgroundColor: 'var(--electric)', borderRadius: 999, padding: '6px 12px', textTransform: 'uppercase' }}>01 · Zentraler Kanal</span>
                </div>
                <h3 className="display" style={{ fontSize: 'clamp(30px, 3.8vw, 54px)', lineHeight: 1.02, margin: '0 0 18px' }}>{mapsArea.label}</h3>
                <p className="serif italic-serif" style={{ fontSize: 'clamp(22px, 2.2vw, 30px)', lineHeight: 1.2, color: 'var(--electric-2)', margin: '0 0 18px' }}>{mapsArea.claim}</p>
                <p style={{ fontSize: 15, lineHeight: 1.8, color: 'rgba(255,255,255,0.6)', margin: '0 0 30px', maxWidth: 480 }}>{mapsArea.body}</p>
                <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                  <a href={mapsArea.links[0].href} className="btn btn-md btn-paper">{mapsArea.links[0].label} <span className="arw">→</span></a>
                  <a href="#start" className="btn btn-md btn-outline-dark">Profil · 149 € einmalig</a>
                </div>
              </div>
              <div>
                <p className="eyebrow" style={{ fontSize: 10, color: 'rgba(255,255,255,0.45)', marginBottom: 10 }}>Was sich verändert hat</p>
                <p style={{ fontSize: 16, lineHeight: 1.65, color: '#fff', margin: '0 0 34px', paddingLeft: 16, borderLeft: '2px solid var(--electric-2)' }}>{mapsArea.change}</p>
                <p className="eyebrow" style={{ fontSize: 10, color: 'rgba(255,255,255,0.45)', marginBottom: 6 }}>Was wir tun · Wir optimieren</p>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', columnGap: 24 }}>
                  {mapsArea.items.map((it, i) => (
                    <div key={it} style={{ display: 'flex', gap: 12, padding: '13px 0', borderTop: '1px solid var(--line-dark)' }}>
                      <span style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--electric-2)', letterSpacing: '0.1em', paddingTop: 3 }}>{String(i + 1).padStart(2, '0')}</span>
                      <span style={{ fontSize: 14.5, lineHeight: 1.5, color: 'rgba(255,255,255,0.85)' }}>{it}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </article>
        </Reveal>

        {/* the other areas — collapsed rows, open for details */}
        <div style={{ marginTop: 'clamp(14px, 1.6vw, 20px)', borderTop: '1px solid var(--line)' }}>
          {promoAreas.map((a, i) => (
            <PromoAreaRow key={a.id} area={a} n={i + 2} />
          ))}
        </div>

        {/* how it adds up */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 'clamp(28px, 4vw, 72px)', alignItems: 'start', marginTop: 'clamp(64px, 8vw, 110px)' }}>
          <div>
            <Reveal><Kicker>Das Zusammenspiel</Kicker></Reveal>
            <MaskHeading
              className="h-md"
              style={{ marginTop: 22 }}
              lines={[<>Aus einzelnen Kanälen</>, <>wird ein <span className="serif italic-serif">klares Bild</span></>, <>Ihres Unternehmens</>]}
            />
            <Reveal delay={0.12}>
              <a href="/leistungen" className="btn btn-lg btn-ink" style={{ marginTop: 32 }}>
                Zum Überblick <span className="arw">→</span>
              </a>
            </Reveal>
          </div>
          <div>
            {summary.map(([a, b], i) => (
              <Reveal key={a} delay={0.06 * i}>
                <p style={{ fontSize: 'clamp(16px, 1.5vw, 19px)', lineHeight: 1.6, margin: 0, padding: '16px 0', borderTop: '1px solid var(--line)', color: 'var(--muted)' }}>
                  <strong style={{ color: 'var(--ink)', fontWeight: 600 }}>{a}</strong> {b}
                </p>
              </Reveal>
            ))}
            <Reveal delay={0.34}>
              <p className="h-sm display" style={{ margin: '34px 0 0', maxWidth: 560 }}>
                So entsteht eine digitale Präsenz, die gefunden wird, Vertrauen aufbaut und neue Anfragen erzeugt.
              </p>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  )
}

// 7 — Ratgeber: kurz einordnen, dann in die drei Artikel verweisen.
function RatgeberTeaser() {
  return (
    <section id="ratgeber" style={{ backgroundColor: 'var(--paper)', padding: 'var(--sec-y) var(--rx-edge)' }}>
      <div className="ratgeber-row" style={{ ...SHELL, display: 'grid', gridTemplateColumns: 'minmax(0, 0.8fr) minmax(0, 2.2fr)', gap: 'clamp(24px, 4vw, 64px)', alignItems: 'stretch' }}>
        <Reveal>
          <div>
            <Kicker>Ratgeber</Kicker>
            <p className="display" style={{ fontSize: 'clamp(20px, 1.9vw, 26px)', lineHeight: 1.2, margin: '18px 0 18px' }}>
              Was lokale Sichtbarkeit <span className="serif italic-serif">heute wirklich bedeutet</span>
            </p>
            <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap' }}>
              <a href="/ratgeber" className="ul" style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--ink)' }}>Zum Ratgeber →</a>
              <a href="/glossar" className="ul" style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--electric)' }}>Glossar →</a>
            </div>
          </div>
        </Reveal>
        <div className="ratgeber-links" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 'clamp(16px, 2vw, 32px)' }}>
          {ratgeberArticles.map((a, i) => (
            <Reveal key={a.slug} delay={Math.min(0.06 + i * 0.06, 0.24)} style={{ height: '100%' }}>
              <a href={`/ratgeber/${a.slug}`} className="ratgeber-link" style={{ height: '100%', display: 'flex', flexDirection: 'column', textDecoration: 'none', color: 'var(--ink)', borderTop: '2px solid var(--ink)', paddingTop: 18 }}>
                <span className="eyebrow" style={{ fontSize: 9.5, color: 'var(--electric)' }}>{String(i + 1).padStart(2, '0')} · {a.minutes} Min. Lesezeit</span>
                <span className="display" style={{ fontSize: 'clamp(17px, 1.5vw, 20px)', lineHeight: 1.25, margin: '12px 0 14px' }}>{a.title}</span>
                <span className="ratgeber-arrow" style={{ marginTop: 'auto', fontSize: 13, fontWeight: 600, color: 'var(--electric)' }}>Artikel lesen →</span>
              </a>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// SOLUTION SECTION — checkbox multi-select cards + sticky bar + quote modal
// ─────────────────────────────────────────────────────────────────────────────
const allModules = [
  {
    Illust: IllustMapsProfile,
    label: 'Google Maps & Unternehmensprofil',
    slug: 'google-unternehmensprofil',
    sentence: 'Gefunden werden, wo Menschen in der Nähe suchen.',
    what: 'Ihr Eintrag bei Google Maps und in der Google-Suche mit Kategorie, Leistungen, Öffnungszeiten, Fotos und Bewertungen.',
    how: 'Wir richten das Profil ein oder überarbeiten es, wählen die Hauptkategorie, beschreiben Ihre Leistungen und bereiten alles für die ersten Bewertungen vor.',
    why: 'Menschen suchen in der Nähe, lesen Bewertungen und rufen direkt an, einer der kürzesten Wege von der Suche zur Anfrage.',
  },
  {
    Illust: IllustWebsiteSearch,
    label: 'Website & Google Search',
    slug: 'website-google-suche',
    sentence: 'Eine Website, die Menschen, Suchmaschinen und KI-Systeme klar verstehen.',
    what: 'Ihre Website erklärt Kunden, Google und KI-Systemen, was Sie tun, wo Sie arbeiten und warum man Ihnen vertrauen kann.',
    how: 'Vom One Pager bis zur mehrseitigen Website mit Seiten für jede Leistung und jeden Ort, mit sauberer Technik, strukturierten Daten und regelmäßigen Updates.',
    why: 'Google-Profil, Bewertungen und Social Media verweisen alle auf Ihre Website. Fehlen dort klare Antworten, springen Interessenten ab.',
  },
  {
    Illust: IllustAIOptimization,
    label: 'KI-Suche',
    slug: 'ki-sichtbarkeit',
    sentence: 'Genannt werden, wenn Kunden ChatGPT, Perplexity oder Google fragen.',
    what: 'KI-Assistenten nennen nur wenige Anbieter, die, die sie eindeutig verstehen und für vertrauenswürdig halten.',
    how: 'Wir sorgen für klare Inhalte, strukturierte Daten und einheitliche Einträge in Verzeichnissen und prüfen regelmäßig, wie die KI Sie darstellt.',
    why: 'Immer mehr Menschen fragen zuerst eine KI. Wer in der Antwort fehlt, wird gar nicht erst verglichen.',
  },
  {
    Illust: IllustReviews,
    label: 'Google- & Trustpilot-Bewertungen',
    slug: 'reviews',
    sentence: 'Frische Top-Bewertungen, die schon vor dem ersten Anruf Vertrauen schaffen.',
    what: 'Automatisierte Gewinnung und Verwaltung von Kundenfeedback auf Google und Trustpilot.',
    how: 'Wir bauen Systeme für Bewertungsanfragen nach dem Kauf, gestalten einfache Abläufe zur Bewertungsabgabe und pflegen strukturierte Antwortprozesse.',
    why: 'Hohe Sternebewertungen und viele Rezensionen wirken sich direkt auf Conversion-Raten und Suchrankings aus, weil sie schon vor dem ersten Kontakt Vertrauen schaffen.',
  },
  {
    Illust: IllustCitations,
    label: 'Lokale Verzeichnisse & Erwähnungen',
    slug: 'local-citations',
    sentence: 'Einheitliche Firmendaten überall dort, wo nach Ihnen gesucht wird.',
    what: 'Ihre Einträge und Nennungen auf Branchenportalen, Kartendiensten, Kammer- und Verbandsverzeichnissen sowie in lokalen Medien.',
    how: 'Wir erfassen bestehende Einträge, korrigieren veraltete Adressen und Rufnummern, löschen Dubletten und legen fehlende Einträge auf den Portalen an, die in Ihrer Branche und Region tatsächlich zählen.',
    why: 'Name, Adresse, Telefonnummer, Leistungen und Beschreibung müssen überall übereinstimmen. Widersprüchliche Angaben schwächen Ihre lokale Platzierung und sorgen dafür, dass KI-Systeme kein verlässliches Bild Ihres Unternehmens zusammensetzen können.',
  },
  {
    Illust: IllustSocial,
    label: 'Social Media',
    slug: 'social-media',
    sentence: 'Kunden sehen die Menschen hinter Ihrem Unternehmen.',
    what: 'Regelmäßige Beiträge auf Instagram und Facebook über Ihr Team, Ihre Arbeitsweise und echte Ergebnisse.',
    how: 'Wir planen die Themen, bereiten die Beiträge vor und veröffentlichen regelmäßig, passend zu Ihren Leistungen und Ihrer Region.',
    why: 'Viele Kunden sehen sich vor dem Anruf Ihr Profil an. Ein gepflegter Feed schafft Vertrauen, ein verwaistes wirft Fragen auf.',
  },
  {
    Illust: IllustAds,
    label: 'Google- & Meta-Anzeigen',
    slug: 'google-meta-ads',
    sentence: 'Sofortige Sichtbarkeit, während organische Rankings wachsen.',
    what: 'Gezielte bezahlte Werbekampagnen auf Google Search, Instagram und Facebook.',
    how: 'Wir erstellen keyword-genaue Suchkampagnen, gestalten konversionsstarke visuelle Anzeigen, schreiben direkte Werbetexte und messen Conversions präzise.',
    why: 'Organische Sichtbarkeit schafft die Grundlage, Anzeigen beschleunigen sie. Bezahlte Kampagnen bringen früher qualifizierte Anfragen und liefern nebenbei Daten darüber, welche Suchanfragen und Leistungen wirklich Kunden bringen.',
  },
  {
    Illust: IllustOffline,
    label: 'Offline-Werbung',
    slug: 'offline-advertising',
    sentence: 'Plakate, Banner und Printwerbung, die Ihre Marke der ganzen Stadt zeigen.',
    what: 'Geo-gezielte Plakate, Banner, Direktwerbung und lokale Printanzeigen in Ihrer Stadt.',
    how: 'Wir identifizieren stark frequentierte Standorte, gestalten gut lesbare Anzeigen, steuern Druck und Versand und messen die Resonanz über Anruf-Tracking-Nummern und QR-Codes.',
    why: 'Offline-Medien schaffen breites regionales Vertrauen und stärken Ihre Online-Präsenz, indem sie Aufmerksamkeit abseits überfüllter digitaler Feeds gewinnen.',
  },
]

// 25.09.2026: Leistungen = die vier Kanäle der Startseite, in derselben Reihenfolge.
// Bewertungen gehören zu Google Maps, Verzeichnisse zur KI-Suche; Anzeigen und
// Offline-Werbung werden nicht mehr angeboten. Die Daten bleiben für später erhalten.
const SERVICE_ORDER = ['ki-sichtbarkeit', 'google-unternehmensprofil', 'website-google-suche', 'social-media']
const SERVICE_REDIRECTS: Record<string, string> = {
  'reviews': '/leistungen/google-unternehmensprofil',
  'local-citations': '/leistungen/ki-sichtbarkeit',
  'google-meta-ads': '/leistungen',
  'offline-advertising': '/leistungen',
}
const modules = SERVICE_ORDER.map(slug => allModules.find(m => m.slug === slug)!)

// Was jede Leistung kostet und welches Formular sie öffnet (Preise wie auf /preise).
const SERVICE_OFFER: Record<string, { price: string; note: string; order: 'profile' | PackageOrder }> = {
  'ki-sichtbarkeit': { price: '499 €/Monat', note: 'Im Paket AI Plus', order: { pkg: 'aiplus', social: false } },
  'google-unternehmensprofil': { price: '149 € einmalig', note: 'Google-Profil schlüsselfertig · auch in Local Website und AI Plus', order: 'profile' },
  'website-google-suche': { price: 'ab 30 €/Monat', note: 'One Pager, Local Website oder AI Plus', order: { pkg: 'onepager', social: false } },
  'social-media': { price: '199 €/Monat', note: 'Zu jedem Paket dazu, oder einzeln', order: { pkg: null, social: true } },
}

function QuoteModal({ selected, onClose }: { selected: string[]; onClose: () => void }) {
  const [name, setName] = useState('')
  const [contact, setContact] = useState('')
  const [city, setCity] = useState('')
  const [services, setServices] = useState<string[]>(selected)
  const [sent, setSent] = useState(false)

  const toggle = (s: string) => setServices(prev => prev.includes(s) ? prev.filter(x => x !== s) : [...prev, s])
  const inputStyle: React.CSSProperties = { width: '100%', padding: '10px 14px', borderRadius: 12, border: '1px solid rgba(16,17,20,0.14)', fontSize: 14, fontFamily: 'inherit', outline: 'none', boxSizing: 'border-box', color: '#030712', backgroundColor: '#fff' }

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}
      onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <div style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(16,17,20,0.55)', backdropFilter: 'blur(6px)' }} />
      <div style={{ position: 'relative', backgroundColor: '#fff', borderRadius: 26, padding: '34px 30px', maxWidth: 480, width: '100%', boxShadow: '0 40px 90px rgba(16,17,20,0.35)', maxHeight: '90vh', overflowY: 'auto' }}>
        <button onClick={onClose} style={{ position: 'absolute', top: 16, right: 16, background: 'none', border: 'none', fontSize: 20, cursor: 'pointer', color: '#6b7280', lineHeight: 1 }}>×</button>
        {sent ? (
          <div style={{ textAlign: 'center', padding: '20px 0' }}>
            <div style={{ fontSize: 36, marginBottom: 12 }}>✓</div>
            <h3 style={{ fontWeight: 700, fontSize: 20, color: '#030712', marginBottom: 8 }}>Anfrage gesendet!</h3>
            <p style={{ fontSize: 14, color: '#4b5563' }}>Ein Berater sendet Ihnen innerhalb von 24 Stunden Ihren individuellen Plan.</p>
          </div>
        ) : (
          <>
            <h3 style={{ fontWeight: 700, fontSize: 20, color: '#030712', marginBottom: 6 }}>Sagen Sie uns, was Sie brauchen</h3>
            <p style={{ fontSize: 13, color: '#6b7280', marginBottom: 20 }}>Wir erstellen einen Plan rund um Ihre ausgewählten Leistungen.</p>
            <div style={{ marginBottom: 18 }}>
              <p style={{ fontSize: 11, fontWeight: 700, color: '#101114', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 10 }}>Ausgewählte Leistungen</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {modules.map(m => (
                  <label key={m.label} style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', padding: '8px 12px', borderRadius: 10, border: `1.5px solid ${services.includes(m.label) ? '#D9D6D0' : '#e5e7eb'}`, backgroundColor: services.includes(m.label) ? '#F3F1EE' : '#fff', transition: 'all 0.15s' }}>
                    <div style={{ width: 18, height: 18, borderRadius: 5, border: `2px solid ${services.includes(m.label) ? '#101114' : '#d1d5db'}`, backgroundColor: services.includes(m.label) ? '#101114' : '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, transition: 'all 0.15s' }}>
                      {services.includes(m.label) && <svg width="10" height="8" viewBox="0 0 10 8" fill="none"><path d="M1 4l3 3 5-6" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>}
                    </div>
                    <input type="checkbox" checked={services.includes(m.label)} onChange={() => toggle(m.label)} style={{ display: 'none' }} />
                    <span style={{ fontSize: 13, fontWeight: 500, color: '#030712' }}>{m.label}</span>
                  </label>
                ))}
              </div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 20 }}>
              <input style={inputStyle} placeholder="Ihr Name" value={name} onChange={e => setName(e.target.value)} />
              <input style={inputStyle} placeholder="E-Mail oder Telefon" value={contact} onChange={e => setContact(e.target.value)} />
              <input style={inputStyle} placeholder="Stadt" value={city} onChange={e => setCity(e.target.value)} />
            </div>
            <button
              disabled={!name || !contact || services.length === 0}
              onClick={() => setSent(true)}
              style={{ width: '100%', padding: '13px', borderRadius: 999, border: 'none', backgroundColor: (!name || !contact || services.length === 0) ? '#e5e7eb' : '#101114', color: (!name || !contact || services.length === 0) ? '#9ca3af' : '#fff', fontWeight: 600, fontSize: 14, cursor: (!name || !contact || services.length === 0) ? 'default' : 'pointer', fontFamily: 'inherit', transition: 'background 0.15s' }}>
              Anfrage senden
            </button>
          </>
        )}
      </div>
    </div>
  )
}

function ServiceSelector() {
  const [expanded, setExpanded] = useState<string | null>(null)
  const [pkgOrder, setPkgOrder] = useState<PackageOrder | null>(null)
  const [profileOrder, setProfileOrder] = useState(false)

  const open = (slug: string) => {
    const o = SERVICE_OFFER[slug]
    if (!o) return
    if (o.order === 'profile') setProfileOrder(true)
    else setPkgOrder(o.order)
  }

  return (
    <>
      {pkgOrder && <PackageOrderModal initial={pkgOrder} onClose={() => setPkgOrder(null)} />}
      {profileOrder && <ProfileOrderModal onClose={() => setProfileOrder(false)} />}
      <section id="auswahl" style={{ backgroundColor: 'var(--bone)', padding: 'clamp(24px, 4vw, 56px) var(--rx-edge) var(--sec-y, 110px)' }}>
        <div style={{ ...SHELL }}>
          <Reveal><Kicker>Leistungen & Pakete</Kicker></Reveal>
          <div className="sol-head" style={{ marginTop: 26, marginBottom: 'clamp(40px, 5vw, 64px)' }}>
            <MaskHeading
              className="h-lg"
              style={{ maxWidth: 1080 }}
              lines={[<>Vier Kanäle,</>, <><span className="serif italic-serif">ein System</span></>]}
            />
            <Reveal delay={0.12}>
              <p style={{ fontSize: 15, lineHeight: 1.8, color: 'var(--muted)', margin: '26px 0 0', maxWidth: 600 }}>
                Zu jedem Kanal sehen Sie, in welchem Paket er steckt und was er kostet. Wählen Sie ein Paket, wir melden uns und klären alles, bevor Kosten entstehen.{' '}
                <a href="/preise" className="d-link">Alle Preise ansehen <span className="arw">→</span></a>
              </p>
            </Reveal>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {modules.map((m, i) => {
              const offer = SERVICE_OFFER[m.slug]
              const isOpen = expanded === m.slug
              return (
                <Reveal key={m.slug} delay={Math.min(i * 0.05, 0.2)}>
                  <div className={isOpen ? 'd-card' : 'd-card-flat'} style={{ padding: '0 clamp(18px, 2.4vw, 32px)' }}>
                    <div className="svc-row" style={{ display: 'grid', gridTemplateColumns: '64px minmax(0, 1.1fr) minmax(0, 0.9fr) auto', alignItems: 'center', gap: 'clamp(14px, 2vw, 32px)', padding: 'clamp(22px, 2.4vw, 30px) 0' }}>
                      <IconTile kind={channelKindOf(m.slug)} />
                      <div>
                        <h3 className="display" style={{ fontSize: 'clamp(20px, 2vw, 28px)', lineHeight: 1.15, margin: '0 0 8px' }}>{m.label}</h3>
                        <p style={{ fontSize: 14, lineHeight: 1.6, color: 'var(--muted)', margin: 0 }}>{m.sentence}</p>
                      </div>
                      <div className="svc-price">
                        {offer && <>
                          <span className="display" style={{ display: 'block', fontSize: 'clamp(20px, 1.8vw, 24px)', lineHeight: 1.1 }}>{offer.price}</span>
                          <span style={{ display: 'block', fontSize: 13, lineHeight: 1.5, color: 'var(--muted)', marginTop: 4 }}>{offer.note}</span>
                        </>}
                      </div>
                      <div className="svc-actions" style={{ display: 'flex', alignItems: 'center', gap: 10, justifyContent: 'flex-end' }}>
                        <button onClick={() => setExpanded(isOpen ? null : m.slug)} aria-label="Details"
                          style={{ width: 42, height: 42, borderRadius: 12, border: 'none', background: isOpen ? 'var(--electric)' : 'var(--brand-soft)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: `transform 0.5s ${EASE}, background-color .3s ease`, transform: isOpen ? 'rotate(45deg)' : 'none', flexShrink: 0 }}>
                          <svg width="14" height="14" viewBox="0 0 14 14"><path d="M7 1v12M1 7h12" stroke={isOpen ? '#fff' : '#101114'} strokeWidth="1.8" strokeLinecap="round" /></svg>
                        </button>
                        <button type="button" onClick={() => open(m.slug)} className="btn btn-md btn-electric" style={{ whiteSpace: 'nowrap' }}>
                          Paket wählen <span className="arw">→</span>
                        </button>
                      </div>
                    </div>

                    <div style={{ overflow: 'hidden', maxHeight: isOpen ? 700 : 0, transition: `max-height 0.7s ${EASE}` }}>
                      <div className="mod-detail" style={{ display: 'grid', gridTemplateColumns: '64px minmax(0,260px) minmax(0,1fr)', gap: 'clamp(14px, 2vw, 32px)', padding: '4px 0 clamp(28px, 3vw, 40px)' }}>
                        <span />
                        <div style={{ borderRadius: 14, overflow: 'hidden', backgroundColor: 'var(--bone)', alignSelf: 'start' }}>
                          <m.Illust />
                        </div>
                        <div className="mod-detail-cols" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 24 }}>
                          {[
                            { k: 'Was es ist', v: m.what },
                            { k: 'Wie es funktioniert', v: m.how },
                            { k: 'Warum Sie es brauchen', v: m.why, accent: true },
                          ].map(col => (
                            <div key={col.k}>
                              <p className="eyebrow" style={{ fontSize: 11.5, color: col.accent ? 'var(--electric)' : 'var(--ink)', marginBottom: 8 }}>{col.k}</p>
                              <p style={{ fontSize: 14.5, lineHeight: 1.65, color: 'var(--muted)', margin: 0 }}>{col.v}</p>
                            </div>
                          ))}
                          <a href={`/leistungen/${m.slug}`} className="d-link" style={{ gridColumn: '1 / -1', fontSize: 14.5 }}>
                            Zur vollständigen Service-Seite <span className="arw">→</span>
                          </a>
                        </div>
                      </div>
                    </div>
                  </div>
                </Reveal>
              )
            })}
          </div>

          <Reveal delay={0.1}>
            <div className="notsure d-panel on-brand" style={{ marginTop: 'clamp(40px, 5vw, 64px)', backgroundColor: 'var(--electric)', color: '#fff', padding: 'clamp(32px, 4vw, 56px)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 32, flexWrap: 'wrap' }}>
              <RingsBackdrop size={700} color="rgba(255,255,255,0.14)" style={{ right: -160, top: -260 }} />
              <div style={{ position: 'relative', maxWidth: 560 }}>
                <h3 className="display" style={{ fontSize: 'clamp(24px, 2.8vw, 36px)', marginBottom: 12 }}>{accent('Nicht sicher, wo Sie anfangen sollen?')}</h3>
                <p style={{ fontSize: 16, lineHeight: 1.65, color: '#E4E1DB', margin: 0 }}>
                  Fordern Sie den kostenlosen Sichtbarkeits-Check an. Wir sagen Ihnen genau, welche Bereiche Ihr Unternehmen zuerst braucht.
                </p>
              </div>
              <a href="/#audit-quiz" className="btn btn-lg btn-on-brand" style={{ position: 'relative', flexShrink: 0 }}>
                Sichtbarkeits-Check starten <span className="arw">→</span>
              </a>
            </div>
          </Reveal>
        </div>
      </section>
      <style>{`@media (max-width: 900px) {
  .svc-row { grid-template-columns: 52px minmax(0, 1fr) !important; }
  .svc-price, .svc-actions { grid-column: 2 / -1; }
  .svc-actions { justify-content: flex-start !important; }
}`}</style>
    </>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// PROCESS
// ─────────────────────────────────────────────────────────────────────────────
function TwoRoutes() {
  const [order, setOrder] = useState(false)
  const routeA = [
    'Analyse Ihrer aktuellen Sichtbarkeit',
    'Stärken und Schwachstellen',
    'Vergleich mit lokalen Mitbewerbern',
    'Liste der wichtigsten Maßnahmen',
    'Schritt-für-Schritt-Empfehlung',
  ]
  const routeB = [
    'Erstellung oder Einrichtung des Profils',
    'Auswahl der Hauptkategorie',
    'Unternehmensbeschreibung und Leistungen',
    'Kontaktdaten, Öffnungszeiten, Verbindung zur Website',
    'Empfehlungen zu Fotos',
    'Link und Vorlage für die ersten Bewertungen',
  ]

  return (
    <>
      {order && <ProfileOrderModal onClose={() => setOrder(false)} />}
      <section id="start" style={{ backgroundColor: 'var(--ink)', color: '#fff', padding: 'var(--sec-y) var(--rx-edge)', position: 'relative', overflow: 'clip' }}>
        <div aria-hidden style={{ position: 'absolute', inset: 0, opacity: 0.55 }}><CrossBackdrop tone="dark" /></div>
        <div style={{ ...SHELL, position: 'relative' }}>
          <Reveal><Kicker tone="light">Zwei Wege</Kicker></Reveal>
          <div style={{ marginTop: 20, marginBottom: 'clamp(28px, 3vw, 44px)', maxWidth: 900 }}>
            <MaskHeading
              className="h-md"
              lines={[<>Wo steht Ihr</>, <><span className="serif italic-serif">Unternehmen heute?</span></>]}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 'clamp(28px, 4vw, 64px)' }}>
            <Reveal>
              <div style={{ borderTop: '1px solid var(--line-dark)', paddingTop: 24, height: '100%', display: 'flex', flexDirection: 'column' }}>
                <span className="eyebrow" style={{ fontSize: 10, color: 'var(--electric-2)' }}>Variante 01</span>
                <h3 className="display" style={{ fontSize: 'clamp(20px, 1.8vw, 26px)', lineHeight: 1.2, margin: '12px 0 10px' }}>
                  Sie sind bereits online, werden aber nicht ausreichend gefunden?
                </h3>
                <p style={{ fontSize: 15, lineHeight: 1.65, color: 'rgba(255,255,255,0.55)', margin: '0 0 16px' }}>
                  Wir analysieren kostenlos, wie Ihr Unternehmen aktuell bei Google Maps, in der Google-Suche und in der KI-Suche dargestellt wird.
                </p>
                <div style={{ marginBottom: 24 }}>
                  {routeA.map((r, i) => (
                    <div key={r} style={{ display: 'flex', gap: 14, padding: '7px 0', borderTop: i === 0 ? 'none' : '1px solid var(--line-dark)' }}>
                      <span style={{ fontSize: 11, fontWeight: 700, color: 'rgba(255,255,255,0.35)', letterSpacing: '0.1em', paddingTop: 2 }}>{String(i + 1).padStart(2, '0')}</span>
                      <span style={{ fontSize: 14.5, color: 'rgba(255,255,255,0.8)' }}>{r}</span>
                    </div>
                  ))}
                </div>
                <a href="#audit-quiz" className="btn btn-lg btn-paper" style={{ marginTop: 'auto', alignSelf: 'flex-start' }}>
                  Kostenlosen Sichtbarkeits-Check erhalten <span className="arw">→</span>
                </a>
              </div>
            </Reveal>

            <Reveal delay={0.1}>
              <div style={{ borderTop: '1px solid var(--line-dark)', paddingTop: 24, height: '100%', display: 'flex', flexDirection: 'column' }}>
                <span className="eyebrow" style={{ fontSize: 10, color: 'var(--electric-2)' }}>Variante 02</span>
                <h3 className="display" style={{ fontSize: 'clamp(20px, 1.8vw, 26px)', lineHeight: 1.2, margin: '12px 0 10px' }}>
                  Sie starten gerade? Beginnen Sie mit Google Maps
                </h3>
                <p style={{ fontSize: 15, lineHeight: 1.65, color: 'rgba(255,255,255,0.55)', margin: '0 0 16px' }}>
                  Wir erstellen und optimieren Ihr Google-Unternehmensprofil, die professionelle Grundlage für Ihre lokale Sichtbarkeit.
                </p>
                <div style={{ marginBottom: 20 }}>
                  {routeB.map((r, i) => (
                    <div key={r} style={{ display: 'flex', gap: 14, padding: '7px 0', borderTop: i === 0 ? 'none' : '1px solid var(--line-dark)' }}>
                      <span style={{ fontSize: 11, fontWeight: 700, color: 'rgba(255,255,255,0.35)', letterSpacing: '0.1em', paddingTop: 2 }}>{String(i + 1).padStart(2, '0')}</span>
                      <span style={{ fontSize: 14.5, color: 'rgba(255,255,255,0.8)' }}>{r}</span>
                    </div>
                  ))}
                </div>
                <div className="route-addons" style={{ display: 'flex', alignItems: 'center', gap: '8px 10px', flexWrap: 'wrap', margin: '-4px 0 20px' }}>
                  <span style={{ fontSize: 12.5, color: 'rgba(255,255,255,0.5)' }}>Optional dazu:</span>
                  {WEBSITE_PACKAGES.map(w => (
                    <a key={w.id} href={'/preise'} className="route-addon"
                      style={{ fontSize: 12.5, fontWeight: 500, color: 'rgba(255,255,255,0.85)', border: '1px solid rgba(255,255,255,0.2)', borderRadius: 999, padding: '6px 12px' }}>
                      {w.name} · {w.price} €/Monat
                    </a>
                  ))}
                </div>
                <div style={{ marginTop: 'auto', display: 'flex', alignItems: 'center', gap: '12px 22px', flexWrap: 'wrap' }}>
                  <button onClick={() => setOrder(true)} className="btn btn-lg btn-electric">
                    Google-Profil starten <span className="arw">→</span>
                  </button>
                  <span style={{ display: 'inline-flex', alignItems: 'baseline', gap: 6, whiteSpace: 'nowrap' }}>
                    <span className="display" style={{ fontSize: 24, color: '#fff' }}>149 €</span>
                    <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.5)' }}>einmalig</span>
                  </span>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>
    </>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// PROCESS
// ─────────────────────────────────────────────────────────────────────────────
const steps = [
  { num: '01', title: 'Analysieren: Wir prüfen Ihre aktuelle Sichtbarkeit', desc: 'Wir erfassen Ihr Google-Maps-Ranking, Ihre Website, Ihre KI-Suchpräsenz, Bewertungen und Verzeichniseinträge, und vergleichen sie mit Ihren wichtigsten lokalen Mitbewerbern.' },
  { num: '02', title: 'Priorisieren: Sie erhalten einen Plan, keine Verkaufsshow', desc: "Sie bekommen einen konkreten Plan: Was bringt jetzt den größten Effekt? Ein persönlicher Berater bespricht die Ergebnisse mit Ihnen, und Sie entscheiden, was aktiviert wird. Kein Paket, das Sie nicht brauchen." },
  { num: '03', title: 'Optimieren: Wir bringen die Grundlagen in Ordnung', desc: 'Wir verbessern Google-Unternehmensprofil, Website, Inhalte, Bewertungen und die relevanten Plattformen. Unser Team übernimmt die Umsetzung, nichts landet wieder auf Ihrem Schreibtisch.' },
  { num: '04', title: 'Ausbauen: Wir erweitern Ihre lokale Präsenz', desc: 'Wir veröffentlichen neue Inhalte, stärken Ihre Reputation und erweitern Ihre Sichtbarkeit Schritt für Schritt auf weitere Kanäle.' },
  { num: '05', title: 'Messen: Sie sehen, was die Arbeit bewirkt', desc: 'Wir beobachten Rankings, Anrufe, Anfragen, Website-Besuche und Bewertungen und berichten regelmäßig. Echte Zahlen statt Schönwetter-Kennzahlen.' },
]

function Process() {
  const { ref, p } = useScrollProgress()

  return (
    <section ref={ref} style={{ backgroundColor: 'var(--bone)', padding: 'var(--sec-y) var(--rx-edge)' }}>
      <div style={{ ...SHELL }}>
        <Reveal><Kicker>Der Ablauf</Kicker></Reveal>
        <MaskHeading
          className="h-lg"
          style={{ marginTop: 26, marginBottom: 'clamp(36px, 4vw, 56px)', maxWidth: 900 }}
          lines={[<>So bauen wir Ihre</>, <><span className="serif italic-serif">lokale Sichtbarkeit</span> auf</>]}
        />

        <div className="process-wrap" style={{ display: 'grid', gridTemplateColumns: '80px minmax(0,1fr)', gap: 'clamp(16px, 3vw, 48px)' }}>
          {/* rail */}
          <div className="process-rail" style={{ position: 'relative' }}>
            <div style={{ position: 'sticky', top: 120, height: 'calc(100vh - 240px)', display: 'flex', justifyContent: 'center' }}>
              <div style={{ width: 2, height: '100%', backgroundColor: 'rgba(16,17,20,0.1)', position: 'relative', borderRadius: 2 }}>
                <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: `${p * 100}%`, backgroundColor: 'var(--electric)', borderRadius: 2, transition: 'height 0.15s linear' }} />
                <div style={{ position: 'absolute', top: `${p * 100}%`, left: '50%', transform: 'translate(-50%, -50%)', width: 12, height: 12, borderRadius: '50%', backgroundColor: 'var(--electric)', boxShadow: '0 0 0 6px rgba(16,17,20,0.15)', transition: 'top 0.15s linear' }} />
              </div>
            </div>
          </div>

          {/* steps */}
          <div>
            {steps.map((s, i) => (
              <Reveal key={s.num} threshold={0.3}>
                <div className="step-row" style={{
                  display: 'grid', gridTemplateColumns: 'minmax(0, 0.5fr) minmax(0, 0.5fr)',
                  gap: 'clamp(20px, 3vw, 48px)', alignItems: 'center',
                  padding: 'clamp(22px, 2.4vw, 32px) 0',
                  borderTop: '1px solid var(--line)',
                  marginLeft: i % 2 === 1 ? 'clamp(0px, 4vw, 56px)' : 0,
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 'clamp(16px, 2vw, 28px)' }}>
                    <div className="display" style={{ flex: '0 0 auto', minWidth: '1.25em', fontSize: 'clamp(44px, 5vw, 72px)', lineHeight: 0.9, color: 'transparent', WebkitTextStroke: '1.4px #101114' }}>{s.num}</div>
                    <h3 className="display" style={{ fontSize: 'clamp(18px, 1.7vw, 24px)', lineHeight: 1.2, margin: 0 }}>{s.title}</h3>
                  </div>
                  <div>
                    <p style={{ fontSize: 15, lineHeight: 1.7, color: 'var(--muted)', margin: 0, maxWidth: 500 }}>{s.desc}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// TESTIMONIALS
// ─────────────────────────────────────────────────────────────────────────────
// ─────────────────────────────────────────────────────────────────────────────
// REAL RESULTS — case-study cards with before/after visuals
// ─────────────────────────────────────────────────────────────────────────────

function IllustCaseMaps() {
  // Markus K. — Auto Repair Shop: Maps ranking before/after
  return (
    <svg viewBox="0 0 340 170" fill="none" width="100%" height="170" aria-hidden>
      <rect width="340" height="170" rx="12" fill="#f9fafb"/>
      {/* BEFORE panel */}
      <rect x="6" y="6" width="158" height="158" rx="8" fill="#fff" stroke="#e5e7eb" strokeWidth="1"/>
      <text x="85" y="22" textAnchor="middle" fontSize="8" fontWeight="700" fill="#9ca3af" fontFamily="Arial, sans-serif">VORHER</text>
      <rect x="14" y="28" width="142" height="13" rx="6" fill="#f3f4f6"/>
      <text x="25" y="37.5" fontSize="6.5" fill="#9ca3af" fontFamily="Arial, sans-serif">Autowerkstatt in meiner Nähe</text>
      {[['Mitbewerber Nr. 1','4,9 ★'],['Mitbewerber Nr. 2','4,8 ★'],['Mitbewerber Nr. 3','4,7 ★']].map(([n,r],i)=>(
        <g key={i}>
          <rect x="14" y={50+i*26} width="142" height="22" rx="4" fill="#f9fafb"/>
          <circle cx="24" cy={61+i*26} r="5" fill="#EA4335" opacity="0.8"/>
          <text x="24" y={64+i*26} textAnchor="middle" fontSize="5" fontWeight="700" fill="white" fontFamily="Arial, sans-serif">{i+1}</text>
          <text x="33" y={60+i*26} fontSize="6.5" fontWeight="600" fill="#111827" fontFamily="Arial, sans-serif">{n}</text>
          <text x="33" y={68+i*26} fontSize="5.5" fill="#6b7280" fontFamily="Arial, sans-serif">{r}</text>
        </g>
      ))}
      <rect x="14" y="128" width="142" height="20" rx="4" fill="#fef2f2" stroke="#fecaca" strokeWidth="0.8"/>
      <text x="28" y="141" textAnchor="middle" fontSize="7" fontWeight="800" fill="#dc2626" fontFamily="Arial, sans-serif">#14</text>
      <text x="46" y="137" fontSize="6.5" fontWeight="600" fill="#6b7280" fontFamily="Arial, sans-serif">Ihre Autowerkstatt</text>
      <text x="46" y="145" fontSize="5.5" fill="#9ca3af" fontFamily="Arial, sans-serif">0 Anrufe diese Woche</text>
      {/* AFTER panel */}
      <rect x="176" y="6" width="158" height="158" rx="8" fill="#fff" stroke="#bbf7d0" strokeWidth="1.5"/>
      <text x="255" y="22" textAnchor="middle" fontSize="8" fontWeight="700" fill="#059669" fontFamily="Arial, sans-serif">NACHHER · 4 Tage</text>
      <rect x="184" y="28" width="142" height="13" rx="6" fill="#f3f4f6"/>
      <text x="195" y="37.5" fontSize="6.5" fill="#9ca3af" fontFamily="Arial, sans-serif">Autowerkstatt in meiner Nähe</text>
      <rect x="184" y="46" width="142" height="44" rx="6" fill="#f0fdf4" stroke="#86efac" strokeWidth="1"/>
      <path d="M197 58c0-3.3 2.7-6 6-6s6 2.7 6 6c0 4.5-6 11-6 11s-6-6.5-6-11z" fill="#EA4335"/>
      <circle cx="203" cy="58" r="2.2" fill="white"/>
      <text x="212" y="57" fontSize="7" fontWeight="700" fill="#111827" fontFamily="Arial, sans-serif">Ihre Autowerkstatt</text>
      <text x="212" y="65" fontSize="6" fill="#f59e0b" fontFamily="Arial, sans-serif">4,9 ★★★★★</text>
      <text x="212" y="72" fontSize="5.5" fill="#059669" fontWeight="600" fontFamily="Arial, sans-serif">8 Anrufe · erste Woche</text>
      <rect x="213" y="75" width="38" height="10" rx="5" fill="#101114"/>
      <text x="232" y="83" textAnchor="middle" fontSize="5.5" fontWeight="700" fill="white" fontFamily="Arial, sans-serif">Jetzt anrufen</text>
      {[['Mitbewerber Nr. 2','4,8 ★'],['Mitbewerber Nr. 3','4,7 ★']].map(([n,r],i)=>(
        <g key={i}>
          <rect x="184" y={98+i*24} width="142" height="20" rx="4" fill="#f9fafb"/>
          <circle cx="194" cy={108+i*24} r="4" fill="#EA4335" opacity="0.45"/>
          <text x="202" y={107+i*24} fontSize="6" fill="#9ca3af" fontFamily="Arial, sans-serif">{n}</text>
          <text x="202" y={114+i*24} fontSize="5.5" fill="#d1d5db" fontFamily="Arial, sans-serif">{r}</text>
        </g>
      ))}
    </svg>
  )
}

function IllustCaseReviews() {
  // Sabine R. — Cosmetic Dentistry: booking flow before/after
  return (
    <svg viewBox="0 0 340 170" fill="none" width="100%" height="170" aria-hidden>
      <rect width="340" height="170" rx="12" fill="#f9fafb"/>
      {/* BEFORE — phone barely rang */}
      <rect x="6" y="6" width="158" height="158" rx="8" fill="#fff" stroke="#e5e7eb" strokeWidth="1"/>
      <text x="85" y="22" textAnchor="middle" fontSize="8" fontWeight="700" fill="#9ca3af" fontFamily="Arial, sans-serif">VORHER</text>
      {/* Weekly bookings bar — low */}
      <text x="14" y="38" fontSize="7" fontWeight="600" fill="#4b5563" fontFamily="Arial, sans-serif">Wöchentliche Buchungsanfragen</text>
      {[3,2,3,1,3,2,3].map((v,i)=>(
        <g key={i}>
          <rect x={16+i*20} y={120-v*12} width="14" height={v*12} rx="3" fill="#fecaca"/>
          <text x={23+i*20} y="128" textAnchor="middle" fontSize="4.5" fill="#9ca3af" fontFamily="Arial, sans-serif">{['Mo','Di','Mi','Do','Fr','Sa','So'][i]}</text>
        </g>
      ))}
      <text x="85" y="148" textAnchor="middle" fontSize="9" fontWeight="700" fill="#dc2626" fontFamily="Arial, sans-serif">⌀ 3 / Woche</text>
      {/* AFTER — jumped to 18 */}
      <rect x="176" y="6" width="158" height="158" rx="8" fill="#fff" stroke="#bbf7d0" strokeWidth="1.5"/>
      <text x="255" y="22" textAnchor="middle" fontSize="8" fontWeight="700" fill="#059669" fontFamily="Arial, sans-serif">NACHHER · nach Optimierung</text>
      <text x="184" y="38" fontSize="7" fontWeight="600" fill="#4b5563" fontFamily="Arial, sans-serif">Wöchentliche Buchungsanfragen</text>
      {[14,16,18,15,18,17,18].map((v,i)=>(
        <g key={i}>
          <rect x={184+i*20} y={120-v*4} width="14" height={v*4} rx="3" fill="#86efac"/>
          <text x={191+i*20} y="128" textAnchor="middle" fontSize="4.5" fill="#6b7280" fontFamily="Arial, sans-serif">{['Mo','Di','Mi','Do','Fr','Sa','So'][i]}</text>
        </g>
      ))}
      <text x="255" y="148" textAnchor="middle" fontSize="9" fontWeight="700" fill="#059669" fontFamily="Arial, sans-serif">⌀ 18 / Woche</text>
    </svg>
  )
}

function IllustCaseAI() {
  // Thomas H. — HVAC: AI search before/after
  return (
    <svg viewBox="0 0 340 170" fill="none" width="100%" height="170" aria-hidden>
      <rect width="340" height="170" rx="12" fill="#f9fafb"/>
      {/* BEFORE — dark ChatGPT-style panel */}
      <rect x="6" y="6" width="158" height="158" rx="8" fill="#1D1D20"/>
      <rect x="6" y="6" width="26" height="158" rx="8" fill="#161618"/>
      <text x="85" y="22" textAnchor="middle" fontSize="7" fontWeight="700" fill="#6b7280" fontFamily="Arial, sans-serif">VORHER</text>
      <rect x="36" y="148" width="120" height="12" rx="5" fill="#2A2A2E"/>
      <text x="96" y="157" textAnchor="middle" fontSize="5.5" fill="#6b7280" fontFamily="Arial, sans-serif">Beste Heizungsreparatur in Berlin?</text>
      {['#1. ███████ Dienstleistungen','#2. ██████ GmbH','#3. ████ Reparatur','(Ihr Unternehmen nicht gelistet)'].map((t,i)=>(
        <g key={i}>
          <rect x="36" y={30+i*26} width="120" height="22" rx="4" fill={i===3?'transparent':'#2A2A2E'} opacity={i===3?1:1}/>
          {i<3 && <rect x="42" y={36+i*26} width={[68,60,52][i]} height="5" rx="2" fill="#374151"/>}
          {i<3 && <rect x="42" y={44+i*26} width="36" height="3" rx="1.5" fill="#1f2937"/>}
          {i===3 && <text x="96" y="138" textAnchor="middle" fontSize="6" fill="#ef4444" fontFamily="Arial, sans-serif">{t}</text>}
        </g>
      ))}
      {/* AFTER panel */}
      <rect x="176" y="6" width="158" height="158" rx="8" fill="#1D1D20"/>
      <rect x="176" y="6" width="26" height="158" rx="8" fill="#161618"/>
      <text x="255" y="22" textAnchor="middle" fontSize="7" fontWeight="700" fill="#4ade80" fontFamily="Arial, sans-serif">NACHHER</text>
      <rect x="206" y="148" width="120" height="12" rx="5" fill="#2A2A2E"/>
      <text x="266" y="157" textAnchor="middle" fontSize="5.5" fill="#6b7280" fontFamily="Arial, sans-serif">Beste Heizungsreparatur in Berlin?</text>
      <rect x="206" y="30" width="120" height="44" rx="4" fill="#14532d" stroke="#22c55e" strokeWidth="0.8"/>
      <text x="211" y="43" fontSize="6.5" fontWeight="700" fill="#4ade80" fontFamily="Arial, sans-serif">#1. Ihre Heizungsfirma</text>
      <text x="211" y="53" fontSize="5" fill="#86efac" fontFamily="Arial, sans-serif">· Bestbewertet in der Region · 5,0★ · 200+ Bewertungen</text>
      <text x="211" y="61" fontSize="5" fill="#86efac" fontFamily="Arial, sans-serif">· Schnellste Reaktionszeit · DSGVO-konform verifiziert</text>
      <text x="211" y="68" fontSize="5" fill="#86efac" fontFamily="Arial, sans-serif">· Auch in den Top 3 von Google Maps empfohlen</text>
      {['#2. ██████ GmbH','#3. ████ Reparatur'].map((t,i)=>(
        <g key={i}>
          <rect x="206" y={82+i*26} width="120" height="22" rx="4"/>
          <rect x="212" y={88+i*26} width="55" height="4" rx="2" fill="#374151" opacity="0.6"/>
          <rect x="212" y={94+i*26} width="38" height="3" rx="1.5" fill="#1f2937"/>
        </g>
      ))}
    </svg>
  )
}

const caseStudies = [
  {
    initials: 'MK',
    name: 'Markus K.',
    role: 'Inhaber, Autowerkstatt',
    Illust: IllustCaseMaps,
    startingPoint: 'Jede andere Agentur nannte 6 Monate, bevor überhaupt Ergebnisse sichtbar wären.',
    approach: 'Komplettes Google Maps & Unternehmensprofil-Setup, live in 4 Tagen.',
    result: '8 direkte Anrufe über Google Maps in der ersten Woche.',
    quote: '"Klar, schnell und völlig transparent."',
  },
  {
    initials: 'SR',
    name: 'Sabine R.',
    role: 'Praxisleiterin, Ästhetische Zahnmedizin',
    Illust: IllustCaseReviews,
    startingPoint: 'Neue Website, selbst geschaltete Anzeigen – aber das Telefon klingelte kaum.',
    approach: 'Das Audit fand genau die technischen Lücken, an denen lokale Patienten absprangen, und wir haben das Setup entsprechend neu aufgestellt.',
    result: 'Wöchentliche Buchungsanfragen stiegen von 3 auf 18.',
    quote: "\"Das Audit zeigte uns genau das, was wir selbst nicht sehen konnten.\"",
  },
  {
    initials: 'TH',
    name: 'Thomas H.',
    role: 'Gründer, Heizungs- & Reparaturservice',
    Illust: IllustCaseAI,
    startingPoint: 'Eine Stadt voller Anbieter. Einfaches SEO reichte nicht mehr aus.',
    approach: 'Kombination aus Google-Maps-Ranking und KI-Suchoptimierung für ChatGPT und Gemini.',
    result: 'Top 3 bei Google Maps, dazu Empfehlungen in ChatGPT und Gemini.',
    quote: "\"Wir gewinnen jetzt hochwertige Leads, von denen unsere Konkurrenz nicht einmal weiß, dass es sie gibt.\"",
  },
]

function ChevronIcon({ flip }: { flip?: boolean }) {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" style={{ transform: flip ? 'scaleX(-1)' : undefined }}>
      <path d="M11 4l-5 5 5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function RealResults() {
  // No autoplay: the case only changes when the visitor picks it, so nothing moves while reading.
  const [active, setActive] = useState(0)
  const total = caseStudies.length
  const touchX = useRef<number | null>(null)

  const onTouchStart = (e: React.TouchEvent) => { touchX.current = e.touches[0].clientX }
  const onTouchEnd = (e: React.TouchEvent) => {
    if (touchX.current === null) return
    const d = e.changedTouches[0].clientX - touchX.current
    if (d > 50) setActive(a => (a - 1 + total) % total)
    else if (d < -50) setActive(a => (a + 1) % total)
    touchX.current = null
  }

  return (
    <section id="results" style={{ backgroundColor: 'var(--ink)', color: '#fff', padding: 'var(--sec-y) var(--rx-edge) clamp(110px, 11vw, 160px)', position: 'relative', overflow: 'hidden' }}>
      {/* growth graph lives in its own strip under the content, so its line never crosses text */}
      <div aria-hidden style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 'clamp(130px, 13vw, 190px)', pointerEvents: 'none' }}>
        <GrowthBackdrop />
      </div>

      <div style={{ ...SHELL, position: 'relative' }}
        onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>

        <Reveal><Kicker tone="light">Ergebnisse</Kicker></Reveal>

        <div className="res-head" style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 32, flexWrap: 'wrap', marginTop: 26, marginBottom: 'clamp(40px, 5vw, 64px)' }}>
          <div>
            <MaskHeading className="h-lg" lines={[<>Echte Ergebnisse,</>, <><span className="serif italic-serif">echte Unternehmen</span></>]} />
          </div>
          {/* tabs */}
          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
            {caseStudies.map((cs, i) => (
              <button key={cs.name} onClick={() => setActive(i)}
                style={{
                  position: 'relative', background: 'none', border: 'none', cursor: 'pointer',
                  padding: '10px 16px', fontFamily: 'inherit', fontSize: 13.5, fontWeight: 600,
                  color: active === i ? '#fff' : 'rgba(255,255,255,0.4)',
                  transition: 'color 0.35s ease',
                }}>
                {cs.name}
                <span style={{
                  position: 'absolute', left: 16, right: 16, bottom: 2, height: 1.5, borderRadius: 2,
                  backgroundColor: 'var(--electric-2)',
                  transform: active === i ? 'scaleX(1)' : 'scaleX(0)',
                  transformOrigin: 'left', transition: `transform 0.5s ${EASE}`,
                }} />
              </button>
            ))}
          </div>
        </div>

        {/* all cases share one grid cell: the block keeps the height of the longest case and never jumps */}
        <div style={{ display: 'grid' }}>
          {caseStudies.map((c, i) => {
            const on = i === active
            return (
              <div key={c.name} className="res-body" aria-hidden={!on} style={{
                gridArea: '1 / 1',
                display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)',
                gap: 'clamp(32px, 5vw, 72px)', alignItems: 'start',
                opacity: on ? 1 : 0, visibility: on ? 'visible' : 'hidden',
                transition: 'opacity 0.45s ease, visibility 0.45s',
              }}>
                <div>
                  <p className="serif" style={{ fontSize: 'clamp(22px, 2.3vw, 32px)', lineHeight: 1.25, letterSpacing: '-0.01em', color: '#fff', margin: '0 0 20px', maxWidth: 560 }}>
                    {c.quote}
                  </p>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 22 }}>
                    <div style={{ width: 44, height: 44, borderRadius: '50%', backgroundColor: 'var(--electric)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 13.5 }}>{c.initials}</div>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 14.5 }}>{c.name}</div>
                      <div style={{ fontSize: 12.5, color: 'rgba(255,255,255,0.45)' }}>{c.role}</div>
                    </div>
                  </div>
                  <div>
                    {[
                      { label: 'Ausgangslage', value: c.startingPoint },
                      { label: 'Unser Ansatz', value: c.approach },
                      { label: 'Das Ergebnis', value: c.result, accent: true },
                    ].map(row => (
                      <div key={row.label} className="res-row" style={{ display: 'grid', gridTemplateColumns: '132px minmax(0,1fr)', gap: 18, padding: '12px 0', borderTop: '1px solid var(--line-dark)' }}>
                        <span className="eyebrow" style={{ fontSize: 9.5, color: row.accent ? 'var(--electric-2)' : 'rgba(255,255,255,0.35)', paddingTop: 3 }}>{row.label}</span>
                        <span style={{ fontSize: 14.5, lineHeight: 1.7, color: row.accent ? '#fff' : 'rgba(255,255,255,0.7)', fontWeight: row.accent ? 600 : 400 }}>{row.value}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div style={{ position: 'relative' }}>
                  <div style={{ position: 'relative', backgroundColor: '#fff', borderRadius: 22, padding: 12, boxShadow: '0 40px 80px rgba(0,0,0,0.45)' }}>
                    <c.Illust />
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        {/* progress dots — mobile only (desktop has the tabs above) */}
        <div className="res-dots" style={{ display: 'flex', gap: 8, justifyContent: 'center', marginTop: 32 }}>
          {caseStudies.map((_, i) => (
            <button key={i} aria-label={`Fallstudie ${i + 1}`} onClick={() => setActive(i)}
              style={{ width: active === i ? 32 : 8, height: 4, borderRadius: 4, border: 'none', padding: 0, cursor: 'pointer', backgroundColor: active === i ? 'var(--electric-2)' : 'rgba(255,255,255,0.2)', transition: `all 0.45s ${EASE}` }} />
          ))}
        </div>
      </div>
    </section>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// AUDIT QUIZ
// ─────────────────────────────────────────────────────────────────────────────
function AuditQuiz() {
  // Three short steps: what exists → links → contact. A person reviews the links
  // afterwards and sends back concrete next steps.
  const [order, setOrder] = useState(false)
  const [step, setStep] = useState(1)
  const [presence, setPresence] = useState<string[]>([])
  const [link, setLink] = useState('')
  const [industry, setIndustry] = useState('')
  const [city, setCity] = useState('')
  const [name, setName] = useState('')
  const [company, setCompany] = useState('')
  const [contact, setContact] = useState('')
  const TOTAL = 3
  const DONE = TOTAL + 1
  const NONE = 'Noch nichts davon'
  const P_MAPS = 'Google-Unternehmensprofil'
  const P_SITE = 'Eigene Website'
  const P_SOCIAL = 'Social-Media-Profile'

  const next = () => setStep(s => Math.min(s + 1, DONE))
  const back = () => setStep(s => Math.max(s - 1, 1))
  const reset = () => { setStep(1); setPresence([]); setLink(''); setIndustry(''); setCity(''); setName(''); setCompany(''); setContact('') }
  const togglePresence = (v: string) => setPresence(p => {
    if (v === NONE) return p.includes(v) ? [] : [v]
    const without = p.filter(x => x !== NONE)
    return without.includes(v) ? without.filter(x => x !== v) : [...without, v]
  })
  const has = (v: string) => presence.includes(v)
  const canStep2 = industry.trim() !== '' && city.trim() !== ''

  const h3: React.CSSProperties = { fontWeight: 700, fontSize: 19, letterSpacing: '-0.02em', color: 'var(--ink)', margin: '0 0 6px', lineHeight: 1.3 }
  const hint: React.CSSProperties = { fontSize: 13, color: 'var(--muted)', margin: '0 0 16px', lineHeight: 1.6 }
  const label: React.CSSProperties = { display: 'block', fontSize: 12, fontWeight: 600, color: 'var(--ink)', margin: '0 0 6px' }
  const input: React.CSSProperties = { width: '100%', padding: '12px 14px', border: '1px solid rgba(16,17,20,0.14)', borderRadius: 12, fontSize: 14, fontFamily: 'inherit', outline: 'none', boxSizing: 'border-box', marginBottom: 12, color: 'var(--ink)', backgroundColor: '#fff' }
  const primary = (disabled: boolean): React.CSSProperties => ({ backgroundColor: disabled ? '#e5e7eb' : '#101114', color: disabled ? '#9ca3af' : '#fff', fontWeight: 600, fontSize: 14, padding: '13px 20px', borderRadius: 999, border: 'none', cursor: disabled ? 'default' : 'pointer', width: '100%', fontFamily: 'inherit', transition: 'background-color 0.2s' })

  const Option = ({ label, selected, onClick }: { label: string; selected: boolean; onClick: () => void }) => (
    <button type="button" onClick={onClick} aria-pressed={selected}
      style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, width: '100%', padding: '12px 16px', textAlign: 'left', backgroundColor: selected ? '#F3F1EE' : '#fff', border: `1px solid ${selected ? '#101114' : 'rgba(16,17,20,0.12)'}`, borderRadius: 14, fontWeight: 500, fontSize: 14, color: 'var(--ink)', cursor: 'pointer', marginBottom: 8, transition: 'all 0.2s ease', fontFamily: 'inherit' }}>
      {label}
      <span aria-hidden style={{
        flexShrink: 0, width: 18, height: 18, borderRadius: 5,
        border: `1.5px solid ${selected ? '#101114' : 'rgba(16,17,20,0.25)'}`,
        backgroundColor: selected ? '#101114' : 'transparent', color: '#fff', fontSize: 11, lineHeight: '15px', textAlign: 'center',
      }}>{selected ? '✓' : ''}</span>
    </button>
  )

  const BackLink = () => (
    <button type="button" onClick={back} style={{ background: 'none', border: 'none', padding: 0, marginTop: 12, fontSize: 13, color: 'var(--muted)', cursor: 'pointer', fontFamily: 'inherit' }}>← Zurück</button>
  )

  return (
    <>
    {order && <ProfileOrderModal onClose={() => setOrder(false)} />}
    <section id="audit-quiz" style={{ backgroundColor: 'var(--electric)', color: '#fff', padding: 'var(--sec-y) var(--rx-edge)', position: 'relative', overflow: 'hidden' }}>
      <ScanBackdrop />
      <div className="audit-grid" style={{ ...SHELL, position: 'relative', display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(0, 500px)', gap: 'clamp(36px, 5vw, 80px)', alignItems: 'center' }}>
        <div className="audit-copy">
          <Reveal>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
              <span style={{ width: 28, height: 1, backgroundColor: 'rgba(255,255,255,0.6)' }} />
              <p className="eyebrow" style={{ color: 'rgba(255,255,255,0.7)' }}>Kostenlos · unverbindlich</p>
            </div>
          </Reveal>
          <MaskHeading
            className="h-md"
            style={{ marginBottom: 24, color: '#fff' }}
            lines={[<>Wir sagen Ihnen,</>, <><span className="serif italic-serif">was jetzt zu tun ist</span></>]}
          />
          <Reveal delay={0.12}>
            <p style={{ fontSize: 16, lineHeight: 1.75, color: 'rgba(255,255,255,0.75)', marginBottom: 34, maxWidth: 460 }}>
              Zeigen Sie uns, was es von Ihrem Unternehmen schon gibt: Google-Maps-Eintrag, Website, Social Media. Wir sehen uns alles an und schicken Ihnen eine klare Anleitung: was Sie zuerst verbessern sollten und welche Schritte danach kommen.
            </p>
          </Reveal>
          <div className="audit-bullets" style={{ display: 'flex', flexDirection: 'column' }}>
            {['Drei kurze Schritte, Ihre Links genügen', 'Konkrete Anleitung statt allgemeiner Tipps', 'Ehrlich: auch was Sie selbst erledigen können'].map((b, i) => (
              <Reveal key={b} delay={0.16 + i * 0.07}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '14px 0', borderTop: '1px solid rgba(255,255,255,0.2)' }}>
                  <span style={{ fontSize: 11, fontWeight: 700, color: 'rgba(255,255,255,0.5)', letterSpacing: '0.1em' }}>{String(i + 1).padStart(2, '0')}</span>
                  <span style={{ fontSize: 15, color: '#fff' }}>{b}</span>
                </div>
              </Reveal>
            ))}
          </div>
          <Reveal delay={0.4}>
            <div style={{ marginTop: 34, paddingTop: 26, borderTop: '1px solid rgba(255,255,255,0.2)' }}>
              <p style={{ fontSize: 17, fontWeight: 700, color: '#fff', margin: '0 0 6px' }}>Noch keine digitale Präsenz?</p>
              <p style={{ fontSize: 14, lineHeight: 1.7, color: 'rgba(255,255,255,0.7)', margin: '0 0 16px', maxWidth: 440 }}>Dann starten Sie direkt mit dem Google-Unternehmensprofil.</p>
              <button onClick={() => setOrder(true)} className="btn btn-md btn-paper">Google-Profil · 149 € einmalig <span className="arw">→</span></button>
            </div>
          </Reveal>
        </div>

        <div style={{ backgroundColor: '#fff', color: 'var(--ink)', borderRadius: 26, padding: 'clamp(26px, 3vw, 38px)', boxShadow: '0 40px 80px rgba(16,17,20,0.28)' }}>
          {step <= TOTAL && (
            <div style={{ marginBottom: 22 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                <span style={{ fontSize: 11, fontWeight: 500, color: '#4b5563' }}>Schritt {step} von {TOTAL}</span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: `repeat(${TOTAL}, 1fr)`, gap: 4 }}>
                {Array.from({ length: TOTAL }, (_, i) => (
                  <div key={i} style={{ height: 4, borderRadius: 2, backgroundColor: i < step ? '#101114' : '#e5e7eb', transition: 'background-color 0.3s' }} />
                ))}
              </div>
            </div>
          )}

          {step === 1 && (
            <div>
              <h3 style={h3}>Was gibt es von Ihrem Unternehmen bereits?</h3>
              <p style={hint}>Mehrfachauswahl möglich.</p>
              {[P_MAPS, P_SITE, P_SOCIAL, NONE].map(o => (
                <Option key={o} label={o} selected={has(o)} onClick={() => togglePresence(o)} />
              ))}
              <button type="button" disabled={!presence.length} onClick={next} style={{ ...primary(!presence.length), marginTop: 6 }}>Weiter</button>
            </div>
          )}

          {step === 2 && (
            <div>
              <h3 style={h3}>{has(NONE) ? 'Womit und wo sind Sie tätig?' : 'Wo finden wir Sie online?'}</h3>
              <p style={hint}>{has(NONE) ? 'Dann starten wir bei null, so wissen wir, womit wir anfangen.' : 'Ein Link genügt, den Rest sehen wir uns selbst an.'}</p>
              {!has(NONE) && (<>
                <label style={label} htmlFor="q-link">Link</label>
                <input id="q-link" style={input} value={link} onChange={e => setLink(e.target.value)} placeholder="Google Maps, Website oder Social Media" inputMode="url" />
              </>)}
              <label style={label} htmlFor="q-industry">Branche</label>
              <input id="q-industry" style={input} value={industry} onChange={e => setIndustry(e.target.value)} placeholder="z. B. Heizungsbau, Zahnarztpraxis, Autowerkstatt" />
              <label style={label} htmlFor="q-city">Stadt</label>
              <input id="q-city" style={input} value={city} onChange={e => setCity(e.target.value)} placeholder="z. B. Dortmund" autoComplete="address-level2" />
              <button type="button" disabled={!canStep2} onClick={next} style={{ ...primary(!canStep2), marginTop: 2 }}>Weiter</button>
              <BackLink />
            </div>
          )}

          {step === 3 && (
            <div>
              <h3 style={h3}>Wohin dürfen wir Ihre Anleitung schicken?</h3>
              <p style={hint}>Wir prüfen Ihre Angaben und melden uns persönlich mit den nächsten Schritten.</p>
              <input style={input} value={name} onChange={e => setName(e.target.value)} placeholder="Ihr Name" autoComplete="name" />
              <input style={input} value={company} onChange={e => setCompany(e.target.value)} placeholder="Name Ihres Unternehmens" autoComplete="organization" />
              <input style={input} value={contact} onChange={e => setContact(e.target.value)} placeholder="Telefon oder E-Mail" autoComplete="email" />
              <button type="button" disabled={!name.trim() || !contact.trim()} onClick={next} style={{ ...primary(!name.trim() || !contact.trim()), marginTop: 2 }}>Anleitung anfordern</button>
              <p style={{ fontSize: 11.5, color: '#9ca3af', lineHeight: 1.6, margin: '12px 0 0' }}>
                Mit dem Absenden stimmen Sie zu, dass wir Sie zu Ihrer Anfrage kontaktieren. Keine Werbung, keine Weitergabe an Dritte.
              </p>
              <BackLink />
            </div>
          )}

          {step === DONE && (
            <div style={{ textAlign: 'center', padding: '12px 0' }}>
              <div style={{ width: 52, height: 52, borderRadius: '50%', backgroundColor: '#F0EEEA', color: '#101114', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px', fontSize: 24, fontWeight: 700 }}>✓</div>
              <h3 style={{ ...h3, fontSize: 20, marginBottom: 10 }}>Danke, {name.trim()}!</h3>
              <p style={{ fontSize: 14, color: 'var(--muted)', lineHeight: 1.7, margin: '0 0 18px' }}>
                Wir sehen uns Ihre Angaben an und melden uns mit Ihrer Anleitung unter <strong style={{ color: 'var(--ink)' }}>{contact}</strong>.
              </p>
              <div style={{ textAlign: 'left', backgroundColor: '#F7F6F4', border: '1px solid #E4E1DB', borderRadius: 14, padding: '14px 16px', marginBottom: 18 }}>
                <p className="eyebrow" style={{ fontSize: 9.5, color: '#101114', marginBottom: 8 }}>Ihre Angaben</p>
                <p style={{ fontSize: 13, lineHeight: 1.7, color: 'var(--ink)', margin: 0, overflowWrap: 'anywhere' }}>
                  <span>{industry}</span> · <span>{city}</span><br />
                  {presence.map((x, i) => <span key={x}>{i > 0 && ', '}{x}</span>)}
                  {link.trim() && <><br /><span>{link.trim()}</span></>}
                </p>
              </div>
              <button type="button" onClick={reset} style={{ backgroundColor: '#F3F1EE', color: '#101114', fontWeight: 500, fontSize: 13, padding: '9px 20px', borderRadius: 10, border: '1px solid #E4E1DB', cursor: 'pointer', fontFamily: 'inherit' }}>Neue Anfrage</button>
            </div>
          )}
        </div>
      </div>
    </section>
    </>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// FAQ
// ─────────────────────────────────────────────────────────────────────────────
const faqs = [
  { q: 'Wie schnell verbessert sich meine lokale Sichtbarkeit?', a: 'Nach der Arbeit an Profil und Verzeichnissen zeigen sich erste Veränderungen bei Aufrufen und Anrufen häufig innerhalb weniger Wochen. Bewertungen, Website-Inhalte und KI-Sichtbarkeit bauen sich über Monate auf. Wir messen von Anfang an, damit Sie sehen, was sich bewegt.' },
  { q: 'Können Sie Platz 1 bei Google garantieren?', a: "Nein. Und niemand kann das seriös versprechen. Google bewertet lokale Ergebnisse unter anderem nach Relevanz, Entfernung zum Suchenden und Bekanntheit des Unternehmens. Auf einen Teil davon haben wir direkten Einfluss, auf anderes nicht. Was wir zusagen: Wir bringen alle beeinflussbaren Faktoren in Ordnung, arbeiten kontinuierlich daran und zeigen Ihnen an konkreten Zahlen, was sich bewegt." },
  { q: 'Brauche ich unbedingt eine Website?', a: "Für den Start nicht zwingend. Ein vollständig gepflegtes Google-Unternehmensprofil kann die erste Grundlage sein. Sobald Sie mehrere Leistungen, mehrere Regionen oder erklärungsbedürftige Angebote haben, wird die Website aber zur Wissensbasis, aus der Google und KI-Systeme ihre Antworten über Sie ziehen." },
  { q: 'Können Sie meine bestehende Website optimieren?', a: 'In den meisten Fällen ja. Wir prüfen Struktur, Inhalte und Technik Ihrer bestehenden Website und verbessern gezielt das, was Sichtbarkeit und Anfragen blockiert. Nur wenn die technische Basis eine sinnvolle Weiterentwicklung nicht zulässt, empfehlen wir einen Neuaufbau.' },
  { q: 'Wie bekomme ich mehr Google-Bewertungen?', a: 'Indem Sie zu einem festen Zeitpunkt fragen, am besten direkt nach einem gelungenen Auftrag, den Weg zur Abgabe so kurz wie möglich machen und auf Bewertungen antworten. Gekaufte oder erfundene Bewertungen verstoßen gegen die Google-Richtlinien und können zur Sperrung des Profils führen. Wir richten einen Ablauf ein, der echte Bewertungen mit konkreten Erfahrungen bringt.' },
  { q: 'Wie kann mein Unternehmen in ChatGPT erscheinen?', a: "Indem die Informationen über Ihr Unternehmen im Web klar, zugänglich und widerspruchsfrei sind: verständlich beschriebene Leistungen, eine logisch strukturierte Website, übereinstimmende Angaben auf allen Plattformen, externe Erwähnungen und Inhalte, die für Suchsysteme abrufbar sind. Eine separate \"KI-Optimierung\" jenseits sauberer Grundlagen gibt es nicht, wir sorgen dafür, dass diese Grundlagen stimmen." },
  { q: 'Was kostet die laufende Betreuung?', a: 'Die Website gibt es als monatliches Paket: One Pager für 30 €, Local Website für 299 € und AI Plus für 499 € im Monat. Die Social-Media-Betreuung kostet 199 € im Monat, zusätzlich zu einem Paket oder ganz allein. Nur das Google-Unternehmensprofil einzurichten kostet einmalig 149 €. Nach dem kostenlosen Sichtbarkeits-Check erhalten Sie eine Empfehlung, die zu Ihrer Situation und Ihrem Budget passt, ohne versteckte Gebühren.' },
  { q: 'Für welche Unternehmen eignet sich lokale Optimierung?', a: 'Für alle, deren Kunden aus der Umgebung kommen: Handwerksbetriebe, Werkstätten, Praxen, Kanzleien, Restaurants, Salons und Dienstleister mit Servicegebiet. Entscheidend ist nicht die Branche, sondern dass Kunden lokal suchen, ob Sie ein Ladengeschäft haben oder zu Ihren Kunden fahren.' },
]

function FAQ() {
  const [open, setOpen] = useState<number | null>(0)
  return (
    <section id="faq" style={{ backgroundColor: 'var(--bone)', padding: '0 var(--rx-edge) var(--sec-y)' }}>
      <JsonLd data={{
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: faqs.map(f => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: { '@type': 'Answer', text: f.a },
        })),
      }} />
      <div style={{ ...SHELL, maxWidth: 940 }}>
        <div style={{ textAlign: 'center', marginBottom: 'clamp(32px, 4vw, 48px)' }}>
          <MaskHeading className="h-md" lines={[<>Häufige Fragen beantwortet</>]} />
          <Reveal delay={0.12}>
            <p style={{ fontSize: 16, color: 'var(--muted)', margin: '14px auto 0', maxWidth: 520 }}>Alles, was Sie wissen müssen, bevor Sie Ihren Sichtbarkeits-Check starten.</p>
          </Reveal>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {faqs.map((f, i) => {
            const isOpen = open === i
            return (
              <div key={i} className={isOpen ? 'd-card' : 'd-card-flat'} style={{ borderRadius: 20, transition: 'box-shadow .35s ease' }}>
                <button onClick={() => setOpen(isOpen ? null : i)} aria-expanded={isOpen}
                  style={{
                    width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 24,
                    padding: 'clamp(20px, 2vw, 26px) clamp(20px, 2.4vw, 30px)', background: 'none', border: 'none', cursor: 'pointer',
                    textAlign: 'left', fontFamily: 'inherit',
                  }}>
                  <span style={{ fontSize: 'clamp(16px, 1.4vw, 19px)', fontWeight: 600, lineHeight: 1.3, color: isOpen ? 'var(--electric)' : 'var(--ink)', transition: 'color 0.35s ease' }}>{f.q}</span>
                  <span style={{
                    flexShrink: 0, width: 36, height: 36, borderRadius: 12,
                    backgroundColor: isOpen ? 'var(--electric)' : 'var(--brand-soft)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    transform: isOpen ? 'rotate(45deg)' : 'none',
                    transition: `transform 0.5s ${EASE}, background-color 0.35s ease`,
                  }}>
                    <svg width="13" height="13" viewBox="0 0 14 14"><path d="M7 1v12M1 7h12" stroke={isOpen ? '#fff' : '#101114'} strokeWidth="1.8" strokeLinecap="round" /></svg>
                  </span>
                </button>
                <div style={{ overflow: 'hidden', maxHeight: isOpen ? 400 : 0, transition: `max-height 0.6s ${EASE}` }}>
                  <p className="faq-answer" style={{ margin: 0, padding: '0 clamp(20px, 2.4vw, 30px) 26px', paddingRight: 72, maxWidth: 820, fontSize: 15.5, lineHeight: 1.75, color: 'var(--muted)' }}>{f.a}</p>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// FOOTER
// ─────────────────────────────────────────────────────────────────────────────

function Footer() {
  // Recto-Fußzeile: ruhig, Haarlinien, Links in Ink/Grau. Inhalte wie bisher (interne Links, Kontakt).
  const linkStyle: React.CSSProperties = { display: 'block', width: 'fit-content', fontSize: 13.5, color: 'var(--muted)', marginBottom: 10 }
  const head: React.CSSProperties = { fontWeight: 500, fontSize: 12, color: 'var(--ink)', margin: '0 0 16px' }
  return (
    <footer className="rx-site-footer" style={{ backgroundColor: 'var(--bone)', color: 'var(--ink)', padding: 'clamp(56px, 6vw, 80px) var(--rx-edge) 32px', position: 'relative', borderTop: '1px solid var(--border)' }}>
      <div style={{ ...SHELL, position: 'relative' }}>
        <div className="footer-grid" style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1.4fr) repeat(3, minmax(0,1fr))', gap: 'clamp(28px, 4vw, 56px)', marginBottom: 'clamp(40px, 5vw, 64px)' }}>
          <div>
            <p style={{ display: 'flex', alignItems: 'baseline', fontWeight: 500, fontSize: 29, letterSpacing: '-1.4px', lineHeight: 1, margin: '0 0 16px' }}><img src="/logo-fox.svg" alt="" width={38} height={37} aria-hidden="true" style={{ height: '1.7em', width: 'auto', alignSelf: 'center', marginRight: '0.32em', flexShrink: 0 }} />Orts<em style={{ fontFamily: 'var(--serif)', fontStyle: 'italic', fontSize: '1.22em', color: 'var(--accent)', fontWeight: 400, letterSpacing: '-0.03em' }}>Fuchs</em></p>
            <p style={{ fontSize: 14, lineHeight: 1.7, color: 'var(--muted)', maxWidth: 320, margin: '0 0 22px' }}>
              Gute Arbeit. Besser gefunden. Das einheitliche System für lokale Sichtbarkeit bei Google, KI und Offline-Kanälen.
            </p>
            <a href={homeHref('unternehmen')} className="btn btn-md btn-electric">Sichtbarkeitsindex prüfen <span className="arw">→</span></a>
          </div>
          {[
            { title: 'Navigation', items: [['Sichtbarkeit', 'leistungen'], ['Wo man Sie sucht', '/leistungen'], ['Preise', '/preise'], ['Ratgeber', '/ratgeber'], ['Glossar', '/glossar'], ['FAQ', 'faq']] as [string, string][] },
          ].map(col => (
            <div key={col.title}>
              <p style={head}>{col.title}</p>
              {col.items.map(([l, target]) => (
                <a key={l} href={linkHref(target)} className="ul" style={linkStyle}>{l}</a>
              ))}
            </div>
          ))}
          <div>
            <p style={head}>Rechtliches</p>
            {[['Impressum', '/impressum'], ['Datenschutz', '/datenschutz'], ['AGB', '/agb']].map(([l, href]) => (
              <a key={l} href={href} className="ul" style={linkStyle}>{l}</a>
            ))}
          </div>
          <div>
            <p style={head}>Kontakt</p>
            <p style={{ fontSize: 13.5, color: 'var(--muted)', lineHeight: 1.9, margin: 0 }}>
              {COMPANY.street && <>{COMPANY.street}<br />{COMPANY.zip} {COMPANY.city}, {COMPANY.country}<br /></>}
              {COMPANY.phone && <><a href={phoneHref()} className="ul" style={{ color: 'inherit' }}>{COMPANY.phone}</a><br /></>}
              <a href={`mailto:${COMPANY.email}`} className="ul" style={{ color: 'inherit' }}>{COMPANY.email}</a>
            </p>
            {socialLinks().length > 0 && (
              <p style={{ fontSize: 13.5, lineHeight: 1.9, margin: '10px 0 0', display: 'flex', flexWrap: 'wrap', gap: '0 14px' }}>
                {socialLinks().map(s => (
                  <a key={s.name} href={s.url} target="_blank" rel="noopener noreferrer me" className="ul" style={{ color: 'var(--muted)' }}>{s.name}</a>
                ))}
              </p>
            )}
          </div>
        </div>

        <div style={{ borderTop: '1px solid var(--divider)', paddingTop: 22, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <p style={{ fontSize: 12, color: 'var(--muted)', margin: 0 }}>© 2026 OrtsFuchs. Alle Rechte vorbehalten.</p>
          <p style={{ fontSize: 12, color: 'var(--muted)', margin: 0 }}>Keine Tracking-Cookies · Schriften und Daten in der EU</p>
        </div>
      </div>
    </footer>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// SERVICE PAGES — standalone landing page per service, one per paid-ad angle.
// Each one stands alone (own hero, own CTA) and cross-links to the others,
// rather than asking a visitor to piece together a bundle up front.
// ─────────────────────────────────────────────────────────────────────────────
type ServicePageData = {
  slug: string
  Illust: React.ComponentType
  kicker: string
  heroTitle: string
  heroSubtitle: string
  whatTitle: string
  whatBody: string
  howTitle: string
  howItems: { title: string; body: string }[]
  receiveTitle: string
  receiveItems: string[]
  whyTitle: string
  whyBody: string
  faq: { q: string; a: string }[]
  ctaTitle: string
  ctaBody: string
}

const servicePages: ServicePageData[] = [
  {
    slug: 'google-unternehmensprofil',
    Illust: IllustMapsProfile,
    kicker: 'GOOGLE MAPS & UNTERNEHMENSPROFIL',
    heroTitle: 'Google Maps ist Pflicht für lokale Unternehmen',
    heroSubtitle: 'Menschen suchen in der Nähe, lesen Bewertungen und rufen direkt an. Wir richten Ihr Google-Unternehmensprofil so ein, dass es vollständig, aktuell und vertrauenswürdig ist.',
    whatTitle: 'Was ist das Google-Unternehmensprofil?',
    whatBody: 'Ihr Eintrag bei Google Maps und in der Google-Suche: Name, Kategorie, Leistungen, Öffnungszeiten, Fotos und Bewertungen. Für viele Kunden ist er der kürzeste Weg von der Suche zum Anruf, oft noch bevor sie Ihre Website sehen.',
    howTitle: 'Was wir für Ihr Profil tun',
    howItems: [
      { title: 'Einrichtung', body: 'Wir erstellen Ihr Profil oder übernehmen und überarbeiten ein bestehendes.' },
      { title: 'Hauptkategorie und Leistungen', body: 'Die Hauptkategorie entscheidet, bei welchen Suchen Google Sie überhaupt zeigt. Wir wählen sie sorgfältig und beschreiben Ihre Leistungen klar.' },
      { title: 'Angaben, die überall stimmen', body: 'Kontaktdaten, Öffnungszeiten, Servicegebiet und die Verbindung zur Website, einheitlich mit Ihren anderen Einträgen im Netz.' },
      { title: 'Bewertungen', body: 'Sie bekommen einen Link und eine Vorlage, mit der Sie zufriedene Kunden einfach um eine Bewertung bitten.' },
    ],
    receiveTitle: 'Was Sie erhalten',
    receiveItems: [
      'Ein vollständig eingerichtetes Google-Profil, einmalig, ohne Abo.',
      'Eine klare Kategorie und Leistungen, damit Google versteht, wofür Sie stehen.',
      'Einheitliche Kontaktdaten, Öffnungszeiten und die Verbindung zur Website.',
      'Link und Vorlage für echte Google-Bewertungen.',
    ],
    whyTitle: 'Warum Google Maps zuerst kommt',
    whyBody: 'Wer einen Handwerker, eine Praxis oder einen Dienstleister in der Nähe sucht, entscheidet meist schnell und zwischen wenigen Anbietern auf der Karte. Ein unvollständiges Profil überlässt diese Anfragen den Mitbewerbern, auch wenn Ihre Arbeit besser ist.',
    faq: [
      { q: 'Können Sie Platz 1 auf Google Maps garantieren?', a: 'Nein, das kann niemand seriös versprechen. Google berücksichtigt unter anderem die Entfernung zum Suchenden und die Bekanntheit des Unternehmens. Wir bringen alles in Ordnung, was sich beeinflussen lässt.' },
      { q: 'Brauche ich ein physisches Ladengeschäft, um Google Business Profile zu nutzen?', a: 'Nein. Dienstleistungsunternehmen, die zu ihren Kunden fahren, können optimierte Profile mit festgelegten Servicegebieten betreiben, ohne die Privatadresse offenzulegen.' },
      { q: 'Was kostet das Google-Profil?', a: 'Die Einrichtung kostet einmalig 149 €, ohne Abo. In den Website-Paketen Local Website (299 € im Monat) und AI Plus (499 € im Monat) ist das Google-Profil bereits enthalten, bei AI Plus mit erweiterter Optimierung. Wechseln Sie innerhalb von 60 Tagen zu Local Website, rechnen wir die 149 € auf den ersten Monat an.' },
    ],
    ctaTitle: 'Kostenloser Check Ihres Google-Profils',
    ctaBody: 'Wir prüfen Ihr Google-Unternehmensprofil und zeigen, was fehlt und was Sie zuerst verbessern sollten.',
  },
  {
    slug: 'website-google-suche',
    Illust: IllustWebsiteSearch,
    kicker: 'WEBSITE & GOOGLE SEARCH',
    heroTitle: 'Google Search schaut nicht nur auf Ihre Website',
    heroSubtitle: 'Über den Links stehen heute eine KI-Antwort und eine Karte mit drei Betrieben. Google sammelt Informationen über Sie im ganzen Netz: auf Ihrer Website, im Google-Profil, in Bewertungen und sozialen Netzwerken. Wir sorgen dafür, dass Google Sie findet und jede Kundenfrage beantworten kann.',
    whatTitle: 'Was eine gute lokale Website ausmacht',
    whatBody: 'Eine gute Website sieht nicht nur gut aus. Sie beantwortet die Fragen Ihrer Kunden: Was bieten Sie an, wo sind Sie tätig, welche Arbeiten haben Sie schon gemacht und wie erreicht man Sie. Genau daraus lesen auch Google und KI-Systeme, wer Sie sind.',
    howTitle: 'Drei Pakete, je nachdem, wo Sie stehen',
    howItems: [
      { title: 'One Pager', body: 'Eine Seite mit Leistungen und Kontakt, optimiert für das Smartphone, Hosting und Technik inklusive. Der schnelle Einstieg.' },
      { title: 'Local Website', body: 'Eine Seite pro Leistung und Ort, jeden Monat 3 neue Artikel, laufend aktualisiertes SEO und ein eingerichtetes Google-Unternehmensprofil.' },
      { title: 'AI Plus', body: 'Alles aus Local Website und dazu Arbeit außerhalb Ihrer Website: Links und Erwähnungen auf anderen Seiten, gepflegtes Google-Profil, Bewertungen, Verzeichnisse und monatlicher KI-Monitor.' },
      { title: 'Technik in jedem Paket', body: 'Ladezeiten, mobile Darstellung und strukturierte Daten, damit Ihre Inhalte gefunden und richtig verstanden werden.' },
    ],
    receiveTitle: 'Was Sie erhalten',
    receiveItems: [
      'Eine Website, die in einfachen Worten erklärt, was Sie tun und wo Sie arbeiten.',
      'Eigene Seiten für Ihre Leistungen und Orte (ab Local Website).',
      'Hosting und technische Betreuung in jedem Paket.',
    ],
    whyTitle: 'Warum die Website die Basis bleibt',
    whyBody: 'Google-Profil, Bewertungen und soziale Netzwerke verweisen alle auf einen Punkt: Ihre Website. Fehlen dort klare Antworten, brechen Interessenten genau in dem Moment ab, in dem sie sich entscheiden wollten – und KI-Systeme haben keine verlässliche Quelle über Sie.',
    faq: [
      { q: 'Welches Paket passt zu mir?', a: 'One Pager, wenn Sie schnell einen professionellen Auftritt brauchen. Local Website, wenn Kunden Sie über Google finden sollen: Seiten für Leistungen und Orte, 3 neue Artikel im Monat und laufendes SEO. AI Plus mit 5 Artikeln im Monat, wenn Konkurrenten öfter empfohlen werden als Sie: Dann arbeiten wir auch außerhalb Ihrer Website: Links und Erwähnungen auf anderen Seiten, Google-Profil, Bewertungen, Verzeichnisse und KI-Suche.' },
      { q: 'Können Sie meine bestehende Website optimieren?', a: 'In den meisten Fällen ja. Wir prüfen Struktur, Inhalte und Technik Ihrer bestehenden Website und verbessern gezielt das, was Sichtbarkeit und Anfragen blockiert. Nur wenn die technische Basis eine sinnvolle Weiterentwicklung nicht zulässt, empfehlen wir einen Neuaufbau.' },
      { q: 'Brauche ich unbedingt eine Website?', a: 'Für den Start reicht ein gut gepflegtes Google-Unternehmensprofil oft aus. Sobald Sie aber mehrere Leistungen, mehrere Regionen oder erklärungsbedürftige Angebote haben, ist die Website der Ort, an dem all das verständlich zusammenkommt – auch für KI-Systeme.' },
    ],
    ctaTitle: 'Kostenloser Check: Was Google über Sie findet',
    ctaBody: 'Wir prüfen Struktur, Inhalte und Technik Ihrer Website und zeigen Ihnen, welche Schritte Ihre Sichtbarkeit bei Google und in der KI-Suche am stärksten verbessern.',
  },
  {
    slug: 'ki-sichtbarkeit',
    Illust: IllustAIOptimization,
    kicker: 'KI-SUCHE',
    heroTitle: 'Lokale Suche beginnt immer öfter mit einer Frage an die KI',
    heroSubtitle: 'ChatGPT, Perplexity und die KI-Übersichten bei Google nennen nur wenige Anbieter, und zwar die, die sie eindeutig verstehen und für vertrauenswürdig halten.',
    whatTitle: 'Was heißt „in der KI-Suche sichtbar“?',
    whatBody: 'KI-Assistenten stellen ihre Antworten aus dem zusammen, was im Netz über Ihr Unternehmen steht: Website, Google-Profil, Verzeichnisse, Bewertungen und Social Media. Sichtbar wird, wer dort klar und widerspruchsfrei beschrieben ist. Einen Trick jenseits sauberer Grundlagen gibt es nicht.',
    howTitle: 'Was die KI über Sie verstehen muss',
    howItems: [
      { title: 'Was Sie anbieten', body: 'Klare Beschreibungen Ihrer Leistungen auf der Website und im Google-Profil, mit strukturierten Daten, die Maschinen lesen können.' },
      { title: 'Wo Sie tätig sind', body: 'Ort und Servicegebiet eindeutig und überall gleich angegeben.' },
      { title: 'Was Kunden über Sie sagen', body: 'Echte Bewertungen und Erwähnungen, auf die sich KI-Systeme stützen können.' },
      { title: 'Ob Ihre Angaben übereinstimmen', body: 'Einheitliche Daten auf Website, Karten, Verzeichnissen und Social Media, widersprüchliche Angaben machen die KI unsicher.' },
    ],
    receiveTitle: 'Was Sie erhalten',
    receiveItems: [
      'Inhalte, die die Fragen Ihrer Kunden direkt beantworten, für Google und die KI-Suche.',
      'Einheitliche Unternehmensdaten in Branchenverzeichnissen und auf Kartendiensten.',
      'Regelmäßiges Monitoring, wie KI-Assistenten Ihr Unternehmen darstellen, mit Empfehlungen.',
    ],
    whyTitle: 'Warum das jetzt wichtig wird',
    whyBody: 'Immer mehr Menschen fragen einen KI-Assistenten, bevor sie Google öffnen. Die Antwort nennt nur wenige Anbieter. Wer dort fehlt, wird gar nicht erst verglichen.',
    faq: [
      { q: 'Wie unterscheidet sich das von klassischem SEO?', a: 'Die Grundlagen sind dieselben: klare Inhalte, saubere Technik, einheitliche Angaben. Der Unterschied: Eine KI zeigt keine Trefferliste, sondern nennt wenige Anbieter, deshalb zählt, wie eindeutig und vertrauenswürdig Ihr Unternehmen beschrieben ist.' },
      { q: 'Können Sie eine Empfehlung durch ChatGPT garantieren?', a: 'Nein. Niemand kontrolliert, was eine KI antwortet. Wir sorgen dafür, dass alles, was sie über Sie finden kann, klar, aktuell und stimmig ist, und prüfen regelmäßig, wie Sie dargestellt werden.' },
      { q: 'In welchem Paket ist das enthalten?', a: 'Im Paket AI Plus für 499 € im Monat: Website mit monatlich neuen Artikeln, Links und Erwähnungen auf anderen Seiten, laufend gepflegtes Google-Profil, Bewertungen, Verzeichnisse mit überall gleichen Daten und der KI-Monitor: jeden Monat 10 Kundenfragen an ChatGPT, mit Bericht.' },
    ],
    ctaTitle: 'Kostenloser Check Ihrer KI-Sichtbarkeit',
    ctaBody: 'Wir sagen Ihnen, was Sie zuerst verbessern sollten.',
  },
  {
    slug: 'reviews',
    Illust: IllustReviews,
    kicker: 'GOOGLE- & TRUSTPILOT-BEWERTUNGEN',
    heroTitle: 'Machen Sie aus jedem Kunden eine 5-Sterne-Bewertung',
    heroSubtitle: 'Strategisches Bewertungsmanagement erzeugt einen stetigen Strom verifizierter Top-Bewertungen auf den Plattformen, die Kaufentscheidungen beeinflussen.',
    whatTitle: 'Was ist strategisches Bewertungsmanagement?',
    whatBody: 'Bewertungsmanagement erzeugt einen stetigen Strom verifizierter Top-Bewertungen auf den Plattformen, die Kaufentscheidungen beeinflussen.',
    howTitle: 'Wie wir Ihr Bewertungsprofil aufbauen',
    howItems: [
      { title: 'Automatisierte Anfragen', body: 'Wir integrieren automatisierte SMS- und E-Mail-Abläufe, die nach dem Kundenkontakt ausgelöst werden.' },
      { title: 'Reibungslose Abgabe', body: 'Wir bauen direkte Bewertungsportale, über die Kunden mit wenigen Klicks Feedback abgeben können.' },
      { title: 'SEO-optimierte Antworten', body: 'Wir verfassen professionelle Antworten mit relevanten Keywords, die das lokale Suchranking unterstützen.' },
      { title: 'Benachrichtigungssysteme', body: 'Wir richten sofortige Benachrichtigungen ein, um kritisches Feedback effizient zu bearbeiten.' },
    ],
    receiveTitle: 'Was Sie erhalten',
    receiveItems: [
      'Mehr und häufigere 5-Sterne-Bewertungen bei Google und Trustpilot.',
      'Bessere lokale Suchrelevanz dank keywordreichem Kundenfeedback.',
      'Conversion-Badges auf Ihrer Website, die Besuchern Live-Sternebewertungen zeigen.',
    ],
    whyTitle: 'Warum die Bewertungsgeschwindigkeit den Umsatz antreibt',
    whyBody: 'Käufer gewichten Kundenfeedback deutlich stärker als Werbebotschaften. Unternehmen mit aktiven 5-Sterne-Bewertungen konvertieren Interessenten deutlich zuverlässiger als Mitbewerber mit wenigen oder veralteten Bewertungen.',
    faq: [
      { q: 'Ist es im Einklang mit den Plattformrichtlinien, um Bewertungen zu bitten?', a: 'Ja. Google und Trustpilot erlauben es Unternehmen, Kunden um authentisches Feedback zu bitten. Wir halten uns strikt an die Plattformrichtlinien und vermeiden gefilterte oder incentivierte Bewertungen.' },
      { q: 'Wie gehen Sie mit negativem Kundenfeedback um?', a: 'Wir richten schnelle Benachrichtigungsabläufe und öffentliche Antwortstrukturen ein, die Anliegen professionell adressieren und Verantwortungsbewusstsein gegenüber potenziellen Kunden zeigen.' },
    ],
    ctaTitle: 'Kostenloser Check Ihres Bewertungsprofils',
    ctaBody: 'Vergleichen Sie Ihre aktuelle Bewertungsgeschwindigkeit und Sternebewertung mit den führenden Mitbewerbern in Ihrem Markt.',
  },
  {
    slug: 'local-citations',
    Illust: IllustCitations,
    kicker: 'LOKALE VERZEICHNISSE & ERWÄHNUNGEN',
    heroTitle: 'Überall dieselben Angaben, überall auffindbar',
    heroSubtitle: 'Wir bringen Ihre Firmendaten auf allen relevanten Portalen in Übereinstimmung und sorgen dafür, dass Ihr Unternehmen dort auftaucht, wo in Ihrer Branche und Region gesucht wird.',
    whatTitle: 'Was sind lokale Verzeichnisse und Erwähnungen?',
    whatBody: 'Jede Nennung Ihres Unternehmens außerhalb Ihrer eigenen Kanäle (Branchenportale, Kartendienste, Kammer- und Verbandsverzeichnisse, lokale Medien) bestätigt, dass es Ihren Betrieb gibt und dass die Angaben stimmen. Diese Quellen nutzen Suchmaschinen und KI-Systeme, um sich ein Bild von Ihnen zu machen.',
    howTitle: 'Wie wir vorgehen',
    howItems: [
      { title: 'Bestandsaufnahme', body: 'Wir erfassen, wo Ihr Unternehmen bereits eingetragen ist, inklusive vergessener Einträge mit alter Adresse oder alter Rufnummer.' },
      { title: 'Korrektur und Bereinigung', body: 'Wir korrigieren abweichende Angaben, führen Dubletten zusammen und lassen veraltete Einträge entfernen.' },
      { title: 'Gezielter Ausbau', body: 'Wir legen fehlende Einträge auf den Portalen an, die in Ihrer Branche und Ihrer Region tatsächlich Reichweite haben, statt auf hunderten belanglosen Verzeichnissen.' },
      { title: 'Laufende Kontrolle', body: 'Wir prüfen regelmäßig, ob Angaben von Dritten verändert wurden, und halten Name, Adresse und Telefonnummer überall identisch.' },
    ],
    receiveTitle: 'Was Sie erhalten',
    receiveItems: [
      'Einheitliche Firmendaten auf allen relevanten Plattformen (NAP-Konsistenz).',
      'Eine dokumentierte Übersicht Ihrer Einträge mit Zugangsdaten und Status.',
      'Eine stabilere Grundlage für Ihre Platzierung bei Google Maps und für KI-Antworten über Ihr Unternehmen.',
    ],
    whyTitle: 'Warum widersprüchliche Angaben teuer sind',
    whyBody: 'Eine alte Telefonnummer in einem vergessenen Portal kostet Sie zweimal: Anrufe, die nirgends ankommen, und Signale, die Ihrer Sichtbarkeit widersprechen. Konsistenz ist unspektakuläre Arbeit, und einer der häufigsten Gründe, warum ein gut gepflegtes Google-Profil trotzdem nicht nach oben kommt.',
    faq: [
      { q: 'Brauche ich Einträge in hunderten Verzeichnissen?', a: 'Nein. Entscheidend sind die Portale, die in Ihrer Branche und Region tatsächlich genutzt und von Suchmaschinen ausgewertet werden. Masse an belanglosen Einträgen bringt nichts und erschwert die Pflege.' },
      { q: 'Was passiert mit alten, falschen Einträgen?', a: 'Wir beantragen Korrektur oder Löschung. Bei manchen Portalen dauert das einige Wochen, weil die Freigabe beim Betreiber liegt, wir verfolgen den Status und melden zurück.' },
    ],
    ctaTitle: 'Kostenloser Check Ihrer Einträge',
    ctaBody: 'Wir prüfen, wo Ihr Unternehmen eingetragen ist, welche Angaben voneinander abweichen und welche Portale in Ihrer Region fehlen.',
  },
  {
    slug: 'social-media',
    Illust: IllustSocial,
    kicker: 'SOCIAL MEDIA',
    heroTitle: 'In sozialen Netzwerken sehen Kunden Menschen',
    heroSubtitle: 'Team, Arbeitsweise und echte Ergebnisse machen Ihr Unternehmen vertraut, schon vor dem ersten Anruf. Dafür müssen Sie kein Influencer werden.',
    whatTitle: 'Was wir unter Social-Media-Betreuung verstehen',
    whatBody: 'Regelmäßige, ehrliche Beiträge auf Instagram und Facebook: wer Sie sind, wie Sie arbeiten und was dabei herauskommt. Wir planen, bereiten vor und veröffentlichen, Sie liefern Einblicke aus Ihrem Alltag.',
    howTitle: 'So läuft die Betreuung',
    howItems: [
      { title: 'Redaktionsplan', body: 'Wir planen Themen rund um Ihre Leistungen, echte Projekte und Ihre Region.' },
      { title: 'Vorbereitung der Beiträge', body: 'Wir gestalten die Beiträge und schreiben die Texte, Sie geben sie frei.' },
      { title: 'Regelmäßiges Posten', body: 'Wir veröffentlichen nach Plan, damit Ihr Profil sichtbar aktiv bleibt.' },
      { title: 'Verbindung zu Ihren Leistungen', body: 'Profil, Links und Beiträge führen zu Website, Google-Profil und Anfrage.' },
    ],
    receiveTitle: 'Was Sie erhalten',
    receiveItems: [
      'Ein aktives Profil, das zeigt: Hier arbeiten echte Menschen.',
      'Beiträge, die zu Ihren Leistungen und Ihrer Region passen.',
      'Kein eigener Aufwand für Planung und Veröffentlichung.',
    ],
    whyTitle: 'Warum Social Media Vertrauen schafft',
    whyBody: 'Viele Kunden sehen sich vor dem Anruf kurz Ihr Profil an. Ein gepflegter Feed zeigt, dass Ihr Unternehmen aktiv ist und dass hinter dem Namen Menschen stehen. Ein verwaistes Profil wirft dagegen Fragen auf.',
    faq: [
      { q: 'Wie oft wird gepostet?', a: 'Die Frequenz legen wir gemeinsam im Redaktionsplan fest, so, dass sie zu Ihrem Alltag und Ihren Themen passt.' },
      { q: 'Kann ich Social Media ohne Website buchen?', a: 'Ja. Die Social-Media-Betreuung kostet 199 € im Monat und lässt sich zu jedem Paket dazu buchen, oder ganz allein.' },
      { q: 'Muss ich selbst vor die Kamera?', a: 'Nein. Fotos von Projekten, dem Team oder der Werkstatt reichen oft völlig. Wer mag, zeigt sich. Pflicht ist das nicht.' },
    ],
    ctaTitle: 'Kostenlose Social-Media-Analyse',
    ctaBody: 'Wir sehen uns Ihre Profile an und sagen Ihnen, was fehlt und womit Sie anfangen sollten.',
  },
  {
    slug: 'google-meta-ads',
    Illust: IllustAds,
    kicker: 'GOOGLE- & META-ANZEIGEN',
    heroTitle: 'Sofortige Sichtbarkeit, während organische Rankings wachsen',
    heroSubtitle: 'Google- & Meta-Anzeigen bringen Ihr Angebot direkt vor Zielgruppen, die aktiv nach Lösungen suchen oder zu Ihrem Käuferprofil passen.',
    whatTitle: 'Was ist bezahlte Such- und Social-Media-Werbung?',
    whatBody: 'Google- & Meta-Anzeigen bringen Ihr Angebot direkt vor Zielgruppen, die aktiv nach Lösungen suchen oder zu Ihrem Käuferprofil passen.',
    howTitle: 'Wie wir profitable Werbekampagnen aufbauen',
    howItems: [
      { title: 'Absichtsbasiertes Targeting', body: 'Wir strukturieren Google-Search-Kampagnen für kaufstarke Suchbegriffe.' },
      { title: 'Visuelle Social-Kampagnen', body: 'Wir gestalten kontraststarke Meta-Anzeigen (Facebook/Instagram), die klare Vorteile vermitteln.' },
      { title: 'Conversion-Analyse', body: 'Wir implementieren Conversion-Tracking für Anrufe, Formularausfüllungen und Abschlüsse.' },
      { title: 'Laufende Optimierung', body: 'Wir testen laufend Textvarianten, visuelle Inhalte und Landingpages, um die Kosten pro Lead zu senken.' },
    ],
    receiveTitle: 'Was Sie erhalten',
    receiveItems: [
      'Sofortigen Traffic von kaufbereiten lokalen Interessenten.',
      'Klare Kennzahlen zu Werbebudget, Kosten pro Lead und erzielter Rendite.',
      'Skalierbare Systeme zur Kundengewinnung mit planbarer Leistung.',
    ],
    whyTitle: 'Warum bezahlte Medien schnelles Wachstum liefern',
    whyBody: 'Organische Maßnahmen bauen Wert über Zeit auf, bezahlte Medien erzeugen dagegen sofortiges Anfragevolumen. Über die Kampagnenkosten steuern Sie den Lead-Zufluss direkt nach Ihrer Kapazität.',
    faq: [
      { q: 'Welches Budget brauche ich, um Werbekampagnen zu starten?', a: 'Das nötige Werbebudget hängt vom lokalen Wettbewerb und Branchenkennzahlen ab. Wir bewerten die Kampagnenparameter, um ein Startbudget festzulegen, das schnell aussagekräftige Daten liefert.' },
      { q: 'Sollte mein Unternehmen in Google Ads oder Meta Ads investieren?', a: 'Google Ads erfassen direkte Kaufabsicht von Nutzern, die aktiv nach Leistungen suchen. Meta Ads erzeugen visuell Nachfrage bei gezielten Zielgruppen. Die Kombination beider bietet umfassende Kanalabdeckung.' },
    ],
    ctaTitle: 'Kostenloser Check Ihres Anzeigenkontos',
    ctaBody: 'Wir sehen uns Ihr aktuelles Anzeigenkonto an oder entwickeln eine Kampagnenstrategie für Ihre Region und Ihre Leistungen.',
  },
  {
    slug: 'offline-advertising',
    Illust: IllustOffline,
    kicker: 'OFFLINE-WERBUNG',
    heroTitle: 'Physische Präsenz, die regionale Autorität aufbaut',
    heroSubtitle: 'Offline-Werbung platziert auffällige physische Anzeigen wie Plakate, Banner und lokale Printwerbung an Orten, die Ihre Zielgruppe täglich passiert.',
    whatTitle: 'Was ist strategische Offline-Werbung?',
    whatBody: 'Offline-Werbung platziert auffällige physische Anzeigen wie Plakate, Banner und lokale Printwerbung an Orten, die Ihre Zielgruppe täglich passiert.',
    howTitle: 'Wie wir Offline-Kampagnen umsetzen',
    howItems: [
      { title: 'Standortanalyse', body: 'Wir wählen Standorte nach Passantenfrequenz und Zielgruppenpassung aus.' },
      { title: 'Visuelle Gestaltung', body: 'Wir gestalten einfache, kontraststarke Layouts, die auch aus der Ferne und in Bewegung gut lesbar sind.' },
      { title: 'Erfolgsmessung', body: 'Wir integrieren dynamische Tracking-Mechanismen wie individuelle Landingpages, eigene URLs und exklusive Telefonnummern.' },
      { title: 'Medienbeschaffung', body: 'Wir übernehmen Flächenbuchung, Druck, Aufbau und Mediaplanung.' },
    ],
    receiveTitle: 'Was Sie erhalten',
    receiveItems: [
      'Gut sichtbare physische Präsenz an zentralen Zielorten.',
      'Höhere Markenbekanntheit, die die Conversion-Rate Ihrer Online-Kampagnen steigert.',
      'Messbares Conversion-Tracking für Offline-Medienkanäle.',
    ],
    whyTitle: 'Warum physische Medien Autorität aufbauen',
    whyBody: 'Physische Werbung demonstriert Größe und Stabilität Ihres Unternehmens. Die Kombination aus physischer Präsenz und Online-Kampagnen-Targeting schafft Multi-Touch-Wiedererkennung, die rein online agierende Mitbewerber nicht nachbilden können.',
    faq: [
      { q: 'Wie messen Sie die Ergebnisse physischer Werbekampagnen?', a: 'Wir integrieren eindeutige QR-Codes, spezifische Landingpage-Adressen und dedizierte Anruf-Tracking-Nummern auf physischen Medien, um eingehenden Traffic gezielt zu messen.' },
      { q: 'Ist Offline-Werbung sinnvoll für dienstleistungsbasierte Unternehmen?', a: 'Ja. Anzeigen in den jeweiligen Servicegebieten sorgen dafür, dass Ihr Unternehmen die erste Wahl bleibt, wenn lokale Kunden Ihre Leistungen benötigen.' },
    ],
    ctaTitle: 'Holen Sie sich Ihre kostenlose Offline-Medienstrategie',
    ctaBody: 'Fordern Sie eine Standortdichteanalyse an, um ertragsstarke physische Werbeflächen in Ihrer Region zu finden.',
  },
]

// Nicht mehr eingebunden (25.09) — auf den Leistungsseiten ersetzt durch CompanySearch.
function ServiceLeadForm({ serviceLabel }: { serviceLabel: string }) {
  const [name, setName] = useState('')
  const [contact, setContact] = useState('')
  const [sent, setSent] = useState(false)
  const inputStyle: React.CSSProperties = { width: '100%', padding: '11px 14px', borderRadius: 12, border: '1px solid rgba(16,17,20,0.14)', fontSize: 14, fontFamily: 'inherit', outline: 'none', boxSizing: 'border-box', color: '#030712', backgroundColor: '#fff' }

  if (sent) {
    return (
      <div style={{ textAlign: 'center', padding: '8px 0' }}>
        <div style={{ fontSize: 32, marginBottom: 10 }}>✓</div>
        <h3 style={{ fontWeight: 700, fontSize: 18, color: '#030712', marginBottom: 6 }}>Anfrage gesendet!</h3>
        <p style={{ fontSize: 14, color: '#4b5563' }}>Ein Berater sendet Ihnen Ihren {serviceLabel}-Check innerhalb von 24 Stunden.</p>
      </div>
    )
  }
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <input style={inputStyle} placeholder="Ihr Name" value={name} onChange={e => setName(e.target.value)} />
      <input style={inputStyle} placeholder="E-Mail oder Telefon" value={contact} onChange={e => setContact(e.target.value)} />
      <button
        disabled={!name || !contact}
        onClick={() => setSent(true)}
        style={{ padding: '13px', borderRadius: 999, border: 'none', backgroundColor: (!name || !contact) ? '#e5e7eb' : '#101114', color: (!name || !contact) ? '#9ca3af' : '#fff', fontWeight: 600, fontSize: 14, cursor: (!name || !contact) ? 'default' : 'pointer', fontFamily: 'inherit', transition: 'background 0.15s' }}>
        Anfrage senden
      </button>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// CONTENT HUB — Glossar → Ratgeber → Leistung → Anfrage
// Glossar erklärt den Begriff, der Ratgeber erklärt den Zusammenhang,
// die Leistungsseite verkauft die Umsetzung, der Check ist die Anfrage.
// ─────────────────────────────────────────────────────────────────────────────

type GlossarEntry = {
  slug: string
  term: string
  short: string
  body: string
  sections: { h: string; p: string[] }[]
  faq: { q: string; a: string }[]
  related: string[]
  ratgeber?: string
  service?: string
}

const glossarEntries: GlossarEntry[] = [
  {
    slug: "lokale-sichtbarkeit",
    term: "Lokale Sichtbarkeit",
    short: "Wie gut Ihr Unternehmen dort auffindbar ist, wo Kunden in Ihrer Region suchen.",
    body: "Lokale Sichtbarkeit ist kein einzelner Kanal, sondern die Summe aus Google-Unternehmensprofil, Website, Bewertungen, Verzeichniseinträgen, sozialen Netzwerken und dem, was KI-Systeme über Sie wiedergeben. Sie entscheidet darüber, ob ein kaufbereiter Kunde Sie überhaupt zu Gesicht bekommt.",
    sections: [
      { h: "Was ist lokale Sichtbarkeit?", p: [
        "Lokale Sichtbarkeit ist kein einzelner Kanal, sondern die Summe aus Google-Unternehmensprofil, Website, Bewertungen, Verzeichniseinträgen, sozialen Netzwerken und dem, was KI-Systeme über Sie wiedergeben. Sie entscheidet darüber, ob ein kaufbereiter Kunde Sie überhaupt zu Gesicht bekommt.",
        "Gemessen wird sie nicht an einer einzigen Position, sondern daran, wie oft und wie überzeugend Ihr Unternehmen bei den Suchanfragen erscheint, die in Ihrem Einzugsgebiet tatsächlich gestellt werden: „Elektriker Hamburg“, „Zahnarzt in der Nähe“, „wer repariert Rollläden“.",
      ] },
      { h: "Woraus lokale Sichtbarkeit besteht", p: [
        "Die wichtigsten Bausteine sind das Google-Unternehmensprofil, eine Website mit einer eigenen Seite je Leistung und Region, aktuelle Bewertungen, einheitliche Einträge in Verzeichnissen sowie Inhalte, die KI-Systeme verlässlich auslesen können.",
        "Keiner dieser Bausteine wirkt allein. Ein starkes Profil mit widersprüchlichen Adressdaten oder eine gute Website ohne Bewertungen verschenkt einen großen Teil ihrer Wirkung.",
      ] },
      { h: "Warum sie für lokale Unternehmen entscheidend ist", p: [
        "Wer einen Handwerker, eine Praxis oder einen Dienstleister vor Ort sucht, entscheidet meist schnell und zwischen wenigen Optionen. Unternehmen, die in diesem Moment nicht erscheinen, werden nicht abgelehnt. Sie werden gar nicht erst in Betracht gezogen.",
      ] },
    ],
    faq: [
      { q: "Ist lokale Sichtbarkeit dasselbe wie lokales SEO?", a: "Lokales SEO ist ein Teil davon. Zur lokalen Sichtbarkeit gehören zusätzlich Bewertungen, Verzeichnisse, soziale Netzwerke, KI-Suche und auch Offline-Kontaktpunkte." },
      { q: "Wie lässt sich lokale Sichtbarkeit messen?", a: "Über Aufrufe und Aktionen im Google-Unternehmensprofil, Platzierungen für lokale Suchbegriffe an mehreren Punkten im Einzugsgebiet, Anfragen über die Website und die Frage, ob KI-Assistenten Ihr Unternehmen nennen." },
      { q: "Wie schnell verbessert sie sich?", a: "Erste Effekte, etwa durch ein vollständiges Profil, zeigen sich oft nach einigen Wochen. Stabile Positionen entstehen über Monate. Eine bestimmte Platzierung kann niemand seriös garantieren." },
    ],
    related: ["google-unternehmensprofil", "local-pack", "sichtbarkeits-check"],
    ratgeber: "wie-funktioniert-lokales-seo",
  },
  {
    slug: "google-unternehmensprofil",
    term: "Google-Unternehmensprofil",
    short: "Ihr kostenloser Eintrag bei Google, der in Maps und in der Suche erscheint.",
    body: "Das Google-Unternehmensprofil (früher Google My Business) enthält Name, Adresse, Öffnungszeiten, Leistungen, Fotos und Bewertungen. Es ist die Grundlage für jede lokale Platzierung: Ohne vollständiges, gepflegtes Profil erscheint ein Unternehmen bei lokalen Suchanfragen faktisch nicht.",
    sections: [
      { h: "Was ist das Google-Unternehmensprofil?", p: [
        "Das Google-Unternehmensprofil (früher Google My Business) enthält Name, Adresse, Öffnungszeiten, Leistungen, Fotos und Bewertungen. Es ist die Grundlage für jede lokale Platzierung: Ohne vollständiges, gepflegtes Profil erscheint ein Unternehmen bei lokalen Suchanfragen faktisch nicht.",
        "Das Profil erscheint neben den Suchergebnissen, im Local Pack und direkt in Google Maps. Viele Kunden rufen von dort aus an, lassen sich die Route anzeigen oder lesen Bewertungen, ohne jemals Ihre Website zu öffnen.",
      ] },
      { h: "Was ein gutes Profil ausmacht", p: [
        "Die richtige Hauptkategorie, vollständige Leistungen, aktuelle Öffnungszeiten, echte Fotos von Team, Betrieb und Arbeit, regelmäßige Beiträge und beantwortete Bewertungen. Jede Angabe muss mit Website und Verzeichnissen übereinstimmen.",
        "Die Hauptkategorie hat besonders großes Gewicht: Sie legt fest, bei welchen Suchanfragen Google Ihr Profil überhaupt in Betracht zieht.",
      ] },
      { h: "Häufige Fehler", p: [
        "Kategorien, die nicht zum Kerngeschäft passen, Suchbegriffe im Firmennamen, veraltete Öffnungszeiten und doppelte Profile. Suchbegriffe im Namen verstoßen gegen die Google-Richtlinien und können zur Sperrung des Profils führen.",
      ] },
    ],
    faq: [
      { q: "Was kostet ein Google-Unternehmensprofil?", a: "Der Eintrag selbst ist kostenlos. Aufwand entsteht für Einrichtung, Verifizierung und laufende Pflege." },
      { q: "Wer muss das Profil verifizieren?", a: "Die Verifizierung erfolgt durch den Inhaber oder eine berechtigte Person des Unternehmens, meist per Video, Telefon oder Post. Wir bereiten alles vor und begleiten den Schritt." },
      { q: "Brauche ich eine Adresse, um ein Profil zu haben?", a: "Nein. Betriebe ohne Kundenverkehr vor Ort können statt der Adresse ein Servicegebiet angeben." },
    ],
    related: ["local-pack", "nap-konsistenz", "bewertungen", "servicegebiet"],
    ratgeber: "google-maps-ranking-verbessern",
    service: "google-unternehmensprofil",
  },
  {
    slug: "local-pack",
    term: "Local Pack",
    short: "Der Kartenblock mit drei Einträgen ganz oben in den Google-Ergebnissen.",
    body: "Bei Suchanfragen mit örtlichem Bezug zeigt Google eine Karte mit drei Unternehmen an. Dieser Block bekommt einen sehr großen Teil aller Klicks und Anrufe. Wer dort nicht auftaucht, konkurriert nur noch um die Aufmerksamkeit, die darunter übrig bleibt.",
    sections: [
      { h: "Was ist das Local Pack?", p: [
        "Bei Suchanfragen mit örtlichem Bezug zeigt Google eine Karte mit drei Unternehmen an. Dieser Block bekommt einen sehr großen Teil aller Klicks und Anrufe. Wer dort nicht auftaucht, konkurriert nur noch um die Aufmerksamkeit, die darunter übrig bleibt.",
        "Neben Name und Sternebewertung zeigt jeder Eintrag Kategorie, Öffnungszeiten und oft Schaltflächen für Anruf, Route oder Website. Über „Weitere Orte“ gelangt man zur vollständigen Kartenliste.",
      ] },
      { h: "Wie Google die drei Plätze vergibt", p: [
        "Google nennt drei Hauptfaktoren: Relevanz (passt das Profil zur Suche?), Entfernung (wie nah ist das Unternehmen am Suchenden oder am genannten Ort?) und Bekanntheit (Bewertungen, Erwähnungen, Links, Qualität der Website).",
        "Die Entfernung lässt sich nicht beeinflussen. Deshalb sieht das Local Pack je nach Standort des Suchenden unterschiedlich aus, und deshalb ist eine feste Platzierung nicht garantierbar.",
      ] },
      { h: "Wie Sie Ihre Chancen verbessern", p: [
        "Ein vollständiges Profil mit passender Kategorie, kontinuierlich neue Bewertungen, einheitliche Angaben in Verzeichnissen und eine Website, die jede Leistung und jede Region klar beschreibt.",
      ] },
    ],
    faq: [
      { q: "Kann ich mich ins Local Pack einkaufen?", a: "Es gibt Anzeigen, die über oder im Kartenblock erscheinen. Die drei organischen Plätze lassen sich nicht kaufen." },
      { q: "Warum sehe ich mein Unternehmen, meine Kunden aber nicht?", a: "Die Ergebnisse hängen vom Standort, vom Suchverlauf und vom genauen Suchbegriff ab. Aussagekräftig sind nur Messungen an mehreren Punkten im Einzugsgebiet." },
    ],
    related: ["google-unternehmensprofil", "bewertungen", "lokale-sichtbarkeit"],
    ratgeber: "google-maps-ranking-verbessern",
    service: "google-unternehmensprofil",
  },
  {
    slug: "nap-konsistenz",
    term: "NAP-Konsistenz",
    short: "Name, Adresse und Telefonnummer müssen überall identisch geschrieben sein.",
    body: "NAP steht für Name, Address, Phone. Weichen diese Angaben zwischen Google, Website, Branchenverzeichnissen und sozialen Profilen voneinander ab, entstehen widersprüchliche Signale, für Suchmaschinen ebenso wie für Kunden. Konsistenz ist unspektakulär, aber eine der zuverlässigsten Grundlagen lokaler Sichtbarkeit.",
    sections: [
      { h: "Was bedeutet NAP-Konsistenz?", p: [
        "NAP steht für Name, Address, Phone. Weichen diese Angaben zwischen Google, Website, Branchenverzeichnissen und sozialen Profilen voneinander ab, entstehen widersprüchliche Signale, für Suchmaschinen ebenso wie für Kunden. Konsistenz ist unspektakulär, aber eine der zuverlässigsten Grundlagen lokaler Sichtbarkeit.",
      ] },
      { h: "Wo die Angaben stimmen müssen", p: [
        "Im Google-Unternehmensprofil, im Impressum und Footer der Website, in Branchenverzeichnissen, bei Apple Maps und Bing, in sozialen Profilen, auf Bewertungsportalen und in Kammer- oder Verbandsverzeichnissen.",
        "Schon Kleinigkeiten zählen: alte Telefonnummern, ein früherer Firmenname oder eine Adresse, die nach einem Umzug nicht überall geändert wurde.",
      ] },
      { h: "So stellen Sie Konsistenz her", p: [
        "Zuerst wird eine verbindliche Schreibweise festgelegt. Dann werden alle bestehenden Einträge gesucht, korrigiert oder zusammengeführt und Dubletten entfernt. Danach reicht eine regelmäßige Kontrolle.",
      ] },
    ],
    faq: [
      { q: "Wie schlimm sind kleine Abweichungen?", a: "Eine einzelne Abkürzung wie „Str.“ statt „Straße“ ist kein Problem. Kritisch sind unterschiedliche Telefonnummern, alte Adressen und doppelte Einträge, weil sie Kunden und Suchmaschinen in die Irre führen." },
      { q: "Was ist nach einem Umzug zu tun?", a: "Zuerst das Google-Profil und die Website aktualisieren, dann die wichtigsten Verzeichnisse. Alte Einträge sollten korrigiert und nicht nur durch neue ergänzt werden." },
    ],
    related: ["lokale-verzeichnisse", "google-unternehmensprofil", "schema-markup"],
    ratgeber: "google-maps-ranking-verbessern",
    service: "local-citations",
  },
  {
    slug: "lokale-verzeichnisse",
    term: "Lokale Verzeichnisse & Erwähnungen",
    short: "Einträge und Nennungen Ihres Unternehmens auf Portalen außerhalb Ihrer eigenen Kanäle.",
    body: "Branchenportale, Kammer- und Verbandsverzeichnisse, Kartendienste, lokale Presse: Jede korrekte Nennung bestätigt, dass es Ihr Unternehmen gibt und dass die Angaben stimmen. Solche Erwähnungen sind auch die Quellen, aus denen KI-Systeme ihr Bild von einem Unternehmen zusammensetzen.",
    sections: [
      { h: "Was sind lokale Verzeichnisse und Erwähnungen?", p: [
        "Branchenportale, Kammer- und Verbandsverzeichnisse, Kartendienste, lokale Presse: Jede korrekte Nennung bestätigt, dass es Ihr Unternehmen gibt und dass die Angaben stimmen. Solche Erwähnungen sind auch die Quellen, aus denen KI-Systeme ihr Bild von einem Unternehmen zusammensetzen.",
      ] },
      { h: "Welche Verzeichnisse zählen", p: [
        "Wichtiger als die Menge ist die Relevanz: große allgemeine Verzeichnisse, Kartendienste wie Apple Maps und Bing Places, Branchenportale Ihres Gewerks, Kammern und Verbände sowie regionale Portale und Medien.",
        "Hunderte automatisch erzeugte Einträge auf unbekannten Seiten bringen dagegen wenig und erzeugen schnell veraltete Daten.",
      ] },
      { h: "Die Rolle für die KI-Suche", p: [
        "Sprachmodelle stützen ihre Antworten auf Quellen, die sie im Netz finden. Je häufiger ein Unternehmen an vertrauenswürdigen Stellen mit denselben Angaben genannt wird, desto sicherer kann ein KI-Assistent es empfehlen.",
      ] },
    ],
    faq: [
      { q: "Wie viele Einträge braucht ein lokales Unternehmen?", a: "Es gibt keine feste Zahl. Meist genügt eine überschaubare Liste relevanter Verzeichnisse, die vollständig und korrekt gepflegt ist." },
      { q: "Sind kostenpflichtige Einträge nötig?", a: "In der Regel nicht. Die meisten wichtigen Verzeichnisse bieten kostenlose Basiseinträge." },
    ],
    related: ["nap-konsistenz", "ki-suche-ai-overviews", "geo"],
    ratgeber: "in-chatgpt-und-perplexity-gefunden-werden",
    service: "local-citations",
  },
  {
    slug: "bewertungen",
    term: "Bewertungen",
    short: "Öffentliches Kundenfeedback auf Google, Trustpilot und Branchenportalen.",
    body: "Bewertungen wirken doppelt: Sie beeinflussen, ob ein Interessent anruft, und sie gehören zu den Signalen, die Google für die Einordnung lokaler Ergebnisse heranzieht. Entscheidend ist nicht nur die Sternebewertung, sondern Aktualität, Anzahl, Inhalt und ob auf Bewertungen geantwortet wird.",
    sections: [
      { h: "Was bei Bewertungen zählt", p: [
        "Bewertungen wirken doppelt: Sie beeinflussen, ob ein Interessent anruft, und sie gehören zu den Signalen, die Google für die Einordnung lokaler Ergebnisse heranzieht. Entscheidend ist nicht nur die Sternebewertung, sondern Aktualität, Anzahl, Inhalt und ob auf Bewertungen geantwortet wird.",
      ] },
      { h: "Wie Sie mehr echte Bewertungen erhalten", p: [
        "Der wirksamste Weg ist, zufriedene Kunden direkt nach dem Auftrag zu fragen, mit einem kurzen Link oder QR-Code, der ohne Umwege zur Bewertungsseite führt.",
        "Gekaufte oder selbst geschriebene Bewertungen sind verboten. Google löscht sie und kann das Profil einschränken; in Deutschland drohen zusätzlich Abmahnungen.",
      ] },
      { h: "Richtig auf Bewertungen antworten", p: [
        "Jede Bewertung verdient eine Antwort, auch die positiven. Auf Kritik antworten Sie sachlich, ohne Kundendaten preiszugeben, und bieten eine Lösung an. Viele Interessenten lesen gerade diese Antworten.",
      ] },
    ],
    faq: [
      { q: "Kann ich negative Bewertungen löschen lassen?", a: "Nur wenn sie gegen Richtlinien verstoßen oder rechtswidrig sind, etwa bei Beleidigungen oder wenn nie ein Kundenkontakt bestand. Unangenehme, aber berechtigte Kritik bleibt stehen." },
      { q: "Wie viele Bewertungen sind genug?", a: "Maßgeblich ist der Vergleich mit Ihren direkten Mitbewerbern und ein stetiger Zufluss neuer Bewertungen, nicht eine absolute Zahl." },
      { q: "Zählen Trustpilot-Bewertungen für Google?", a: "Im Local Pack zählen vor allem Google-Bewertungen. Andere Plattformen stärken das Vertrauen und werden von KI-Systemen als Quelle genutzt." },
    ],
    related: ["google-unternehmensprofil", "local-pack", "lokale-sichtbarkeit"],
    service: "reviews",
  },
  {
    slug: "suchintention",
    term: "Suchintention",
    short: "Die Absicht hinter einer Suchanfrage: Information, Vergleich oder Kauf.",
    body: "„Was kostet eine Heizungswartung\" und „Heizungsnotdienst in meiner Nähe\" sind zwei völlig verschiedene Situationen. Inhalte funktionieren dann, wenn sie zur Absicht passen: Ratgeber und Glossar bedienen die Recherche, Leistungs- und Regionenseiten die Entscheidung.",
    sections: [
      { h: "Was ist Suchintention?", p: [
        "„Was kostet eine Heizungswartung\" und „Heizungsnotdienst in meiner Nähe\" sind zwei völlig verschiedene Situationen. Inhalte funktionieren dann, wenn sie zur Absicht passen: Ratgeber und Glossar bedienen die Recherche, Leistungs- und Regionenseiten die Entscheidung.",
      ] },
      { h: "Die drei typischen Absichten", p: [
        "Informieren: Der Kunde will ein Problem verstehen („warum tropft der Heizkörper“). Vergleichen: Er sucht Optionen und Preise („Heizungswartung Kosten Nürnberg“). Handeln: Er will jetzt einen Anbieter („Heizungsnotdienst in meiner Nähe“).",
      ] },
      { h: "Was das für Ihre Website bedeutet", p: [
        "Jede Absicht braucht eine passende Seite: Ratgeber-Inhalte für Fragen, Leistungs- und Preisseiten für den Vergleich und klare Regionen- und Kontaktseiten mit Telefonnummer für die Entscheidung.",
      ] },
    ],
    faq: [
      { q: "Woran erkenne ich die Suchintention?", a: "Am einfachsten an den Ergebnissen, die Google heute für den Begriff zeigt: Karten und Anbieter deuten auf eine Handlungsabsicht, Artikel und Fragen auf Informationsbedarf." },
    ],
    related: ["lokale-sichtbarkeit", "servicegebiet", "ki-suche-ai-overviews"],
    ratgeber: "wie-funktioniert-lokales-seo",
    service: "website-google-suche",
  },
  {
    slug: "schema-markup",
    term: "Strukturierte Daten (Schema-Markup)",
    short: "Maschinenlesbare Zusatzangaben im Quelltext Ihrer Website.",
    body: "Mit Schema-Markup wird aus einer Textseite eine eindeutige Aussage: Das hier ist ein Unternehmen, das sind die Öffnungszeiten, das ist eine Leistung, das ist eine Bewertung. Suchmaschinen und KI-Systeme müssen dann nicht raten, was auf der Seite steht.",
    sections: [
      { h: "Was sind strukturierte Daten?", p: [
        "Mit Schema-Markup wird aus einer Textseite eine eindeutige Aussage: Das hier ist ein Unternehmen, das sind die Öffnungszeiten, das ist eine Leistung, das ist eine Bewertung. Suchmaschinen und KI-Systeme müssen dann nicht raten, was auf der Seite steht.",
        "Technisch handelt es sich meist um einen JSON-LD-Block nach dem Standard von schema.org, der für Besucher unsichtbar im Quelltext steht.",
      ] },
      { h: "Welche Angaben für lokale Unternehmen wichtig sind", p: [
        "LocalBusiness oder die passende Unterart mit Name, Adresse, Telefon, Öffnungszeiten und Servicegebiet, dazu Service für Leistungen, FAQPage für häufige Fragen und BreadcrumbList für die Seitenstruktur.",
      ] },
      { h: "Was strukturierte Daten bewirken, und was nicht", p: [
        "Sie können zu erweiterten Suchergebnissen führen und helfen Suchmaschinen und KI-Systemen, Angaben eindeutig zuzuordnen. Eine Garantie für bessere Platzierungen sind sie nicht, und die Angaben müssen mit dem sichtbaren Seiteninhalt übereinstimmen.",
      ] },
    ],
    faq: [
      { q: "Wie prüfe ich, ob meine Website strukturierte Daten hat?", a: "Mit dem Test für Rich-Suchergebnisse von Google oder dem Schema Markup Validator von schema.org." },
      { q: "Brauche ich dafür ein neues Website-System?", a: "Nein. Strukturierte Daten lassen sich in nahezu jede bestehende Website einbauen." },
    ],
    related: ["ki-suche-ai-overviews", "geo", "nap-konsistenz"],
    ratgeber: "in-chatgpt-und-perplexity-gefunden-werden",
    service: "website-google-suche",
  },
  {
    slug: "ki-suche-ai-overviews",
    term: "KI-Suche & AI Overviews",
    short: "Antworten, die ein KI-System zusammenfasst, statt eine Linkliste auszugeben.",
    body: "ChatGPT, Perplexity und die KI-Übersichten in der Google-Suche beantworten Fragen direkt und nennen dabei einige wenige Quellen und Unternehmen. Wer in diesen Antworten nicht vorkommt, ist für diesen Teil der Kundschaft nicht vorhanden, auch bei guter klassischer Platzierung.",
    sections: [
      { h: "Was ist KI-Suche?", p: [
        "ChatGPT, Perplexity und die KI-Übersichten in der Google-Suche beantworten Fragen direkt und nennen dabei einige wenige Quellen und Unternehmen. Wer in diesen Antworten nicht vorkommt, ist für diesen Teil der Kundschaft nicht vorhanden, auch bei guter klassischer Platzierung.",
      ] },
      { h: "Woher KI-Systeme ihre Informationen nehmen", p: [
        "Aus Websites, Verzeichnissen, Bewertungsportalen, Presseberichten und Kartendiensten. Die KI fasst zusammen, was sie an mehreren Stellen übereinstimmend findet, widersprüchliche oder fehlende Angaben führen dazu, dass ein Unternehmen nicht genannt wird.",
      ] },
      { h: "Was lokale Unternehmen tun können", p: [
        "Klare Seiten zu jeder Leistung und Region, strukturierte Daten, einheitliche Angaben im ganzen Netz, echte Bewertungen und Erwähnungen auf vertrauenswürdigen Seiten. Außerdem dürfen KI-Crawler in der robots.txt nicht ausgesperrt sein.",
      ] },
    ],
    faq: [
      { q: "Ersetzt die KI-Suche die Google-Suche?", a: "Nicht vollständig. Sie verändert aber, wie Menschen Fragen stellen, und ein wachsender Teil der Recherche beginnt in ChatGPT, Perplexity oder den AI Overviews." },
      { q: "Kann ich festlegen, was ChatGPT über mein Unternehmen sagt?", a: "Nein. Sie können nur die Quellen verbessern, aus denen die Antworten entstehen." },
    ],
    related: ["geo", "schema-markup", "lokale-verzeichnisse"],
    ratgeber: "in-chatgpt-und-perplexity-gefunden-werden",
    service: "ki-sichtbarkeit",
  },
  {
    slug: "geo",
    term: "GEO (Generative Engine Optimization)",
    short: "Die Arbeit daran, in KI-generierten Antworten korrekt vorzukommen.",
    body: "GEO ist keine geheime zweite Disziplin neben SEO. Es geht um dieselben Grundlagen: klare Inhalte, saubere Technik, abrufbare Seiten, übereinstimmende Angaben, externe Bestätigung, nur konsequent auf die Frage ausgerichtet, ob ein Sprachmodell Ihr Unternehmen verlässlich wiedergeben kann.",
    sections: [
      { h: "Was ist GEO?", p: [
        "GEO ist keine geheime zweite Disziplin neben SEO. Es geht um dieselben Grundlagen: klare Inhalte, saubere Technik, abrufbare Seiten, übereinstimmende Angaben, externe Bestätigung, nur konsequent auf die Frage ausgerichtet, ob ein Sprachmodell Ihr Unternehmen verlässlich wiedergeben kann.",
      ] },
      { h: "Der Unterschied zwischen GEO und SEO", p: [
        "SEO zielt auf Platzierungen in einer Ergebnisliste, GEO darauf, in einer zusammengefassten Antwort genannt und richtig beschrieben zu werden. Die Maßnahmen überschneiden sich stark; neu ist vor allem der Blick auf externe Quellen und eindeutige Formulierungen.",
      ] },
      { h: "Wie GEO in der Praxis aussieht", p: [
        "Fragen, die Kunden stellen, werden auf der Website direkt beantwortet. Unternehmensangaben werden vereinheitlicht und strukturiert ausgezeichnet. Dann wird regelmäßig geprüft, ob und wie KI-Assistenten das Unternehmen bei typischen Anfragen nennen.",
      ] },
    ],
    faq: [
      { q: "Braucht ein lokales Unternehmen eine eigene GEO-Agentur?", a: "In der Regel nicht. GEO gehört zu einer sauberen Gesamtstrategie für lokale Sichtbarkeit und sollte nicht getrennt davon betrieben werden." },
      { q: "Lässt sich GEO messen?", a: "Teilweise: durch regelmäßige Testanfragen in verschiedenen KI-Assistenten und durch Besucher, die von dort auf Ihre Website kommen." },
    ],
    related: ["ki-suche-ai-overviews", "schema-markup", "lokale-verzeichnisse"],
    ratgeber: "in-chatgpt-und-perplexity-gefunden-werden",
    service: "ki-sichtbarkeit",
  },
  {
    slug: "servicegebiet",
    term: "Servicegebiet",
    short: "Die Region, in der Sie arbeiten, auch ohne Ladengeschäft vor Ort.",
    body: "Betriebe, die zu ihren Kunden fahren, können im Google-Profil ein Servicegebiet hinterlegen, statt eine Adresse zu veröffentlichen. Auf der Website gehört dazu je eine eigene Seite pro Region, damit für jede Stadt nachvollziehbar ist, welche Leistung Sie dort anbieten.",
    sections: [
      { h: "Was ist ein Servicegebiet?", p: [
        "Betriebe, die zu ihren Kunden fahren, können im Google-Profil ein Servicegebiet hinterlegen, statt eine Adresse zu veröffentlichen. Auf der Website gehört dazu je eine eigene Seite pro Region, damit für jede Stadt nachvollziehbar ist, welche Leistung Sie dort anbieten.",
      ] },
      { h: "Das Servicegebiet im Google-Unternehmensprofil", p: [
        "Sie können Städte, Postleitzahlen oder Regionen angeben. Google empfiehlt, das Gebiet realistisch zu halten: ungefähr zwei Stunden Fahrzeit vom Betriebssitz.",
        "Ein großes Servicegebiet verbessert nicht automatisch die Platzierung in weiter entfernten Orten, dort zählt vor allem, was Ihre Website über diese Orte aussagt.",
      ] },
      { h: "Regionenseiten auf der Website", p: [
        "Für jede wichtige Stadt eine eigene Seite mit echten Informationen: welche Leistungen Sie dort anbieten, wie schnell Sie vor Ort sind, Referenzen aus dem Ort. Kopierte Seiten, in denen nur der Ortsname ausgetauscht ist, bringen wenig.",
      ] },
    ],
    faq: [
      { q: "Kann ich Adresse und Servicegebiet gleichzeitig angeben?", a: "Ja, wenn Kunden Sie auch vor Ort besuchen. Wenn nicht, sollte die Adresse ausgeblendet werden." },
    ],
    related: ["google-unternehmensprofil", "local-pack", "suchintention"],
    service: "website-google-suche",
  },
  {
    slug: "sichtbarkeits-check",
    term: "Sichtbarkeits-Check",
    short: "Unsere kostenlose Bestandsaufnahme Ihrer aktuellen lokalen Präsenz.",
    body: "Wir sehen uns an, wie Ihr Unternehmen heute bei Google Maps, in der Google-Suche und in der KI-Suche dargestellt wird, vergleichen das mit Ihren lokalen Mitbewerbern und benennen die Maßnahmen, die in Ihrer Situation den größten Effekt haben. Ohne Verkaufsgespräch.",
    sections: [
      { h: "Was ist der Sichtbarkeits-Check?", p: [
        "Wir sehen uns an, wie Ihr Unternehmen heute bei Google Maps, in der Google-Suche und in der KI-Suche dargestellt wird, vergleichen das mit Ihren lokalen Mitbewerbern und benennen die Maßnahmen, die in Ihrer Situation den größten Effekt haben. Ohne Verkaufsgespräch.",
      ] },
      { h: "Was wir prüfen", p: [
        "Ihr Google-Unternehmensprofil, die Platzierung bei wichtigen lokalen Suchbegriffen, Website und Technik, Bewertungen im Vergleich zu Mitbewerbern, Einträge in Verzeichnissen und ob KI-Assistenten Ihr Unternehmen nennen.",
      ] },
      { h: "Was Sie danach erhalten", p: [
        "Eine verständliche Übersicht mit den wichtigsten Lücken und einer Reihenfolge der Maßnahmen: was zuerst, was später und was Sie selbst erledigen können. Ob Sie danach mit uns arbeiten, entscheiden Sie.",
      ] },
    ],
    faq: [
      { q: "Was kostet der Sichtbarkeits-Check?", a: "Nichts. Der Check ist kostenlos und unverbindlich." },
      { q: "Wie lange dauert der Check?", a: "Die Anfrage dauert wenige Minuten. Die Auswertung erhalten Sie in der Regel innerhalb von 24 Stunden." },
    ],
    related: ["lokale-sichtbarkeit", "google-unternehmensprofil", "bewertungen"],
  },
]

type RatgeberSection = {
  /** H2 als Frage, so wie Kunden bei Google oder ChatGPT fragen. */
  h: string
  /** Erster Satz = direkte Antwort auf die Frage im H2. */
  p: string[]
  /** Optional: Liste nach den Absätzen (Schritte, Punkte), die man als Antwort herausnehmen kann. */
  list?: string[]
  ordered?: boolean
  /** Optional: Absätze nach der Liste. */
  after?: string[]
  /** Optional: Tabelle nach den Absätzen (vor der Liste). */
  table?: { head: string[]; rows: string[][] }
  /** Optional: Bild am Ende des Abschnitts (Datei in public/ratgeber/<slug>/). */
  image?: RatgeberImage
}

type RatgeberImage = { src: string; alt: string; width: number; height: number }

type RatgeberSource = { label: string; url: string; stand: string }

type RatgeberArticle = {
  slug: string
  /** H1. Enthält den Hauptsuchbegriff (keyword) wörtlich. */
  title: string
  /** Optional: <title> und Meta-Description, falls sie vom H1 und vom Teaser abweichen sollen. */
  metaTitle?: string
  metaDescription?: string
  /** Hauptsuchbegriff aus der Tabelle «Ключи»: in H1, «Kurz gesagt» und im ersten Absatz. */
  keyword: string
  teaser: string
  minutes: number
  /** «Kurz gesagt» unter dem H1: direkte Antwort in 2–3 Sätzen (40–60 Wörter). Diesen Absatz zitieren KI-Assistenten. */
  kurz: string
  intro: string
  /** Optional: Bild nach der Einleitung; wird auch als Vorschaubild (Article image) genutzt. */
  introImage?: RatgeberImage
  sections: RatgeberSection[]
  /** 3–5 Fragen, als FAQPage ausgezeichnet. */
  faq: { q: string; a: string }[]
  /** Erstquellen für Fakten im Text, mit Stand. */
  sources: RatgeberSource[]
  /** ISO-Datum der Erstveröffentlichung und der letzten inhaltlichen Änderung. */
  published: string
  updated: string
  terms: string[]
  serviceSlug: string
  serviceNote: string
}

/** Autor der Ratgeber-Artikel: echte Person mit LinkedIn-Profil. Solange leer, steht «Redaktion <SITE_NAME>» da. */
const RATGEBER_AUTHOR = { name: '', role: '', linkedin: '' }

/** Abschluss-Block «Kostenloser Sichtbarkeits-Check» unter Artikeln. Erst ab 14.12.2026 einschalten, wenn die Beta läuft. */
const RATGEBER_CHECK_CTA = false

const SRC_GOOGLE_RANKING: RatgeberSource = { label: 'Google Unternehmensprofil-Hilfe: Ranking in lokalen Suchergebnissen', url: 'https://support.google.com/business/answer/7091?hl=de', stand: 'November 2026' }
const SRC_GOOGLE_GUIDELINES: RatgeberSource = { label: 'Google: Richtlinien für die Präsentation Ihres Unternehmens auf Google', url: 'https://support.google.com/business/answer/3038177?hl=de', stand: 'November 2026' }
const SRC_GOOGLE_REVIEWS: RatgeberSource = { label: 'Google Maps: Verbotene und eingeschränkt zulässige Inhalte', url: 'https://support.google.com/contributionpolicy/answer/7400114?hl=de', stand: 'November 2026' }

const ratgeberArticles: RatgeberArticle[] = [
  {
    slug: 'google-profil-pflegen',
    title: 'Google-Profil pflegen in 15 Minuten pro Woche: ein Plan für Handwerker mit wenig Zeit',
    metaTitle: 'Google-Profil pflegen in nur 15 Minuten pro Woche: der Plan',
    metaDescription: 'Google-Profil pflegen in 15 Minuten pro Woche: Was Ihr Betrieb bei Bewertungen, Fotos, Öffnungszeiten, Beiträgen und Zahlen tun sollte.',
    keyword: 'Google-Profil pflegen',
    teaser: 'Bewertungen, Fotos, Öffnungszeiten und eine Wochenaufgabe: Was Sie im Google-Profil schnell erledigen können, damit Kunden Sie finden.',
    minutes: 5,
    kurz: 'Für die Pflege des Google-Profils reichen einem kleinen Betrieb 15 Minuten pro Woche: 5 Minuten für Bewertungen, 3 für ein neues Foto, 2 für Öffnungszeiten und Telefonnummer und 5 für eine Wochenaufgabe. Im Lauf eines Monats sind das Feiertage, die Zahlen, ein Beitrag und die Leistungen.',
    intro: 'Um das Google-Profil zu pflegen, reichen einem kleinen Betrieb 15 Minuten pro Woche: etwa 5 Minuten für Bewertungen, 3 Minuten für ein neues Foto, 2 Minuten für den Blick auf Öffnungszeiten und Telefonnummer und noch einmal 5 Minuten für eine Wochenaufgabe aus dem Monatsplan weiter unten. Mit unserem Plan halten Sie Ihr Profil bei Google Maps aktuell und brauchen dafür so wenig Zeit wie möglich.',
    introImage: { src: '/ratgeber/google-profil-pflegen/google-profil-pflegen-15-minuten.webp', alt: 'Zifferblatt, auf dem eine Viertelstunde orange markiert ist. Daneben der OrtsFuchs mit einer Kaffeetasse.', width: 1200, height: 900 },
    sections: [
      {
        h: 'Was gehört jede Woche zur Pflege des Google-Profils?',
        p: [
          'Drei einfache Handgriffe aus dieser Tabelle genügen. Die vierte Aufgabe ist jede Woche eine andere.',
        ],
        table: {
          head: ['Minuten', 'Aufgabe', 'Erledigt, wenn …'],
          rows: [
            ['5', 'Neue Bewertungen beantworten, die kritischen zuerst', 'unter jeder kritischen Bewertung eine Antwort steht'],
            ['3', 'Ein Foto von der Baustelle hochladen', 'die fertige Arbeit zu sehen ist, aber keine Adresse und niemand ohne sein Einverständnis'],
            ['2', 'Öffnungszeiten und Telefonnummer prüfen', 'im Profil steht, was nächste Woche wirklich gilt'],
            ['5', 'Wochenaufgabe erledigen', 'die Aufgabe aus dem Monatsplan unten abgehakt ist'],
          ],
        },
        after: [
          'Prüfen Sie Öffnungszeiten und Telefonnummer am besten auch dann, wenn Sie nichts geändert haben. Google aktualisiert Angaben manchmal von sich aus, zum Beispiel nach Hinweisen von Nutzern. Worauf Kunden im Profil sonst noch achten und wie Sie auf Bewertungen antworten, lesen Sie im Artikel [Google Unternehmensprofil aktualisieren: Was prüfen Kunden vor dem Anruf?](/ratgeber/google-unternehmensprofil-aktualisieren)',
        ],
        image: { src: '/ratgeber/google-profil-pflegen/google-profil-wochenplan.webp', alt: 'Zeitleiste über 15 Minuten: 5 für Bewertungen, 3 für ein Foto, 2 für Öffnungszeiten und Telefon, 5 für die Wochenaufgabe.', width: 1200, height: 900 },
      },
      {
        h: 'Welche Aufgabe ist in welcher Woche dran?',
        p: [
          'Jede Woche wartet eine Aufgabe von 5 Minuten auf Sie. So bringen Sie innerhalb eines Monats das ganze Profil auf den neuesten Stand.',
        ],
        table: {
          head: ['Woche', 'Aufgabe für 5 Minuten', 'Worauf Sie achten'],
          rows: [
            ['1', 'Feiertage und Urlaub', 'Sind die Sonderöffnungszeiten bis Ende des nächsten Monats eingetragen?'],
            ['2', 'Zahlen des Vormonats', 'Anrufe, Klicks auf die Website, Suchanfragen'],
            ['3', 'Ein Beitrag', 'Ein erledigter Auftrag oder eine Ankündigung'],
            ['4', 'Leistungen', 'Neues ergänzen und streichen, was Sie nicht mehr anbieten'],
          ],
        },
        after: [
          'Dabei haben wir berücksichtigt, dass Google die Suchanfragen [am Monatsanfang aktualisiert](https://support.google.com/business/answer/9918094?hl=de) und sie bis zu 5 Tage später erscheinen können. Hat der Monat fünf Wochen, suchen Sie Ihren Betrieb in der fünften einfach auf einem fremden Handy bei Google und sehen sich Ihr Profil mit den Augen eines Kunden an.',
        ],
        image: { src: '/ratgeber/google-profil-pflegen/google-profil-monatsplan.webp', alt: 'Monatsplan für das Google-Profil: Woche 1 Feiertage und Urlaub, Woche 2 Zahlen, Woche 3 Beitrag, Woche 4 Leistungen.', width: 1200, height: 900 },
      },
      {
        h: 'Was sollen Handwerker im Google-Profil posten?',
        p: [
          'Zum Beispiel einen Auftrag aus dieser Woche. Ein Foto und zwei bis drei Sätze reichen: was los war, was Sie gemacht haben, in welcher Stadt oder welchem Ortsteil.',
          'Bei einem Elektriker könnte das so klingen: „In Siegen haben wir in einem Einfamilienhaus den alten Sicherungskasten ersetzt. Küche und Werkstatt haben jetzt eigene Stromkreise, und der Platz für eine Wallbox ist schon eingeplant.“',
          'So veröffentlichen Sie einen Beitrag:',
        ],
        list: [
          'Öffnen Sie Ihr Profil und wählen Sie „Beiträge“, dann „Beitrag hinzufügen“.',
          'Wählen Sie die Art: „Aktuelles“, „Angebot“ oder „Veranstaltung“.',
          'Fügen Sie Text und Foto hinzu.',
          'Tippen Sie auf „Veröffentlichen“ oder aktivieren Sie „Diesen Beitrag planen“ und legen Sie ein Datum fest.',
        ],
        ordered: true,
        after: [
          'Schreiben Sie keine Telefonnummer in den Text: [Google kann solche Beiträge ablehnen](https://support.google.com/business/answer/7342169?hl=de). Beiträge, die älter als sechs Monate sind, wandern ins Archiv.',
          'Beiträge sind aus unserer Sicht der unwichtigste Teil der Profilpflege. Wenn die Zeit knapp ist und Sie zwischen einem Beitrag und der Antwort auf eine kritische Bewertung wählen müssen, beantworten Sie die Bewertung.',
        ],
        image: { src: '/ratgeber/google-profil-pflegen/google-profil-beitrag-aufbau.webp', alt: 'Schema eines Google-Beitrags mit Foto und drei Angaben: Anlass, erledigte Arbeit und Ort. Eine Telefonnummer gehört nicht in den Text.', width: 1200, height: 900 },
      },
      {
        h: 'Welche Zahlen sollten Sie einmal im Monat ansehen?',
        p: [
          'Wir empfehlen Anrufe, Klicks auf die Website und Suchanfragen. Sie finden alle drei im Profil unter „Leistung“.',
        ],
        table: {
          head: ['Zahl', 'Was sie bedeutet', 'Was Sie damit tun'],
          rows: [
            ['Anrufe', 'So oft wurde im Profil auf „Anrufen“ getippt. Ob ein Gespräch zustande kam, sehen Sie hier nicht', 'Oft getippt, aber selten gesprochen: Prüfen Sie, wer wann ans Telefon geht'],
            ['Klicks auf die Website', 'So oft wurde Ihre Website aus dem Profil heraus geöffnet', 'Sehen Sie nach, ob auf der verlinkten Seite Telefonnummer, Leistungen und Region stehen'],
            ['Suchanfragen', 'Mit diesen Wörtern wurden Sie gefunden', 'Eine Leistung wird gesucht, fehlt aber im Profil: In Woche 4 ergänzen'],
          ],
        },
        after: [
          'Vergleichen Sie diese Zahlen unbedingt mit dem Vormonat. Bedenken Sie dabei, dass sie bei saisonabhängigen Arbeiten stark schwanken können.',
          'Kommen Besucher aus dem Profil auf Ihre Website, rufen dann aber nicht an, liegt es an der Website. Was in diesem Fall zu tun ist, steht auf der Seite [Website & Google-Suche](/leistungen/website-google-suche).',
        ],
        image: { src: '/ratgeber/google-profil-pflegen/google-profil-klicks-anrufe.webp', alt: 'Schema mit zwei Wegen vom Google-Profil zum Kundenkontakt, über das Telefon und über die Website, jeweils mit einer Prüffrage.', width: 1200, height: 900 },
      },
      {
        h: 'Wer kann das Google-Profil im Betrieb pflegen?',
        p: [
          'Jeder, dem Sie auch das Firmentelefon anvertrauen würden. Oft ist es praktisch, sich die Arbeit zu teilen: Wer auf der Baustelle war, schickt das Foto. Um Bewertungen und Öffnungszeiten kümmert sich das Büro.',
          'Ihr Passwort müssen Sie dafür nicht weitergeben. Öffnen Sie im Menü des Profils „Einstellungen für das Unternehmensprofil“, dann „Personen und Zugriff“, und laden Sie den Mitarbeiter [als Administrator](https://support.google.com/business/answer/3403100?hl=de) ein. Er kann dann Beiträge veröffentlichen und Bewertungen beantworten, aber weder das Profil löschen noch weitere Personen hinzufügen. Auf negative Bewertungen antwortet am besten der Inhaber selbst.',
        ],
        image: { src: '/ratgeber/google-profil-pflegen/google-profil-administrator-rechte.webp', alt: 'Übersicht der Administratorrechte: Beiträge veröffentlichen und Bewertungen beantworten ja, Profil löschen und Personen hinzufügen nein.', width: 1200, height: 900 },
      },
      {
        h: 'Was können 15 Minuten pro Woche nicht leisten?',
        p: [
          'Noch ein Wort zu überzogenen Erwartungen. Mit einer Viertelstunde Profilpflege pro Woche kommen Sie bei Google nicht auf Platz 1. Kaufen lässt sich dieser Platz auch nicht. Garantieren kann ihn ohnehin niemand. [Laut Google](https://support.google.com/business/answer/7091?hl=de) werden Betriebe mit vollständigen und korrekten Angaben mit größerer Wahrscheinlichkeit in den lokalen Ergebnissen angezeigt. Außerdem zählen die Entfernung zum Kunden und die Bekanntheit des Betriebs. Worauf Sie sonst noch Einfluss haben, lesen Sie im Artikel [Google Maps Ranking verbessern](/ratgeber/google-maps-ranking-verbessern).',
          'Wenn selbst 15 Minuten schwer zu finden sind, übergeben Sie uns die Pflege Ihres Profils. Was im Paket AI Plus enthalten ist und was es kostet, steht auf der Seite [Preise](/preise).',
        ],
      },
    ],
    faq: [
      { q: 'Was mache ich, wenn ich ein paar Wochen ausgelassen habe?', a: 'Holen Sie nicht alles auf einmal nach. Prüfen Sie Öffnungszeiten und Telefonnummer, beantworten Sie die kritischen Bewertungen und machen Sie mit der Woche weiter, die laut Plan gerade dran ist. Verpasste Beiträge vermisst im Nachhinein niemand.' },
      { q: 'Kann ich Google-Beiträge im Voraus planen?', a: 'Ja. Beim Erstellen können Sie Datum und Uhrzeit wählen und den Beitrag auch wiederholen lassen, zum Beispiel einmal im Monat. Das ist vor dem Urlaub praktisch. Jahrelang denselben Text zu wiederholen, empfehlen wir nicht.' },
      { q: 'Brauche ich ein eigenes Programm, um das Google-Profil zu pflegen?', a: 'Ein Betrieb mit einem Profil in der Regel nicht, alles aus diesem Plan erledigen Sie direkt bei Google. Über einen kostenpflichtigen Dienst können Sie nachdenken, wenn Sie mehrere Standorte haben.' },
      { q: 'Wie bekomme ich ohne viel Aufwand neue Google-Bewertungen?', a: 'Erstellen Sie im Profil einen [QR-Code für Bewertungen](https://support.google.com/business/answer/16816815?hl=de) (das geht nur am Computer) und zeigen Sie ihn dem Kunden persönlich, wenn Sie die Arbeit übergeben. Bitten Sie alle Kunden gleichermaßen, nicht nur die zufriedenen. Rabatte und Geschenke für Bewertungen verbietet Google.' },
      { q: 'Sieht ChatGPT, was ich im Google-Profil ändere?', a: 'Verlassen Sie sich nicht darauf: KI-Antworten entstehen aus verschiedenen Quellen und fallen von Frage zu Frage anders aus. Wenn Name, Adresse und Telefonnummer im Profil, auf der Website und in Verzeichnissen gleich sind, hilft das in jedem Fall, Verwechslungen zu vermeiden. Mehr dazu auf der Seite [KI-Suche](/leistungen/ki-sichtbarkeit).' },
    ],
    sources: [
      { ...SRC_GOOGLE_RANKING, stand: 'Dezember 2026' },
      { label: 'Google Unternehmensprofil-Hilfe: Leistungsstatistiken des Unternehmensprofils', url: 'https://support.google.com/business/answer/9918094?hl=de', stand: 'Dezember 2026' },
      { label: 'Google Unternehmensprofil-Hilfe: Beiträge im Unternehmensprofil erstellen', url: 'https://support.google.com/business/answer/7342169?hl=de', stand: 'Dezember 2026' },
      { label: 'Google Unternehmensprofil-Hilfe: Nutzer des Unternehmensprofils verwalten', url: 'https://support.google.com/business/answer/3403100?hl=de', stand: 'Dezember 2026' },
      { label: 'Google Unternehmensprofil-Hilfe: QR-Code für Rezensionen', url: 'https://support.google.com/business/answer/16816815?hl=de', stand: 'Dezember 2026' },
      { label: 'Google Unternehmensprofil-Hilfe: Google-Updates für Ihr Unternehmensprofil', url: 'https://support.google.com/business/answer/3480441?hl=de', stand: 'Dezember 2026' },
    ],
    published: '2026-12-22',
    updated: '2026-12-22',
    terms: ['Google-Unternehmensprofil', 'Bewertungen', 'NAP-Konsistenz', 'KI-Suche & AI Overviews'],
    serviceSlug: 'google-unternehmensprofil',
    serviceNote: 'Wir übernehmen die laufende Pflege Ihres Google-Profils: Antworten auf Bewertungen, neue Fotos, Öffnungszeiten, Beiträge und den Blick auf die Zahlen. Ihr Teil sind ein paar Baustellenfotos.',
  },
  {
    slug: 'google-unternehmensprofil-aktualisieren',
    title: 'Google Unternehmensprofil aktualisieren: Was prüfen Kunden vor dem Anruf?',
    metaTitle: 'Google Unternehmensprofil aktualisieren: Was Kunden prüfen',
    metaDescription: 'Was Kunden im Google-Profil vor dem Anruf prüfen: Öffnungszeiten, Telefon, Leistungen, Fotos, Antworten auf Bewertungen. Wie und wann Sie es aktualisieren.',
    keyword: 'Google Unternehmensprofil aktualisieren',
    teaser: 'Öffnungszeiten, Feiertage, Telefon, Leistungen, Fotos und Antworten auf Bewertungen. Was Kunden im Profil ansehen, bevor sie anrufen, und wie Sie es vom Handy aus aktuell halten.',
    minutes: 6,
    kurz: 'Das Google Unternehmensprofil zu aktualisieren heißt: Öffnungszeiten, Sonderöffnungszeiten für Feiertage und Urlaub, Telefonnummer, Leistungen, Fotos und Antworten auf Bewertungen aktuell halten. Genau das prüfen Kunden, bevor sie anrufen. Fast alles erledigen Sie am Handy in Google Maps unter „Profil bearbeiten“, oft schon in einer Mittagspause.',
    intro: 'Was heißt es eigentlich, das Google Unternehmensprofil zu aktualisieren? Sie behalten Öffnungszeiten, Sonderöffnungszeiten für Feiertage und Urlaub, Telefonnummer, Leistungen, aktuelle Fotos und Ihre Antworten auf Bewertungen im Blick. Genau das prüfen potenzielle Kunden, bevor sie zum Telefon greifen. Fehlt dort etwas oder wirkt es wenig überzeugend, rufen sie eben beim Mitbewerber an.',
    introImage: { src: '/ratgeber/google-unternehmensprofil-aktualisieren/profil-aktuell-halten.webp', alt: 'Der OrtsFuchs mit Klemmbrett neben dem Google-Unternehmensprofil eines Elektrobetriebs: Öffnungszeiten, Telefon und Leistungen sind abgehakt, Fotos und Bewertungen noch offen.', width: 1200, height: 900 },
    sections: [
      {
        h: 'Öffnungszeiten: Warum entscheidet „Geöffnet“ darüber, ob jemand anruft?',
        p: [
          'Den Status „Geöffnet“ oder „Geschlossen“ sehen Kunden noch vor Ihren Leistungen und Bewertungen. Steht im Profil „Geschlossen“, obwohl Sie da sind, ruft niemand an. Steht dort „Geöffnet“, aber keiner nimmt ab oder antwortet auf Nachrichten, ruft der Kunde woanders an. Im schlimmsten Fall hinterlässt er Ihnen noch eine schlechte Bewertung.',
          'Tragen Sie deshalb die Zeiten ein, in denen wirklich jemand ans Telefon geht. Im Handwerk sind das oft nicht dieselben Zeiten wie auf der Baustelle. Wenn Sie ab 7 Uhr beim Kunden sind, aber vor 9 Uhr niemand Anrufe oder Nachrichten beantwortet, schreiben Sie als Beginn 9 Uhr ins Profil.',
          'Die Öffnungszeiten bei Google ändern Sie unter „Profil bearbeiten“, Punkt „Öffnungszeiten“. Google prüft die Änderung zuerst und zeigt sie erst danach im Profil an. Das kann länger dauern, als man denkt. Ändern Sie die Zeiten deshalb am selben Tag, an dem sie sich ändern, und nicht erst am Abend vor dem Feiertag.',
        ],
      },
      {
        h: 'Feiertage und Urlaub: Wie tragen Sie Sonderöffnungszeiten ein?',
        p: [
          'Für einzelne Tage gibt es im Profil das Feld „Sonderöffnungszeiten“. Dort legen Sie fest, dass Ihr Betrieb an einem bestimmten Datum geschlossen ist oder kürzer arbeitet. Google empfiehlt, die Zeiten an gesetzlichen Feiertagen zu bestätigen, auch wenn sie sich nicht von den normalen Zeiten unterscheiden.',
          'So tragen Sie Sonderöffnungszeiten bei Google ein:',
        ],
        list: [
          'Öffnen Sie Ihr Profil und wählen Sie „Profil bearbeiten“ und dann „Öffnungszeiten“.',
          'Tippen Sie neben „Sonderöffnungszeiten“ auf „Bearbeiten“.',
          'Prüfen Sie die Termine, die Google vorschlägt, oder fügen Sie ein eigenes Datum hinzu.',
          'Lassen Sie „Geschlossen“ angehakt oder tragen Sie die verkürzten Zeiten ein.',
          'Speichern, fertig.',
        ],
        ordered: true,
        after: [
          'Sonderöffnungszeiten erscheinen nur, wenn im Profil die regulären Zeiten mit dem Status „Mit Hauptöffnungszeiten geöffnet“ hinterlegt sind. Schauen Sie vor Weihnachten auch auf die Tage zwischen den Feiertagen. Am 24. und 31. Dezember arbeiten viele Betriebe kürzer, und ob Sie einen Brückentag nehmen, erfährt der Kunde meist nur über Ihr Profil.',
          'Sonderöffnungszeiten sind für Schließungen bis etwa eine Woche gedacht. Ist der Betrieb länger zu, rät Google zum Status „vorübergehend geschlossen“. Unsere Sicht: Wenn im Urlaub ein Notdienst läuft und jemand Anrufe annimmt, ist der Betrieb geöffnet. Dann tragen Sie Sonderöffnungszeiten genau für die Tage und Stunden ein, in denen das Telefon tatsächlich besetzt ist.',
        ],
        image: { src: '/ratgeber/google-unternehmensprofil-aktualisieren/feiertage-sonderoeffnungszeiten.webp', alt: 'Kalender Dezember 2026: Am 24. und 31. Dezember geöffnet bis 12 Uhr, am 25. und 26. Dezember geschlossen. Darunter der Hinweis „Sonderöffnungszeiten eingetragen“, daneben der OrtsFuchs mit Weihnachtsmütze.', width: 1200, height: 900 },
      },
      {
        h: 'Telefon: Geht unter dieser Nummer jemand ran?',
        p: [
          'Ins Profil gehört die Nummer, unter der während der Öffnungszeiten ein Mensch abnimmt. Das alte Handy eines ehemaligen Mitarbeiters oder die Durchwahl der Buchhaltung passen dafür nicht.',
          'Machen Sie den Test: Rufen Sie die Nummer aus Ihrem Google-Profil von einem anderen Telefon aus an, einmal während der Arbeitszeit und einmal abends. Sie hören dann genau das, was Ihre Kunden hören, Anrufbeantworter eingeschlossen.',
          'Eine funktionierende Nummer braucht auch Google selbst. Google kann Ihre bestätigte Nummer anrufen oder per SMS bzw. Nachricht kontaktieren, um Ihre Unternehmensdaten zu prüfen, und das Profil anhand der Antworten aktualisieren. Was dabei gesammelt wurde, sehen Sie unter „Profil bearbeiten“ im Bereich „Erfasste Informationen“, sofern er für Ihr Profil verfügbar ist.',
          'Wenn Sie die Telefonnummer im Google Unternehmensprofil ändern, ändern Sie sie am selben Tag auch auf der Website und am Firmenwagen.',
        ],
      },
      {
        h: 'Leistungen und Fotos: Findet der Kunde dort seinen Auftrag?',
        p: [
          'Oft sucht der Kunde gar nicht nach einem Betrieb, sondern googelt sein Problem: „Wallbox“, „Sicherungskasten tauschen“, „Badsanierung“. Haben Sie eine neue Leistung im Angebot, die im Profil fehlt, erfährt der Kunde nichts davon. Und was Sie nicht mehr machen, nehmen Sie heraus, damit Sie nicht bei jedem zweiten Anruf „nein“ sagen müssen.',
          'Stammt das letzte Foto im Profil aus dem Gründungsjahr, denkt der Kunde womöglich, den Betrieb gibt es nicht mehr. Laden Sie nach sehenswerten Aufträgen neue Fotos im Google Unternehmensprofil hoch: der fertige Zählerschrank, das neue Bad, der Heizungsraum vorher und nachher.',
          'Laut Google-Hilfe:',
        ],
        list: [
          'Format JPG oder PNG, 10 KB bis 5 MB;',
          'empfohlene Größe 720 × 720 Pixel;',
          'scharf, gut ausgeleuchtet, kaum bearbeitet und ohne starke Filter;',
          'ein neues Foto erscheint nach 24 bis 48 Stunden im Profil.',
        ],
        after: [
          'Mitarbeiter und Kunden zeigen Sie nur mit deren Einverständnis, am besten schriftlich. Das Gleiche gilt für fremde Häuser, wenn auf dem Foto Adresse, Hausnummer oder der Name am Briefkasten zu sehen sind.',
        ],
      },
      {
        h: 'Wie antworten Sie auf Google-Bewertungen?',
        p: [
          'Google rät, kurz, freundlich und professionell zu antworten, niemals private Daten des Verfassers preiszugeben und nicht wie ein Verkäufer zu klingen. Ihre Antwort erscheint nach einer Prüfung durch Google unter der Bewertung, meist innerhalb von 10 Minuten, und der Verfasser wird darüber benachrichtigt.',
          'Eine Antwort auf eine positive Bewertung könnte so lauten:',
          '„Vielen Dank für Ihre Bewertung. Schön, dass die neue Steckdose im Bad einwandfrei funktioniert. Wenn Sie wieder etwas brauchen, wissen Sie ja, wo Sie uns finden.“',
          'Eine Antwort auf eine kritische Bewertung könnte so lauten:',
          '„Es tut uns leid, dass Sie auf unseren Rückruf warten mussten. Da waren wir nicht aufmerksam genug. Wir möchten das klären: Rufen Sie uns bitte im Betrieb an, dann schauen wir gemeinsam, was passiert ist.“',
          'Schreiben Sie in der Antwort keine Adresse, keine Auftragsdetails, keinen Rechnungsbetrag und keinen Namen, wenn der Kunde ihn nicht selbst angegeben hat. Auch wenn eine Bewertung ungerecht ist: Einzelheiten klären Sie am Telefon, nicht in der Antwort.',
        ],
        image: { src: '/ratgeber/google-unternehmensprofil-aktualisieren/bewertungen-beantworten.webp', alt: 'Zwei Google-Bewertungen mit Antwort des Betriebs: eine 5-Sterne-Bewertung mit Dank und eine 2-Sterne-Bewertung wegen eines späten Rückrufs mit einer Entschuldigung und der Bitte um einen Anruf.', width: 1200, height: 900 },
      },
      {
        h: 'Was lässt sich in der Mittagspause am Handy erledigen?',
        p: [
          'Fast alles. Sie können Ihr Google Unternehmensprofil am Handy bearbeiten, direkt in der Google-Maps-App: Wählen Sie im Tab Ihres Unternehmens „Profil bearbeiten“ (Google-Hilfe: Unternehmensprofil bearbeiten, Stand: Dezember 2026). Eine eigene App brauchen Sie dafür nicht, nur die Anmeldung mit dem Google-Konto, mit dem das Profil verknüpft ist.',
          'Drei Aufgaben für eine Mittagspause:',
        ],
        list: [
          'Öffnen Sie „Sonderöffnungszeiten“ und prüfen Sie, ob alle Feiertage bis Ende nächsten Monats eingetragen sind.',
          'Laden Sie ein Foto von der Baustelle vom Vormittag hoch. Ein normales Handyfoto reicht für das Profil völlig.',
          'Beantworten Sie eine Bewertung, die noch ohne Antwort ist. Fangen Sie mit der neuesten an.',
        ],
        ordered: true,
        after: [
          'Einmal im Monat suchen Sie Ihren Betrieb am Handy bei Google und gehen das Profil Zeile für Zeile durch. Was nicht mehr stimmt, korrigieren Sie sofort.',
          'Ist Ihr Profil noch gar nicht richtig eingerichtet, kümmern Sie sich zuerst um die Grundlagen (dazu unser Artikel „Google Unternehmensprofil einrichten: Was gehört hinein?“) und halten es danach aktuell. Auf ortsfuchs.de zeigen wir, wie wir Google-Profile einrichten, von der Kategorie bis zu den ersten Fotos.',
        ],
        image: { src: '/ratgeber/google-unternehmensprofil-aktualisieren/mittagspause-drei-aufgaben.webp', alt: 'Der OrtsFuchs macht auf der Baustelle Mittagspause mit Brot und Handy. Daneben „Google Maps · Profil bearbeiten“ mit drei Aufgaben: Sonderöffnungszeiten prüfen, Baustellenfoto hochladen, eine Bewertung beantworten, zusammen etwa 10 Minuten.', width: 1200, height: 900 },
      },
    ],
    faq: [
      { q: 'Warum haben sich die Öffnungszeiten in meinem Profil geändert, obwohl ich nichts angefasst habe?', a: 'Google aktualisiert Profildaten regelmäßig aus mehreren Quellen, unter anderem aus Hinweisen von Nutzern und lizenzierten Daten. Prüfen Sie deshalb einmal im Monat, ob im Profil noch Ihre Angaben stehen. Eine falsche Änderung korrigieren Sie über „Profil bearbeiten“.' },
      { q: 'Schadet der Status „vorübergehend geschlossen“?', a: 'Laut Google können solche Betriebe in allgemeinen Suchergebnissen nach geöffneten Betrieben erscheinen, je nach Kategorie und Zahl ähnlicher Unternehmen. Setzen Sie diesen Status also nur, wenn Ihr Betrieb wirklich länger als eine Woche nicht erreichbar ist, und nehmen Sie ihn am ersten Arbeitstag wieder heraus.' },
      { q: 'Muss ich auf jede Bewertung antworten?', a: 'Pflicht ist das nicht. Wir raten aber, auf jede kritische Bewertung ausführlich zu antworten und auf positive kurz, wenn Sie ein paar Minuten Zeit haben. Stehen unter den Bewertungen über Jahre hinweg Antworten, sieht der Kunde: Der Betrieb arbeitet und kümmert sich regelmäßig um sein Profil.' },
      { q: 'Was ist mit dem Bereich „Fragen und Antworten“ passiert?', a: 'Seit Ende 2025 ersetzt Google diesen Bereich in Google Maps durch eine Schaltfläche, über die eine KI Antworten auf Basis der Unternehmensdaten erstellt (Search Engine Roundtable, Stand: Dezember 2026). Das ändert die Arbeit am Profil: Antworten auf häufige Kundenfragen gehören jetzt in die Unternehmensbeschreibung, in die Leistungen und auf die Website.' },
      { q: 'Kann ich eine Antwort auf eine Bewertung später ändern?', a: 'Ja, jede Antwort können Sie jederzeit bearbeiten oder löschen. Auch der Verfasser kann seine Bewertung nachträglich ändern, zum Beispiel nachdem Sie das Problem gelöst haben.' },
    ],
    sources: [
      { label: 'Google Unternehmensprofil-Hilfe: Sonderöffnungszeiten festlegen', url: 'https://support.google.com/business/answer/6303076?hl=de', stand: 'Dezember 2026' },
      { label: 'Google Unternehmensprofil-Hilfe: Unternehmen als vorübergehend geschlossen kennzeichnen', url: 'https://support.google.com/business/answer/15300196?hl=de', stand: 'Dezember 2026' },
      { label: 'Google Unternehmensprofil-Hilfe: Unternehmensprofil bearbeiten', url: 'https://support.google.com/business/answer/3039617?hl=de', stand: 'Dezember 2026' },
      { label: 'Google Unternehmensprofil-Hilfe: Automatische Anrufe und Nachrichten von Google', url: 'https://support.google.com/business/answer/7690269?hl=de', stand: 'Dezember 2026' },
      { label: 'Google Unternehmensprofil-Hilfe: Google-Updates für Ihr Unternehmensprofil', url: 'https://support.google.com/business/answer/3480441?hl=de', stand: 'Dezember 2026' },
      { label: 'Google Unternehmensprofil-Hilfe: Fotos zum Unternehmensprofil hinzufügen', url: 'https://support.google.com/business/answer/6103862?hl=de', stand: 'Dezember 2026' },
      { label: 'Google Unternehmensprofil-Hilfe: Rezensionen lesen und beantworten', url: 'https://support.google.com/business/answer/3474050?hl=de', stand: 'Dezember 2026' },
      { label: 'Google Unternehmensprofil-Hilfe: Tipps zum Beantworten von Rezensionen', url: 'https://support.google.com/business/answer/3474122?hl=de', stand: 'Dezember 2026' },
      { label: 'Search Engine Roundtable: Google Maps ersetzt Fragen und Antworten durch „Ask“', url: 'https://www.seroundtable.com/google-maps-qa-feature-ask-40594.html', stand: 'Dezember 2026' },
    ],
    published: '2026-12-17',
    updated: '2026-12-17',
    terms: ['Google-Unternehmensprofil', 'Bewertungen', 'NAP-Konsistenz', 'Local Pack'],
    serviceSlug: 'google-unternehmensprofil',
    serviceNote: 'Wir halten Ihr Google-Profil aktuell: Sonderöffnungszeiten, neue Fotos, Leistungen und Antworten auf Bewertungen. Ihr Teil sind ein paar Baustellenfotos und ein kurzer Hinweis, wenn sich etwas ändert.',
  },
  {
    slug: 'google-unternehmensprofil-einrichten',
    title: 'Google Unternehmensprofil einrichten: Was gehört hinein?',
    metaDescription: 'Google Unternehmensprofil einrichten: Name, Kategorie, Leistungen, Einsatzgebiet und Fotos. Was in jedes Feld gehört und was Sie besser lassen.',
    keyword: 'Google Unternehmensprofil einrichten',
    teaser: 'Sechs Bausteine, aus denen Ihr Profil besteht, und was in jeden davon gehört, damit Kunden bei Ihnen anrufen.',
    minutes: 6,
    kurz: 'Wer sein Google Unternehmensprofil einrichten will, füllt sechs Dinge aus: Name, Adresse und Telefonnummer, die Hauptkategorie, Leistungen mit Beschreibung, Einsatzgebiet und Öffnungszeiten sowie echte Fotos von der Arbeit. Ohne diese Angaben weiß Google nicht, wem es Ihren Betrieb zeigen soll, und der Kunde weiß nicht, ob sich ein Anruf lohnt.',
    intro: 'Das Google Unternehmensprofil (früher Google My Business) ist schnell angelegt. Viele, die ihr Google Unternehmensprofil einrichten, hören aber nach Name und Telefonnummer auf. Dann ist das Profil zwar da, nur sieht der Kunde darin fast nichts. Zum Beispiel: In Siegen machen zwei Elektrobetriebe die gleiche Arbeit. Abends sucht jemand nach „Elektriker Siegen“. Der eine hat im Profil eine genaue Kategorie, acht Leistungen mit Beschreibung, ein Einsatzgebiet bis Kreuztal und Netphen und ein Foto vom Sicherungskasten auf der Baustelle von gestern. Der andere hat Name, Telefonnummer und die Kategorie, die Google als erste vorgeschlagen hat. Den Anruf bekommt sehr wahrscheinlich der erste. Was den Platz in Google Maps beeinflusst, haben wir im Artikel „Google Maps Ranking verbessern“ erklärt. Hier geht es um das Fundament, ohne das diese Tipps nicht greifen.',
    introImage: { src: '/ratgeber/google-unternehmensprofil-einrichten/gleiches-gewerk-anderes-profil.webp', alt: 'Zwei Beispielprofile in Google Maps für Elektroarbeiten in Siegen: links vollständig mit Kategorie, Leistungen, Einsatzgebiet und Foto, rechts fast leer.', width: 1200, height: 900 },
    sections: [
      {
        h: 'Name, Adresse, Telefon: Warum müssen sie überall gleich sein?',
        p: [
          'Weil Kunden und Google Ihr Profil mit Ihrer Website, mit Verzeichnissen und mit der Beschriftung auf Ihrem Firmenwagen vergleichen, und jede Abweichung weckt Zweifel. Wie Kunden einen Betrieb an mehreren Stellen prüfen, bevor sie anrufen, lesen Sie im Artikel „Als Handwerker Kunden gewinnen: Wo suchen Ihre Kunden heute?“.',
          'Der Name im Profil ist derselbe wie auf dem Firmenschild und in Ihren Unterlagen. Google verbietet ausdrücklich, dem Namen unnötige Informationen hinzuzufügen (Google-Hilfe: Richtlinien, Stand: Dezember 2026). Was genau nicht hineingehört, steht im letzten Abschnitt.',
          'Die Adresse ist echt: dort, wo Ihr Betrieb tatsächlich arbeitet. Die Telefonnummer ist die, unter der während der Öffnungszeiten jemand abnimmt. Steht auf der Website die alte Handynummer, im Profil die neue Festnetznummer und im Verzeichnis noch eine dritte, weiß der Kunde nicht, wo er anrufen soll. Und Google weiß nicht, welcher Quelle es glauben soll.',
          'Sind die Daten eingetragen, möchte Google bestätigt haben, dass der Betrieb Ihnen gehört. Ihr Google Unternehmensprofil verifizieren können Sie per Anruf oder SMS, per E-Mail, per Videoanruf oder per Postkarte mit Code. Die Postkarte kommt meist innerhalb von 14 Tagen, die Prüfung danach dauert bis zu 5 Werktage (Google-Hilfe: Bestätigung, Stand: Dezember 2026). Vollständig verwalten können Sie Ihre Daten erst nach der Bestätigung.',
        ],
      },
      {
        h: 'Google Unternehmensprofil Kategorie: Welche Haupt- und Zusatzkategorien wähle ich?',
        p: [
          'Die Hauptkategorie sagt, was Ihr Betrieb ist. Zusatzkategorien nehmen Sie nur für Arbeiten, die Sie wirklich regelmäßig ausführen. Google selbst rät, so wenige Kategorien wie möglich zu wählen und diese so genau wie möglich (Google-Hilfe: Richtlinien, Stand: Dezember 2026).',
          'Laut Google wirken sich die gewählten Kategorien auf Ihr Ranking in den lokalen Suchergebnissen aus (Google-Hilfe: Kategorien, Stand: Dezember 2026). Für uns ist das deshalb das wichtigste Feld im Profil. Eine gute Firmenbeschreibung hilft wenig, wenn Google Sie für ein „Bauunternehmen“ hält und der Kunde einen Heizungsbauer sucht.',
          'So wählen Sie die Kategorie für Ihr Google Unternehmensprofil:',
        ],
        ordered: true,
        list: [
          'Tippen Sie Ihr Gewerk in das Kategoriefeld und sehen Sie sich alle Vorschläge von Google an.',
          'Nehmen Sie als Hauptkategorie die, die Ihre Hauptarbeit am genauesten beschreibt. Ein SHK-Betrieb aus Olpe, der vor allem Heizungen tauscht, braucht zum Beispiel eine Kategorie rund um die Heizung und keine allgemeine Baukategorie.',
          'Fügen Sie Zusatzkategorien nur hinzu, wenn diese Arbeit einen spürbaren Teil Ihrer Aufträge ausmacht. Wer einmal im Jahr ein Bad saniert, braucht dafür keine eigene Kategorie.',
          'Wählen Sie keine Kategorien „auf Vorrat“. Jede überflüssige macht das Bild für Google unschärfer.',
        ],
      },
      {
        h: 'Google Unternehmensprofil Leistungen: Welche trage ich ein und wie beschreibe ich sie?',
        p: [
          'Tragen Sie jede Arbeit, für die Kunden Sie anrufen, als eigene Leistung ein und schreiben Sie zwei bis drei Sätze dazu: was Sie machen, für wen und wo. Passend zur Kategorie schlägt Google fertige Leistungen vor. Fehlt Ihre, legen Sie eine eigene an (Google-Hilfe: Leistungen, Stand: Dezember 2026). Preise und Telefonnummern im Namen einer eigenen Leistung lässt Google nicht durch.',
          'Schreiben Sie in den Worten Ihrer Kunden. Gesucht wird „Wallbox installieren“, nicht „Ladeinfrastruktur“. So kann eine Beschreibung unter den Leistungen im Google Unternehmensprofil aussehen:',
          'Zum Beispiel: „Wallbox-Installation. Wir montieren und schließen Ladestationen für Einfamilienhäuser in Siegen und Umgebung an. Vor der Montage prüfen wir, ob Ihr Hausanschluss die zusätzliche Last trägt.“',
          'Dieselben Leistungen gehören als eigene Seiten auch auf Ihre Website. Wie Profil und Website zusammenarbeiten, erklären wir im Artikel „Wie funktioniert lokales SEO?“.',
        ],
        image: { src: '/ratgeber/google-unternehmensprofil-einrichten/leistungen-mit-beschreibung.webp', alt: 'Beispiel aus dem Profil-Editor: Hauptkategorie Elektriker und die Leistung Wallbox-Installation mit kurzer Beschreibung.', width: 1200, height: 900 },
      },
      {
        h: 'Einsatzgebiet und Öffnungszeiten: Wie stelle ich sie richtig ein?',
        p: [
          'Ins Einsatzgebiet gehören die Orte, in die Sie wirklich zu Aufträgen fahren. Die Öffnungszeiten zeigen, wann jemand ans Telefon geht. Nach den Richtlinien von Google sollte das Gebiet nicht weiter als etwa zwei Autostunden von Ihrem Standort reichen (Google-Hilfe: Richtlinien, Stand: Dezember 2026).',
          'Ein Betrieb aus Siegen, der nach Kreuztal, Netphen und Wilnsdorf fährt, trägt zum Beispiel genau diese Orte ein und nicht ganz Südwestfalen. Wer aus Arnsberg anruft und hört „Da fahren wir nicht hin“, ruft kein zweites Mal an.',
          'Bei den Öffnungszeiten ist es genauso. Zeigt das Profil „Geöffnet“ und niemand hebt ab, ruft der Kunde den nächsten Betrieb in der Liste an. Für Feiertage und Betriebsurlaub können Sie im Profil eigene Öffnungszeiten festlegen (Google-Hilfe: Richtlinien, Stand: Dezember 2026). Tragen Sie diese rechtzeitig ein, vor allem vor Weihnachten und Neujahr.',
        ],
      },
      {
        h: 'Welche Fotos aus dem Arbeitsalltag gehören ins Profil?',
        p: [
          'Echte Handyfotos aus Ihrem Arbeitsalltag: Baustellen vorher und nachher, fertige Arbeiten, der Firmenwagen mit Logo, Ihr Team. Für den Anfang reichen 10 bis 15 Bilder. Ungefähr so viele erbitten wir von unseren Kunden, wenn wir ein Profil einrichten.',
          'Ein Foto vom Sicherungskasten auf der Baustelle von gestern bringt aus unserer Sicht mehr als ein Stockfoto eines lächelnden Handwerkers im sauberen Overall. Der Kunde will sehen, wie Sie arbeiten, und das zeigt ihm kein Stockfoto.',
          'Gute Motive sind zum Beispiel:',
        ],
        list: [
          'Verteilerkasten oder Heizungsraum vorher und nachher',
          'das fertige Bad, die Treppe oder die Fassade',
          'der Firmenwagen mit Logo',
          'Werkstatt oder Lager',
          'das Team auf der Baustelle',
        ],
        after: [
          'Menschen auf Fotos, also Mitarbeitende oder Kunden, zeigen Sie nur mit deren Einverständnis, am besten schriftlich. Dasselbe gilt für fremde Häuser, wenn Adresse, Hausnummer oder der Name am Briefkasten zu erkennen sind.',
        ],
      },
      {
        h: 'Google Unternehmensprofil Tipps: Was sollte ich besser lassen?',
        p: [
          'Schreiben Sie keine Keywords in den Firmennamen und geben Sie keine Adressen an, an denen Sie nicht arbeiten. Beides verstößt gegen die Richtlinien von Google, und bei Verstößen kann das Profil gesperrt werden (Google-Hilfe: Richtlinien, Stand: Dezember 2026).',
          'Darauf sollten Sie verzichten:',
        ],
        list: [
          'Keywords im Namen. Statt „Elektro Muster“ steht im Profil „Elektro Muster Elektriker Siegen 24h Notdienst“. Ort, Leistung und „24h“ haben eigene Felder: Kategorie, Leistungen und Öffnungszeiten.',
          'Fremde Adressen. Eine gemietete Postanschrift in der Nachbarstadt, an der der Betrieb gar nicht arbeitet, berechtigt laut Google nicht zu einem Profil (Google-Hilfe: Richtlinien, Stand: Dezember 2026).',
          'Fotos, die nicht von Ihren Baustellen stammen. Bilder aus dem Internet und fremde Arbeiten können Urheberrechte verletzen. Außerdem merkt der Kunde den Unterschied spätestens, wenn Ihr Monteur vor der Tür steht.',
          'Kategorien und Leistungen, die Sie nicht anbieten. Ein Elektrobetrieb, der „nebenbei“ Sanitär einträgt, bekommt Anrufe, die er nicht bedienen kann.',
        ],
        after: [
          'Ihr Profil können Sie an einem Abend selbst einrichten, wenn die Liste Ihrer Leistungen und ein paar Handyfotos bereitliegen. Wenn Sie den Abend lieber anders verbringen: Auf ortsfuchs.de zeigen wir, wie wir Profile für Handwerksbetriebe in Südwestfalen einrichten. Ihr Teil dabei sind rund 15 Minuten für ein paar Antworten, einige Fotos von Ihren Baustellen und der Bestätigungscode von Google.',
        ],
        image: { src: '/ratgeber/google-unternehmensprofil-einrichten/firmenname-ohne-keywords.webp', alt: 'Feld Unternehmensname: Zusätze wie Elektriker Siegen 24h Notdienst sind durchgestrichen, richtig ist nur der echte Firmenname Elektro Muster.', width: 1200, height: 900 },
      },
    ],
    faq: [
      { q: 'Was muss ins Google-Unternehmensprofil?', a: 'Ohne Name, Adresse oder Einsatzgebiet, Telefonnummer, Hauptkategorie und Öffnungszeiten sollten Sie das Profil nicht veröffentlichen. Firmenbeschreibung, Link zur Website, Logo und Titelbild können Sie auch am nächsten Tag ergänzen. All das sind Felder desselben Profils, zusätzlich anmelden müssen Sie nichts.' },
      { q: 'Welche Kategorie wähle ich?', a: 'Googeln Sie vorher „Ihr Gewerk + Ihr Ort“ und schauen Sie, welche Kategorien in Google Maps unter den Firmennamen stehen. Eigene Kategorien lassen sich nicht anlegen: Gibt es Ihre genaue nicht, nehmen Sie die nächstliegende und beschreiben Ihre Spezialisierung in den Leistungen. Nach einer Änderung der Kategorie kann Google verlangen, dass Sie Ihr Unternehmen noch einmal bestätigen (Google-Hilfe: Kategorien, Stand: Dezember 2026).' },
      { q: 'Darf ich Keywords in den Firmennamen schreiben?', a: 'Nur wenn das Wort wirklich zum offiziellen Namen gehört, etwa „Elektro“ in „Elektro Muster GmbH“. Ort, „Notdienst“ oder „günstig“ dürfen Sie nach den Google-Richtlinien nicht ergänzen, wenn sie nicht im echten Namen stehen. Diese Begriffe gehören in Kategorie, Leistungen und Firmenbeschreibung.' },
      { q: 'Geht ein Profil ohne Ladenadresse?', a: 'Ja. Wenn Sie zu Ihren Kunden fahren und keine Kunden bei sich empfangen, geben Sie die Adresse Ihres Standorts an, blenden sie für Kunden aus und legen ein Einsatzgebiet fest (Google-Hilfe: Richtlinien, Stand: Dezember 2026). So machen es viele Handwerksbetriebe ohne Büro.' },
      { q: 'Wie oft sollte ich das Profil aktualisieren?', a: 'Telefonnummer, Öffnungszeiten oder eine neue Leistung ändern Sie am selben Tag, an dem sich etwas ändert. Neue Fotos laden Sie nach interessanten Aufträgen hoch. Schauen Sie außerdem alle paar Monate ins Profil: Google aktualisiert Angaben auch selbst, auf Grundlage von Nutzerhinweisen und lizenzierten Quellen (Google-Hilfe: Aktualisierungen, Stand: Dezember 2026).' },
    ],
    sources: [
      { ...SRC_GOOGLE_GUIDELINES, stand: 'Dezember 2026' },
      { label: 'Google Unternehmensprofil-Hilfe: Unternehmen bei Google bestätigen', url: 'https://support.google.com/business/answer/7107242?hl=de', stand: 'Dezember 2026' },
      { label: 'Google Unternehmensprofil-Hilfe: Unternehmenskategorie auswählen', url: 'https://support.google.com/business/answer/7249669?hl=de', stand: 'Dezember 2026' },
      { label: 'Google Unternehmensprofil-Hilfe: Leistungen im Unternehmensprofil verwalten', url: 'https://support.google.com/business/answer/9455399?hl=de', stand: 'Dezember 2026' },
      { label: 'Google Unternehmensprofil-Hilfe: Google-Updates für Ihr Unternehmensprofil', url: 'https://support.google.com/business/answer/3480441?hl=de', stand: 'Dezember 2026' },
    ],
    published: '2026-12-07',
    updated: '2026-12-07',
    terms: ['Google-Unternehmensprofil', 'NAP-Konsistenz', 'Servicegebiet', 'Local Pack'],
    serviceSlug: 'google-unternehmensprofil',
    serviceNote: 'Wir richten Ihr Google-Profil ein: Kategorie, Leistungen, Einsatzgebiet und Fotos. Ihr Teil sind ein paar Antworten, einige Baustellenfotos und der Bestätigungscode.',
  },
  {
    slug: 'kunden-gewinnen-als-handwerker',
    title: 'Als Handwerker Kunden gewinnen: Wo suchen Ihre Kunden heute?',
    metaTitle: 'Als Handwerker Kunden gewinnen: Wo heute gesucht wird',
    metaDescription: 'Als Handwerker Kunden gewinnen: was Kunden in Google Maps, der Google-Suche, der KI-Suche und auf Social Media sehen und womit Sie anfangen.',
    keyword: 'Kunden gewinnen als Handwerker',
    teaser: 'Vier Orte, die Kunden vor dem Anruf durchlaufen, und was sie dort über Ihren Betrieb finden sollten.',
    minutes: 6,
    kurz: 'Als Handwerker Kunden gewinnen bedeutet heute, an vier Orten sichtbar zu sein: in Google Maps, in der Google-Suche, in der KI-Suche und auf Social Media. Meist geht ein Kunde mehrere davon nacheinander durch, auch wenn Sie ihm empfohlen wurden. Überall sollte er dieselben aktuellen Angaben finden: was Sie machen, wo Sie arbeiten und wie er Sie erreicht.',
    intro: 'Wer als Handwerker Kunden gewinnen will, sollte zuerst wissen, wie Kunden suchen. Samstagvormittag in Siegen, im Haus fliegt immer wieder die Sicherung raus. Die Eigentümerin greift zum Handy und tippt „Elektriker Siegen“ oder „Handwerker in der Nähe“. Eine Minute später sieht sie eine Karte mit mehreren Betrieben, die Website von einem davon, Bewertungen, manchmal ein Instagram-Profil. Anrufen wird sie dort, wo sie mehr und klarere Informationen findet. Manchmal beginnt alles offline. Die Nachbarin sagt: „Rufen Sie Müller an, der hat bei uns den Sicherungskasten erneuert.“ Bevor die Eigentümerin anruft, gibt sie den Firmennamen bei Google ein und schaut, was dort zu finden ist. Überzeugt sie das nicht, bleibt der Tipp der Nachbarin eben ein Tipp.',
    introImage: { src: '/ratgeber/kunden-gewinnen-als-handwerker/kundenweg-handwerker.webp', alt: 'Schema: Vier Wege zu Ihrem Betrieb. Google Maps, Google-Suche, KI-Antwort und Social Media führen zum Anruf beim Betrieb.', width: 1200, height: 900 },
    sections: [
      {
        h: '1. Google Maps: der erste Blick auf die Karte',
        p: [
          'In Google Maps sieht der Kunde mehrere Betriebe in seiner Nähe und entscheidet anhand des Profils, wen er anruft. Bei „Handwerker in der Nähe“ oder „Elektriker Siegen“ zeigt Google einen Kartenblock mit mehreren Unternehmen. Der Kunde vergleicht Name, Sterne, Anzahl der Bewertungen, Öffnungszeiten und Fotos. Viele rufen direkt aus dem Profil an, ohne die Website zu öffnen.',
          'Ins Profil gehören die passende Hauptkategorie, Leistungen mit kurzer Beschreibung, das Einsatzgebiet, aktuelle Öffnungszeiten und Telefonnummer, Fotos Ihrer Arbeiten und frische Bewertungen. Ein leeres Profil oder eine Nummer, unter der niemand abhebt, deutet der Kunde schnell so: Den Betrieb gibt es wohl nicht mehr.',
          'Google nennt selbst drei Faktoren für lokale Ergebnisse: Relevanz, Entfernung und Bekanntheit. Auch die Anzahl der Bewertungen und die Durchschnittsbewertung fließen ein. Eine bessere Platzierung lässt sich weder kaufen noch beantragen. Auf die Entfernung zum Kunden haben Sie keinen Einfluss, auf ein vollständiges Profil und Ihre Bewertungen schon. Was Sie im Profil konkret verbessern können, steht im Artikel „Google Maps Ranking verbessern“.',
        ],
        image: { src: '/ratgeber/kunden-gewinnen-als-handwerker/google-maps-profil-ortsfuchs.webp', alt: 'Beispiel eines Google-Maps-Profils mit Hinweisen auf Kategorie, Öffnungszeiten, Fotos Ihrer Arbeiten und frische Bewertungen.', width: 1200, height: 900 },
      },
      {
        h: '2. Google-Suche: Wenn Kunden mehr wissen wollen',
        p: [
          'In die normale Google-Suche wechselt der Kunde, wenn ihm das Profil nicht reicht und er wissen will, ob Sie seinen Auftrag übernehmen und wie die Arbeit abläuft. Das passiert vor allem vor größeren Aufträgen: neue Elektrik im Altbau, eine Wallbox fürs E-Auto, ein Bad, das komplett saniert werden soll. Dann sucht er nach „Elektriker Siegen“ plus Leistung und öffnet zwei, drei Websites.',
          'Damit Sie als Handwerker online gefunden werden, muss Ihre Website genau diese Fragen beantworten. Jede wichtige Leistung braucht eine eigene Seite mit Region, ungefährem Ablauf, Fotos von Baustellen und Kontakt. Eine Website, die einmal gebaut und dann vergessen wurde, verliert meist gegen einen Wettbewerber, der für die gesuchte Leistung eine eigene Seite hat.',
          'Hier landet auch der Kunde, dem Sie empfohlen wurden. Er gibt Ihren Firmennamen ein und sieht auf einen Blick Profil, Website und Bewertungen. Steht auf der Website eine andere Telefonnummer als im Profil und fehlt die gesuchte Leistung, zählt der Tipp der Nachbarin schon weniger.',
        ],
        image: { src: '/ratgeber/kunden-gewinnen-als-handwerker/ueberall-dieselben-informationen.webp', alt: 'Google-Maps-Profil und Website nebeneinander: überall dieselbe Telefonnummer und dieselben Öffnungszeiten.', width: 1200, height: 900 },
      },
      {
        h: '3. KI-Suche: Welche Handwerker nennt ChatGPT?',
        p: [
          'ChatGPT, Perplexity und die KI-Übersichten von Google nennen auf die Frage nach einem Handwerker meist nur wenige Unternehmen, über die es im Netz klare und widerspruchsfreie Informationen gibt. Der Kunde fragt: „Welcher Elektriker in Siegen installiert Wallboxen?“ und bekommt statt einer langen Linkliste eine kurze Antwort mit ein paar Namen.',
          'In Deutschland heißen solche Antworten bei Google „Übersicht mit KI“. Google blendet sie ein, wenn seine Systeme sie für die hilfreichste Antwort halten, und verlinkt dabei die Quellen.',
          'Die Namen holt sich die KI von Ihrer Website, aus dem Google-Profil, aus Verzeichnissen, Bewertungen und Erwähnungen auf anderen Websites. Je klarer und einheitlicher dort steht, was Sie machen und wo, desto leichter verbindet das System Ihren Betrieb mit der Frage des Kunden. Eine eigene „KI-Optimierung“ gibt es nicht. Es wirken dieselben Grundlagen wie bei der normalen Google-Suche.',
          'KI-Antworten ändern sich von Frage zu Frage. Deshalb kann niemand garantieren, dass ChatGPT genau Ihren Betrieb nennt. Was Ihre Chancen verbessert, lesen Sie ausführlich im Artikel „In ChatGPT gefunden werden“.',
        ],
        image: { src: '/ratgeber/kunden-gewinnen-als-handwerker/nur-wenige-betriebe-genannt.webp', alt: 'Beispielantwort eines KI-Assistenten auf die Frage nach einem Elektriker in Siegen: Nur zwei Betriebe werden genannt.', width: 1200, height: 900 },
      },
      {
        h: '4. Social Media: der Check vor dem Anruf',
        p: [
          'Auf Social Media sucht kaum jemand einen Handwerker, aber vor dem Anruf schauen viele dort nach. Der Kunde öffnet Instagram oder Facebook, um zu sehen, ob es den Betrieb noch gibt, wie seine Arbeiten aussehen und wer dort arbeitet. Liegt der letzte Beitrag drei Jahre zurück, macht das stutzig, auch wenn alles andere stimmt.',
          'Es reichen ein Profil mit denselben Kontaktdaten wie bei Google und regelmäßige Beiträge: Vorher-nachher-Fotos, Bilder von der Baustelle, kurze Antworten auf die Fragen, die Kunden am häufigsten stellen. Einfache Beiträge jede Woche bringen mehr als ein perfekter Beitrag im Monat.',
          'Aufträge bringt Social Media selten direkt. Meist bestätigt es eine Entscheidung, die der Kunde schon auf der Karte oder auf Empfehlung getroffen hat. Ob Instagram für Sie sinnvoll ist, klären wir im Artikel „Brauchen Handwerker Instagram?“.',
        ],
        image: { src: '/ratgeber/kunden-gewinnen-als-handwerker/aktives-und-verwaistes-profil.webp', alt: 'Zwei Instagram-Beispielprofile nebeneinander: ein verwaistes Profil ohne Beiträge und ein aktives Profil mit Fotos und Highlights.', width: 1200, height: 900 },
      },
      {
        h: '5. Reicht Mundpropaganda noch? Warum die vier Orte nur zusammen wirken',
        p: [
          'Mundpropaganda bringt weiterhin Kunden, aber fast jede Empfehlung wird heute online überprüft. Die Nachbarin empfiehlt, die Person gibt den Firmennamen bei Google ein, schaut sich Profil und Bewertungen an, wirft einen Blick auf die Website oder Instagram und ruft erst dann an. Es geht auch andersherum: erst die Karte, dann die Website und zum Schluss die Frage an ChatGPT, wen es empfiehlt.',
          'Auch technisch hängen die vier Orte zusammen. Google und KI-Assistenten beziehen ihre Angaben aus denselben Quellen: Profil, Website, Verzeichnisse, Bewertungen, Erwähnungen. Stimmen Name, Adresse und Telefonnummer überall überein, können die Systeme diesen Daten leichter vertrauen. Eine alte Nummer im Verzeichnis und eine neue auf der Website verunsichern Google und Kunden gleichermaßen.',
          'Mehr Kunden bringt Ihnen deshalb ein stimmiges Bild an allen vier Orten. Ist nur einer davon stark, geht der Kunde weiter und stolpert dort, wo über Sie nichts zu finden ist.',
        ],
      },
      {
        h: '6. Womit fange ich an?',
        p: [
          'Fangen Sie mit dem Google-Profil an: Es bringt am schnellsten Anrufe, und alles andere baut darauf auf. Brauchen Sie Google Maps, Website und Instagram gleichzeitig? Mit der Zeit ja, aber nicht alles am selben Tag. Eine sinnvolle Reihenfolge:',
        ],
        ordered: true,
        list: [
          'Google-Profil: Haupt- und Zusatzkategorien, Leistungen, Einsatzgebiet, Öffnungszeiten, Fotos Ihrer Arbeiten und ein Bewertungslink, den jeder Kunde nach dem Auftrag bekommt.',
          'Verzeichnisse: Name, Adresse und Telefonnummer stimmen in Gelbe Seiten, Das Örtliche, 11880 und den anderen Verzeichnissen überein, in denen Sie schon stehen.',
          'Website: eine eigene Seite für jede wichtige Leistung und Region. Darauf stützen sich sowohl die Google-Suche als auch KI-Antworten.',
          'Bewertungen: von echten Kunden, regelmäßig und mit Ihren Antworten.',
          'Social Media: als Schaufenster, wenn die ersten Schritte stehen und es etwas zu zeigen gibt.',
        ],
        after: [
          'Änderungen am Profil werden nach einigen Wochen sichtbar, Bewertungen und Sichtbarkeit in der KI-Suche wachsen über Monate. Platz eins auf der Karte oder eine Nennung in ChatGPT kann niemand versprechen, weder eine Agentur noch Google selbst. Gekaufte Bewertungen und Keywords im Firmennamen beschleunigen nichts. Belohnungen für Rezensionen verbietet Google ausdrücklich, und für unnötige Zusätze im Firmennamen kann das Profil gesperrt werden.',
        ],
      },
    ],
    faq: [
      { q: 'Reicht Mundpropaganda noch?', a: 'Empfehlungen funktionieren, aber danach sucht der Kunde den Betrieb fast immer bei Google. Ein leeres Profil oder eine veraltete Website lassen ihn dort oft abspringen, bevor er anruft.' },
      { q: 'Welche Handwerker nennt ChatGPT?', a: 'Meist wenige Unternehmen, über die Website, Google-Profil, Verzeichnisse und Bewertungen klar und einheitlich Auskunft geben. Die Antworten ändern sich von Anfrage zu Anfrage, einen garantierten Platz hat dort niemand.' },
      { q: 'Brauche ich Google Maps, Website und Instagram gleichzeitig?', a: 'Der Kunde schaut an allen drei Orten nach, also brauchen Sie mit der Zeit alle drei. Starten können Sie mit Google-Profil und Verzeichnissen, danach folgt die Website, Social Media kommt zuletzt.' },
      { q: 'Womit fange ich an?', a: 'Mit einem vollständigen Google-Profil und einheitlichen Kontaktdaten in allen Verzeichnissen, in denen Sie stehen. Das erreicht Kunden am schnellsten, und darauf bauen Website und Sichtbarkeit in KI-Antworten später auf.' },
    ],
    sources: [
      { ...SRC_GOOGLE_RANKING, stand: 'Dezember 2026' },
      { label: 'Google Blog Deutschland: Google Suche 101, das steckt hinter Übersicht mit KI', url: 'https://blog.google/intl/de-de/produkte/suchen-entdecken/google-suche-101-uebersicht-mit-ki/', stand: 'Dezember 2026' },
      { ...SRC_GOOGLE_REVIEWS, stand: 'Dezember 2026' },
      { ...SRC_GOOGLE_GUIDELINES, stand: 'Dezember 2026' },
    ],
    published: '2026-12-01',
    updated: '2026-12-01',
    terms: ['Lokale Sichtbarkeit', 'Google-Unternehmensprofil', 'KI-Suche & AI Overviews', 'NAP-Konsistenz'],
    serviceSlug: 'google-unternehmensprofil',
    serviceNote: 'Wir richten Ihr Google-Profil ein, wählen die Kategorien und bringen Ihre Einträge in Verzeichnissen in Ordnung.',
  },
  {
    slug: 'wie-funktioniert-lokales-seo',
    title: 'Wie funktioniert lokales SEO?',
    keyword: 'lokales SEO',
    teaser: 'Nach welchen Regeln Google lokale Ergebnisse zeigt, und woran Sie als Betrieb tatsächlich arbeiten können.',
    minutes: 3,
    kurz: 'Lokales SEO sorgt dafür, dass ein Betrieb bei Suchen mit Ortsbezug gefunden wird, etwa „Elektriker Siegen“. Google ordnet lokale Ergebnisse nach drei Faktoren: Relevanz, Entfernung und Bekanntheit. Die Entfernung können Sie nicht ändern. An Relevanz und Bekanntheit arbeiten Sie mit einem vollständigen Google-Unternehmensprofil, einheitlichen Firmendaten, echten Bewertungen und einer klaren Website.',
    intro: 'Wer in Siegen „Heizung reparieren“ sucht, sieht zuerst eine Karte mit drei Betrieben und erst darunter die normalen Websites. Für diese Karte gelten andere Regeln als für die gewöhnliche Websuche. Lokales SEO ist die Arbeit an genau diesen Regeln.',
    sections: [
      {
        h: 'Was unterscheidet lokale Suchmaschinenoptimierung von normaler SEO?',
        p: [
          'Bei einer normalen Suche ranken Seiten, bei einer lokalen Suche ranken Unternehmen. Google zeigt bei Suchen mit Ortsbezug oft zuerst eine Karte mit drei Einträgen, das Local Pack, und erst darunter die klassischen Ergebnisse. Diese drei Einträge sieht jeder, der sucht, als Erstes.',
          'Deshalb reicht eine gute Website allein nicht aus: Ohne gepflegtes Google-Unternehmensprofil fehlt der Eintrag, um den es in diesem Block geht.',
        ],
      },
      {
        h: 'Nach welchen Faktoren sortiert Google lokale Ergebnisse?',
        p: ['Google nennt selbst drei Faktoren:'],
        list: [
          'Relevanz: Passt Ihr Profil zu dem, was gesucht wird?',
          'Entfernung: Wie weit ist Ihr Betrieb von der suchenden Person oder vom gesuchten Ort entfernt?',
          'Bekanntheit: Wie bekannt ist Ihr Betrieb, etwa durch Bewertungen, Erwähnungen und Links?',
        ],
        after: [
          'Die Entfernung können Sie nicht beeinflussen. Deshalb sind Versprechen auf „Platz 1“ unseriös: Derselbe Betrieb aus Kreuztal steht für jemanden in Kreuztal weiter oben als für jemanden in Netphen. Einen besseren Platz kann man laut Google auch nicht kaufen.',
        ],
      },
      {
        h: 'Woran können Handwerker beim Local SEO selbst arbeiten?',
        p: ['An Relevanz und Bekanntheit, und zwar mit wenigen, gut bekannten Mitteln:'],
        list: [
          'Relevanz: die richtige Hauptkategorie im Profil, klar benannte Leistungen und eine Website, die dieselben Leistungen ausführlich erklärt.',
          'Bekanntheit: echte Bewertungen, einheitliche Angaben in Verzeichnissen und Erwähnungen außerhalb Ihrer eigenen Kanäle, etwa beim Verband oder in der Lokalzeitung.',
        ],
        after: [
          'Das klingt unspektakulär. Es ist aber oft der Grund, warum in einer Stadt dieselben Betriebe dauerhaft oben stehen: Bei ihnen kümmert sich jemand regelmäßig darum.',
        ],
      },
      {
        h: 'In welcher Reihenfolge geht man vor?',
        p: ['Zuerst das Google-Unternehmensprofil, dann die Firmendaten, dann die Website, dann die Bewertungen:'],
        ordered: true,
        list: [
          'Google-Unternehmensprofil vollständig ausfüllen: Es wirkt meist am schnellsten.',
          'Name, Adresse und Telefonnummer in den wichtigsten Verzeichnissen angleichen: Widersprüchliche Angaben bremsen alles andere.',
          'Website mit einer eigenen Seite je Leistung aufbauen.',
          'Einen festen Moment einführen, in dem Sie Kunden um eine Bewertung bitten.',
        ],
        after: [
          'Anzeigen kommen zuletzt. Sie sind nicht unwichtig, aber sie überbrücken nur die Zeit, bis die unbezahlte Sichtbarkeit gewachsen ist.',
        ],
      },
      {
        h: 'Wie lange dauert lokales SEO?',
        p: [
          'Pauschal lässt sich das nicht sagen. Änderungen am Profil und an Verzeichniseinträgen zeigen sich in der Regel früher als neue Website-Inhalte und Bewertungen, die sich erst aufbauen müssen.',
          'Wichtig ist, dass Sie messen: Aufrufe des Profils, Anrufe und Anfragen. Ohne diese Zahlen bleibt jede Einschätzung Gefühlssache.',
        ],
      },
    ],
    faq: [
      { q: 'Kann man Platz 1 bei Google garantieren?', a: 'Nein. Die Reihenfolge hängt auch davon ab, wo die suchende Person gerade ist. Seriös ist nur die Arbeit an Relevanz und Bekanntheit.' },
      { q: 'Brauche ich für lokales SEO eine Website?', a: 'Für den Einstieg reicht ein vollständiges Google-Unternehmensprofil. Eine Website stärkt die Relevanz, weil sie Ihre Leistungen ausführlich erklärt, und sie ist eine Quelle, auf die Google und KI-Assistenten zurückgreifen.' },
      { q: 'Kann ich lokales SEO selbst machen?', a: 'Ja. Profil, Firmendaten und Bewertungen kann jeder Betrieb selbst pflegen. Es kostet vor allem Zeit und Regelmäßigkeit.' },
    ],
    sources: [SRC_GOOGLE_RANKING],
    published: '2026-11-27',
    updated: '2026-11-27',
    terms: ['Local Pack', 'Google-Unternehmensprofil', 'NAP-Konsistenz', 'Suchintention'],
    serviceSlug: 'google-unternehmensprofil',
    serviceNote: 'Wir richten Ihr Profil ein, wählen die Kategorien und bringen Ihre Einträge in Ordnung.',
  },
  {
    slug: 'google-maps-ranking-verbessern',
    title: 'Google Maps Ranking verbessern: Wie kommt mein Betrieb nach oben?',
    keyword: 'Google Maps Ranking verbessern',
    teaser: 'Die Schritte, die bei Google Maps tatsächlich etwas bewegen, und die Abkürzungen, die Ihr Profil gefährden.',
    minutes: 3,
    kurz: 'Ihr Google Maps Ranking verbessern Sie in fünf Schritten: Profil vollständig ausfüllen, die passende Hauptkategorie wählen, regelmäßig echte Bewertungen sammeln, Firmendaten überall gleich halten und das Profil sichtbar pflegen. Einen Platz garantieren kann niemand, weil Google auch die Entfernung zur suchenden Person berücksichtigt. Gekaufte Bewertungen und erfundene Adressen gefährden das ganze Profil.',
    intro: 'Wer in Siegen „Dachdecker“ in Google Maps eingibt, sieht zuerst eine Handvoll Betriebe. Wer dort steht, bekommt Anrufe, ohne für einen einzigen Klick zu bezahlen. Wer sein Google Maps Ranking verbessern will, braucht keine Geheimtricks, sondern eine Liste, die konsequent abgearbeitet wird.',
    sections: [
      {
        h: 'Was muss im Google-Profil ausgefüllt sein?',
        p: ['Alles, was das Profil anbietet: Jedes leere Feld ist eine Information, die Google nicht hat und ein Kunde nicht sieht.'],
        list: [
          'Name, Adresse oder Servicegebiet, Telefonnummer',
          'Öffnungszeiten, auch an Feiertagen',
          'Leistungen mit kurzen Beschreibungen',
          'Beschreibung des Betriebs und Link zur Website',
          'Fotos aus dem Arbeitsalltag',
        ],
        after: ['Vollständigkeit ist der Schritt mit dem besten Verhältnis von Aufwand zu Wirkung.'],
      },
      {
        h: 'Welche Hauptkategorie ist die richtige?',
        p: [
          'Die Kategorie, die am genauesten beschreibt, was Sie hauptsächlich tun, nicht das breiteste denkbare Feld. Sie entscheidet mit darüber, bei welchen Suchen Ihr Profil überhaupt in Frage kommt.',
          'Weitere Tätigkeiten tragen Sie als Zusatzkategorien und als Leistungen ein. Ein Betrieb aus Olpe, der vor allem Bäder saniert und nebenbei Heizungen wartet, nimmt die Bad-Tätigkeit als Hauptkategorie und die Heizung als Zusatz.',
        ],
      },
      {
        h: 'Wie bekomme ich mehr Google-Bewertungen?',
        p: [
          'Mit einem festen Ablauf: ein fester Moment, in dem Sie fragen, ein kurzer Weg zur Abgabe und eine Antwort auf jede Bewertung, auch auf Kritik.',
          'Die Anzahl der Bewertungen gehört laut Google zu den Signalen für die Bekanntheit eines Betriebs. Es geht aber um echte Bewertungen mit konkreten Erfahrungen. Ein stetiger Strom frischer Rückmeldungen überzeugt Kunden mehr als ein sehr guter Durchschnitt von vor zwei Jahren.',
          'Wichtig: keine Gegenleistung für eine Bewertung, also kein Rabatt und kein Geschenk. Google entfernt solche Bewertungen.',
        ],
      },
      {
        h: 'Warum müssen Name, Adresse und Telefon überall gleich sein?',
        p: [
          'Weil Google Ihre Angaben aus vielen Quellen abgleicht, und Widersprüche Zweifel säen. Name, Adresse und Telefonnummer sollten auf Ihrer Website, im Profil und in den Verzeichnissen genau gleich geschrieben sein.',
          'Alte Einträge mit früherer Adresse oder alter Rufnummer sind erstaunlich oft der Grund, warum sich ein Profil trotz guter Pflege nicht bewegt.',
        ],
      },
      {
        h: 'Bringt es etwas, das Profil regelmäßig zu aktualisieren?',
        p: [
          'Ja: Ein gepflegtes Profil wirkt auf Kunden lebendig und hält Ihre Angaben aktuell. Neue Fotos, aktualisierte Leistungen, Öffnungszeiten an Feiertagen und beantwortete Fragen zeigen, dass der Betrieb arbeitet.',
        ],
      },
      {
        h: 'Was gefährdet mein Google-Profil?',
        p: ['Alles, was gegen die Google-Richtlinien verstößt. Das kann zur Sperrung führen, und dann ist nicht nur die Platzierung weg, sondern der ganze Eintrag:'],
        list: [
          'gekaufte oder erfundene Bewertungen',
          'Bewertungen gegen Rabatt oder Geschenk',
          'Zusätze im Firmennamen, die nicht zum echten Namen gehören, etwa „Elektriker Siegen günstig“',
          'Adressen, an denen Sie nicht arbeiten',
        ],
      },
    ],
    faq: [
      { q: 'Kann man Platz 1 bei Google Maps garantieren?', a: 'Nein. Google berücksichtigt auch die Entfernung zur suchenden Person, und einen besseren Platz kann man laut Google nicht kaufen.' },
      { q: 'Wie schnell kann ich bei Google Maps weiter oben erscheinen?', a: 'Das lässt sich nicht vorhersagen. Ein vollständiges Profil und bereinigte Einträge wirken meist früher als Bewertungen, die sich erst aufbauen müssen.' },
      { q: 'Darf ich Kunden um eine Bewertung bitten?', a: 'Ja. Nicht erlaubt ist, etwas dafür zu geben, zum Beispiel einen Rabatt oder ein Geschenk.' },
      { q: 'Darf ich Suchbegriffe in den Firmennamen schreiben?', a: 'Nein. Im Profil steht nur der Name, unter dem Ihr Betrieb tatsächlich auftritt. Zusätze können zur Sperrung führen.' },
    ],
    sources: [SRC_GOOGLE_RANKING, SRC_GOOGLE_GUIDELINES, SRC_GOOGLE_REVIEWS],
    published: '2026-11-27',
    updated: '2026-11-27',
    terms: ['Google-Unternehmensprofil', 'Local Pack', 'NAP-Konsistenz', 'Bewertungen'],
    serviceSlug: 'google-unternehmensprofil',
    serviceNote: 'Wir übernehmen Einrichtung, Kategorien, Bewertungsprozess und laufende Pflege.',
  },
  {
    slug: 'in-chatgpt-und-perplexity-gefunden-werden',
    title: 'In ChatGPT gefunden werden: Was braucht ein Betrieb dafür?',
    keyword: 'in ChatGPT gefunden werden',
    teaser: 'Was ChatGPT, Perplexity und die KI-Übersichten von Google brauchen, um Ihren Betrieb zu nennen, und warum es dafür keine getrennte Zauberformel gibt.',
    minutes: 3,
    kurz: 'Wer in ChatGPT gefunden werden will, braucht keine geheime KI-Optimierung. ChatGPT, Perplexity und die KI-Übersichten von Google nennen Betriebe, über die sie im Netz klare und übereinstimmende Angaben finden: eine verständliche Website, ein gepflegtes Google-Unternehmensprofil, einheitliche Firmendaten und echte Bewertungen. Eine Nennung garantieren kann niemand.',
    intro: 'Immer mehr Menschen stellen ihre Frage direkt einem KI-Assistenten, statt eine Ergebnisliste durchzusehen. Die Antwort nennt dann nur wenige Betriebe. Wer in ChatGPT gefunden werden will, muss deshalb verstehen, woher diese Antworten kommen.',
    sections: [
      {
        h: 'Wie entsteht eine KI-Antwort?',
        p: [
          'Bei aktuellen Fragen durchsuchen ChatGPT und Perplexity das Web, fassen gefundene Inhalte zusammen und nennen einige Quellen. Für Ihren Betrieb heißt das: Es zählt, was verlässlich über Sie im Netz steht, und ob es abrufbar ist.',
        ],
      },
      {
        h: 'Wie werde ich von ChatGPT empfohlen?',
        p: [
          'Mit klaren Aussagen darüber, was Sie tun, wo und für wen. Ein Sprachmodell kann nur wiedergeben, was eindeutig formuliert ist.',
          '„Ganzheitliche Lösungen für Ihren Erfolg“ hilft keiner KI. „Wir reparieren Gasheizungen in Siegen und im Umkreis von 30 Kilometern, Notdienst rund um die Uhr“ ist eine Aussage, die zitiert werden kann.',
          'Deshalb ist die Website die Grundlage: Sie ist der einzige Ort, an dem Sie selbst bestimmen, welche Informationen über Sie im Umlauf sind.',
        ],
      },
      {
        h: 'Kann die KI meine Website überhaupt lesen?',
        p: ['Nur wenn sie technisch erreichbar ist. Für KI-Assistenten unsichtbar sind zum Beispiel:'],
        list: [
          'Seiten, die für Suchmaschinen gesperrt sind',
          'Inhalte, die erst nach einem Klick oder einer Eingabe erscheinen',
          'Websites, die in der robots.txt die Crawler der KI-Anbieter aussperren, etwa OAI-SearchBot von OpenAI oder PerplexityBot',
        ],
        after: ['Ob Sie diese Crawler zulassen, ist eine bewusste Entscheidung. Treffen Sie sie, statt sie dem Zufall zu überlassen.'],
      },
      {
        h: 'Warum sind einheitliche Firmendaten für KI-Assistenten wichtig?',
        p: [
          'Weil KI-Systeme Quellen miteinander abgleichen. Steht Ihre Telefonnummer auf der Website, im Google-Profil und in Verzeichnissen unterschiedlich, sinkt die Wahrscheinlichkeit, dass eine Antwort Sie sicher nennt. Jede korrekte Erwähnung an anderer Stelle stärkt dagegen das Bild.',
        ],
      },
      {
        h: 'Braucht man für die KI-Suche eine eigene Optimierung?',
        p: [
          'Nein. Google schreibt selbst, dass es keine zusätzlichen Anforderungen gibt, um in den KI-Übersichten zu erscheinen. Es gelten die bekannten Grundlagen: nützliche Inhalte, saubere Technik, auffindbare Seiten und ein aktuelles Unternehmensprofil.',
          'Seriös ist deshalb nicht das Versprechen einer geheimen KI-Optimierung, sondern die Arbeit an diesen Grundlagen, plus der regelmäßige Blick darauf, wie KI-Assistenten Ihren Betrieb beschreiben.',
        ],
      },
      {
        h: 'Kann jemand garantieren, dass ChatGPT meinen Betrieb nennt?',
        p: [
          'Nein. Dieselbe Frage kann zu unterschiedlichen Antworten führen. Man kann die Wahrscheinlichkeit erhöhen und regelmäßig prüfen, was die Systeme über Sie sagen, mehr nicht.',
        ],
      },
    ],
    faq: [
      { q: 'Wie finde ich heraus, ob ChatGPT meinen Betrieb kennt?', a: 'Stellen Sie die Frage so, wie ein Kunde sie stellt, etwa „Welcher Elektriker in Siegen hat einen Notdienst?“, in einem neuen Chat. Wiederholen Sie das einmal im Monat und notieren Sie, wer genannt wird.' },
      { q: 'Wird ein Unternehmen bei Perplexity anders gefunden als bei ChatGPT?', a: 'Die Grundlagen sind dieselben: klare Inhalte, abrufbare Seiten und übereinstimmende Firmendaten. Beide Dienste durchsuchen das Web und nennen ihre Quellen.' },
      { q: 'Brauche ich eine eigene Agentur für KI-Suche?', a: 'Nicht unbedingt. Wer Website, Google-Profil und Firmendaten sauber pflegt, schafft die Grundlage für Google und für KI-Assistenten zugleich.' },
    ],
    sources: [
      { label: 'Google Search Central: KI-Funktionen und deine Website', url: 'https://developers.google.com/search/docs/appearance/ai-features?hl=de', stand: 'November 2026' },
      { label: 'OpenAI: Übersicht der Crawler (OAI-SearchBot, GPTBot, ChatGPT-User)', url: 'https://platform.openai.com/docs/bots', stand: 'November 2026' },
    ],
    published: '2026-11-27',
    updated: '2026-11-27',
    terms: ['KI-Suche & AI Overviews', 'GEO (Generative Engine Optimization)', 'Strukturierte Daten (Schema-Markup)', 'Lokale Verzeichnisse & Erwähnungen'],
    serviceSlug: 'ki-sichtbarkeit',
    serviceNote: 'Wir strukturieren Ihre Unternehmensdaten und beobachten, wie KI-Systeme Sie wiedergeben.',
  },
  {
    slug: 'brauchen-handwerker-instagram',
    title: 'Brauchen Handwerker Instagram?',
    keyword: 'Brauchen Handwerker Instagram',
    teaser: 'Instagram bringt selten von allein Aufträge, aber es entscheidet oft mit, ob jemand anruft. Wann sich ein Profil lohnt, welcher Kanal passt und was mindestens drin sein muss.',
    minutes: 5,
    kurz: 'Brauchen Handwerker Instagram? Nicht jeder Betrieb, aber viele profitieren davon. Instagram bringt selten den ersten Kontakt, doch Kunden prüfen dort vor dem Anruf, ob ein Betrieb aktiv ist und gute Arbeit zeigt. Es lohnt sich bei sichtbaren Arbeiten, bei Privatkunden und bei der Suche nach Azubis. Ein verlassenes Profil wirkt schlechter als gar keins.',
    intro: 'Brauchen Handwerker Instagram? Die ehrliche Antwort: nicht jeder Betrieb. Aber fast jeder wird dort angeschaut. Wer Sie bei Google gefunden hat, schaut oft noch kurz in Ihr Profil, bevor er anruft. Ein Profil, dessen letzter Beitrag zwei Jahre alt ist, wirkt wie ein Betrieb, der aufgegeben hat.',
    sections: [
      {
        h: 'Wofür ist Instagram für Handwerker wirklich da?',
        p: [
          'Für den zweiten Schritt: Der Kunde hat Sie gefunden und prüft jetzt, ob er Ihnen vertraut. Die meisten Aufträge beginnen mit einer Suche, etwa „Elektriker Siegen“ oder „Bad sanieren Kreuztal“, bei Google, in Google Maps oder in ChatGPT. Instagram ist selten der Ort, an dem jemand einen Betrieb zum ersten Mal entdeckt.',
          'Im Profil will der Kunde sehen, wer dahintersteht, ob der Betrieb gerade arbeitet und wie Ihre Arbeiten aussehen. Dazu kommt ein Grund, der mit Kunden nichts zu tun hat: Nachwuchs. Azubis und junge Fachkräfte schauen sich einen Betrieb oft auch in sozialen Netzwerken an.',
        ],
      },
      {
        h: 'Wann lohnt sich ein Instagram-Profil, und wann nicht?',
        p: [
          'Es lohnt sich, wenn Ihre Arbeit sichtbar ist, Sie Privatkunden haben oder Personal suchen. Bäder, Küchen, Dächer, Gärten, Fassaden, Malerarbeiten und Möbel zeigen sich in Vorher-nachher-Bildern am besten.',
          'Weniger wichtig ist Instagram, wenn Sie fast nur für Hausverwaltungen, Bauträger oder Industrie arbeiten. Dort entscheidet eher ein gepflegtes LinkedIn-Profil des Inhabers oder schlicht die Empfehlung.',
          'Und: Kein Profil ist besser als ein totes. Wer keine Zeit für regelmäßige Beiträge hat, pflegt lieber das Google-Unternehmensprofil mit aktuellen Fotos.',
        ],
      },
      {
        h: 'Instagram, Facebook, TikTok oder LinkedIn: Welcher Kanal passt?',
        p: ['Der Kanal, auf dem Ihre Kunden sind, und zwar einer als Hauptkanal. Ein gepflegter Kanal bringt mehr als vier halb gepflegte.'],
        list: [
          'Instagram: Privatkunden und Arbeiten, die man gut zeigen kann.',
          'Facebook: eher ältere Hausbesitzer und lokale Gruppen im Ort. Beiträge lassen sich aus Instagram automatisch mitveröffentlichen.',
          'TikTok und kurze Videos: vor allem für die Suche nach Azubis.',
          'LinkedIn: wenn Ihre Auftraggeber selbst Unternehmen sind.',
        ],
      },
      {
        h: 'Was muss in ein Instagram-Profil für Handwerker?',
        p: ['Mindestens diese fünf Dinge:'],
        list: [
          'Eine klare Kopfzeile: wer, was, wo. Zum Beispiel „Sanitär & Heizung · Bad komplett aus einer Hand · Siegen und 30 km Umkreis“.',
          'Ein Knopf zum Anrufen und ein Link zur Website oder zum Google-Profil.',
          'Ein Link zum Impressum Ihrer Website in der Profilbeschreibung: Die Impressumspflicht gilt auch für geschäftliche Profile in sozialen Netzwerken.',
          'Dieselben Angaben wie überall: Name, Adresse und Telefonnummer genau so geschrieben wie im Google-Profil und auf der Website.',
          'Hervorgehobene Stories (Highlights) für das, was Kunden zuerst wissen wollen: Leistungen, Referenzen, Team, Kontakt.',
        ],
      },
      {
        h: 'Was kann ich posten, ohne Influencer zu werden?',
        p: [
          'Das, was ohnehin bei der Arbeit entsteht. Niemand erwartet, dass Sie tanzen.',
        ],
        list: [
          'Vorher und nachher',
          'Ein kurzer Blick in die Baustelle',
          'Ein Detail, das nur Fachleute sehen, mit einer Erklärung dazu',
          'Das Team bei der Arbeit',
          'Antworten auf Fragen, die Kunden immer wieder stellen, etwa „Lohnt sich eine Wärmepumpe im Altbau?“',
        ],
        after: [
          'Wenn Sie nicht vor die Kamera möchten, zeigen Sie Hände, Werkzeug und Ergebnisse. Gesichter schaffen mehr Vertrauen, Pflicht sind sie nicht.',
          'Rechtlich wichtig: Fotos aus der Wohnung eines Kunden und Bilder von Mitarbeitern nur mit deren Einwilligung veröffentlichen, am besten kurz schriftlich festhalten. Hausnummern, Kennzeichen und persönliche Gegenstände nicht zeigen.',
        ],
      },
      {
        h: 'Wie oft sollte ich als Handwerker posten?',
        p: [
          'Unsere Empfehlung: drei Beiträge pro Woche und kurze Stories an Arbeitstagen. Wichtiger als die Menge ist, dass es nicht abreißt.',
          'Der eigentliche Aufwand ist nicht das Fotografieren, das dauert auf der Baustelle zwei Minuten, sondern Planen, Texten und Veröffentlichen. Genau diesen Teil geben viele Betriebe ab: Das Team schickt Fotos in einen Chat, jemand anderes macht daraus Beiträge und legt einmal im Monat den Plan zur Freigabe vor.',
        ],
      },
      {
        h: 'Hilft Instagram bei Google und in der KI-Suche?',
        p: [
          'Ja, als Ergänzung. Seit Juli 2025 können öffentliche Beiträge professioneller Instagram-Konten in Suchmaschinen wie Google erscheinen. Ihr Profil ist außerdem eine weitere Quelle, die bestätigt, dass es Ihren Betrieb gibt und dass er aktiv ist.',
          'Die besten Fotos gehören zusätzlich ins Google-Unternehmensprofil, denn dort sehen sie die Menschen, die gerade nach einem Betrieb wie Ihrem suchen. Die Reihenfolge bleibt: zuerst ein vollständiges Google-Profil und echte Bewertungen, dann eine Website, die Ihre Leistungen erklärt, und Instagram als Schaufenster.',
        ],
      },
    ],
    faq: [
      { q: 'Braucht ein Instagram-Profil für Handwerker ein Impressum?', a: 'Ja, wenn es geschäftlich genutzt wird. Ein gut sichtbarer Link auf das Impressum Ihrer Website in der Profilbeschreibung ist üblich.' },
      { q: 'Darf ich Fotos von Kunden und Mitarbeitern zeigen?', a: 'Nur mit Einwilligung der abgebildeten Personen, am besten schriftlich. Bei Fotos aus Kundenwohnungen fragen Sie vorher, auch wenn niemand zu sehen ist.' },
      { q: 'Reicht Facebook statt Instagram?', a: 'Wenn Ihre Kunden eher ältere Hausbesitzer sind, ja. Für Privatkunden mit sichtbaren Arbeiten und für die Suche nach Azubis ist Instagram meist die bessere Wahl.' },
      { q: 'Was soll ich als Handwerker auf Instagram posten?', a: 'Vorher-nachher-Bilder, Einblicke in die Baustelle, das Team bei der Arbeit und Antworten auf typische Kundenfragen.' },
    ],
    sources: [
      { label: '§ 5 Digitale-Dienste-Gesetz (DDG): Allgemeine Informationspflichten', url: 'https://www.gesetze-im-internet.de/ddg/__5.html', stand: 'November 2026' },
      { label: '§ 22 Kunsturhebergesetz (KUG): Recht am eigenen Bild', url: 'https://www.gesetze-im-internet.de/kunsturhg/__22.html', stand: 'November 2026' },
      { label: 'netzwelt.de: Instagram-Inhalte professioneller Konten in Suchmaschinen ab 10. Juli 2025', url: 'https://www.netzwelt.de/news/242994-instagram-aenderung-107-zwischen-datenschutz-reichweite-entscheiden-muss.html', stand: 'November 2026' },
    ],
    published: '2026-11-27',
    updated: '2026-11-27',
    terms: ['Google-Unternehmensprofil', 'NAP-Konsistenz', 'Bewertungen', 'Lokale Sichtbarkeit'],
    serviceSlug: 'social-media',
    serviceNote: 'Wir betreuen Ihren Hauptkanal: Profil einrichten, Plan zur Freigabe, Beiträge und Stories aus Ihren Fotos. 199 € netto im Monat, auch ohne Website.',
  },
]

type Crumb = { label: string; href?: string }

/** Brotkrümel überall an derselben Stelle: eigener Streifen direkt unter der Kopfzeile, 20 px Abstand
 *  (die Kopfzeile liegt auf Unterseiten absolut über der Seite → Abstand oben in home.css, .rx-page-crumbs),
 *  links bündig mit Logo und Inhalt (SHELL). Danach folgt der Seitenkopf der jeweiligen Seite. */
function PageCrumbs({ items }: { items: Crumb[] }) {
  return (
    <div className="rx-page-crumbs" style={{ position: 'relative', zIndex: 2, paddingInline: 'var(--rx-edge)', backgroundColor: 'var(--bone)' }}>
      <div style={SHELL}><Breadcrumbs items={items} tone="light" flush /></div>
    </div>
  )
}
/** Oberer Innenabstand eines Seitenkopfs, wenn darüber PageCrumbs stehen. */
const AFTER_CRUMBS = 'clamp(32px, 4vw, 56px)'

function Breadcrumbs({ items, tone = 'dark', flush = false }: { items: Crumb[]; tone?: 'dark' | 'light'; flush?: boolean }) {
  const dim = tone === 'dark' || tone === 'light' ? 'var(--muted)' : 'var(--muted)'
  const current = 'var(--ink)'
  const origin = siteOrigin()
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: it.label,
      ...(it.href ? { item: origin + it.href } : {}),
    })),
  }
  return (
    <nav aria-label="Breadcrumb" style={{ marginBottom: flush ? 0 : 22 }}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <ol style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 9, listStyle: 'none', margin: 0, padding: 0 }}>
        {items.map((it, i) => (
          <li key={it.label} style={{ display: 'flex', alignItems: 'center', gap: 9, fontSize: 13.5, fontWeight: 600 }}>
            {it.href
              ? <a href={it.href} className="ul" style={{ color: dim }}>{it.label}</a>
              : <span aria-current="page" style={{ color: current }}>{it.label}</span>}
            {i < items.length - 1 && <span aria-hidden style={{ color: dim, opacity: 0.55 }}>/</span>}
          </li>
        ))}
      </ol>
    </nav>
  )
}

const SITE_NAME = 'OrtsFuchs'

function JsonLd({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }} />
}

// Seitentitel, Description, Canonical und Social-Tags pro Route —
// index.html ist statisch und liefert sonst überall dieselben Angaben.
/** Suchergebnis-Titel der Leistungsseiten (die H1 bleibt die lange Marketing-Überschrift; Titel ≤ 60 Zeichen). */
const SERVICE_SEO_TITLE: Record<string, string> = {
  'ki-sichtbarkeit': 'KI-Suche: in ChatGPT & Co. empfohlen werden',
  'website-google-suche': 'Website & Google Search für lokale Betriebe',
}

/** Meta-Description auf ~155 Zeichen kürzen (Google schneidet sonst selbst ab), an einer Wortgrenze. */
function clipDescription(s: string, max = 158): string {
  if (s.length <= max) return s
  const cut = s.slice(0, max - 1)
  return cut.slice(0, cut.lastIndexOf(' ')).replace(/[\s,.;:–—-]+$/, '') + '…'
}

function usePageMeta(title: string, rawDescription: string, ogType: 'website' | 'article' = 'website') {
  const description = clipDescription(rawDescription)
  if (isServer) ssr.meta = { title, description, ogType }
  useEffect(() => {
    document.documentElement.lang = 'de'
    document.title = title

    const url = window.location.origin + window.location.pathname

    const upsertMeta = (attr: 'name' | 'property', key: string, content: string) => {
      let tag = document.head.querySelector(`meta[${attr}="${key}"]`)
      if (!tag) {
        tag = document.createElement('meta')
        tag.setAttribute(attr, key)
        document.head.appendChild(tag)
      }
      tag.setAttribute('content', content)
    }

    upsertMeta('name', 'description', description)
    upsertMeta('property', 'og:title', title)
    upsertMeta('property', 'og:description', description)
    upsertMeta('property', 'og:type', ogType)
    upsertMeta('property', 'og:url', url)
    upsertMeta('property', 'og:site_name', SITE_NAME)
    upsertMeta('property', 'og:locale', 'de_DE')
    upsertMeta('name', 'twitter:card', 'summary_large_image')
    upsertMeta('name', 'twitter:title', title)
    upsertMeta('name', 'twitter:description', description)

    let canonical = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null
    if (!canonical) {
      canonical = document.createElement('link')
      canonical.rel = 'canonical'
      document.head.appendChild(canonical)
    }
    canonical.href = url
  }, [title, description, ogType])
}

function ContentCTA() {
  return (
    <section style={{ backgroundColor: 'var(--bone)', padding: 'clamp(24px, 3vw, 40px) var(--rx-edge) clamp(56px, 7vw, 96px)' }}>
      <div className="d-panel on-brand" style={{ ...SHELL, backgroundColor: 'var(--electric)', color: '#fff', padding: 'clamp(40px, 5vw, 72px) clamp(20px, 4.8vw, 72px)' }}>
        <RingsBackdrop size={760} color="rgba(255,255,255,0.14)" style={{ right: -180, top: -260 }} />
        <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 32, flexWrap: 'wrap' }}>
          <div style={{ maxWidth: 620 }}>
            <p className="kick" style={{ color: '#D9D6D0', marginBottom: 14 }}>Kostenloser Sichtbarkeits-Check</p>
            <h2 className="display" style={{ fontSize: 'clamp(26px, 3.2vw, 42px)', margin: '0 0 12px' }}>
              Wie steht Ihr Unternehmen <em>heute da?</em>
            </h2>
            <p style={{ fontSize: 16.5, lineHeight: 1.65, color: '#E4E1DB', margin: 0 }}>
              Wir prüfen kostenlos Ihre Sichtbarkeit bei Google Maps, in der Google-Suche und in der KI-Suche, und sagen Ihnen, was zuerst zu tun ist.
            </p>
          </div>
          <a href="/#audit-quiz" className="btn btn-lg btn-on-brand" style={{ flexShrink: 0 }}>
            Kostenlosen Sichtbarkeits-Check starten <span className="arw">→</span>
          </a>
        </div>
      </div>
    </section>
  )
}

function ContentHero({ kicker, title, sub, meta, crumbs }: { kicker: string; title: React.ReactNode; sub: string; meta?: string; crumbs?: Crumb[] }) {
  return (
    <>
    {crumbs && <PageCrumbs items={crumbs} />}
    <section style={{ backgroundColor: 'var(--bone)', color: 'var(--ink)', padding: `${crumbs ? AFTER_CRUMBS : 'clamp(140px, 16vh, 190px)'} var(--rx-edge) clamp(64px, 7vw, 104px)`, position: 'relative', overflow: 'hidden' }}>
      <MapBackdrop fade="left" shift={120} pins={false} />
      <div style={{ ...SHELL, position: 'relative' }}>
        <p className="kick" style={{ marginBottom: 18 }}>{kicker}</p>
        <h1 className="display h-lg" style={{ marginBottom: 22, maxWidth: 900 }}>{accent(title)}</h1>
        <p className="lead" style={{ color: 'var(--muted)', maxWidth: 660, margin: 0 }}>{sub}</p>
        {meta && <p style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--muted)', margin: '20px 0 0', letterSpacing: '0.02em' }}>{meta}</p>}
      </div>
    </section>
    </>
  )
}

function RatgeberIndex() {
  usePageMeta(
    'Ratgeber: lokale Sichtbarkeit verständlich erklärt | OrtsFuchs',
    'Wie lokales SEO funktioniert, wie Sie bei Google Maps nach oben kommen und wie Ihr Unternehmen in ChatGPT und Perplexity gefunden wird.',
  )
  return (
    <>
      <Nav />
      <main id="inhalt">
      <ContentHero
        crumbs={[{ label: 'Start', href: '/' }, { label: 'Ratgeber' }]}
        kicker="RATGEBER"
        title={<>Lokale Sichtbarkeit, <span className="serif italic-serif">ohne Fachchinesisch</span></>}
        sub="Die Fragen, die uns Inhaberinnen und Inhaber am häufigsten stellen, ausführlich beantwortet, ohne Versprechen, die niemand halten kann."
      />
      <section style={{ backgroundColor: 'var(--bone)', padding: 'clamp(24px, 4vw, 56px) var(--rx-edge) clamp(56px, 6vw, 88px)' }}>
        <div style={{ ...SHELL, display: 'flex', flexDirection: 'column', gap: 16 }}>
          {ratgeberArticles.map(a => (
            <a key={a.slug} href={`/ratgeber/${a.slug}`} className="d-card d-lift" style={{
              display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: 'clamp(14px, 2vw, 40px)', alignItems: 'center',
              padding: 'clamp(24px, 3vw, 40px)',
              textDecoration: 'none', color: 'inherit',
            }}>
              <div style={{ display: 'flex', gap: 18, alignItems: 'flex-start' }}>
                <IconTile kind={channelKindOf(a.serviceSlug)} />
                <div>
                <span className="kick" style={{ fontSize: 12 }}>{a.minutes} Min. Lesezeit</span>
                <h2 className="display" style={{ fontSize: 'clamp(21px, 2.1vw, 28px)', lineHeight: 1.2, margin: '10px 0 0' }}>{a.title}</h2>
                </div>
              </div>
              <div>
                <p style={{ fontSize: 15.5, lineHeight: 1.7, color: 'var(--muted)', margin: '0 0 14px' }}>{a.teaser}</p>
                <span className="d-link" style={{ fontSize: 14.5 }}>Artikel lesen <span className="arw">→</span></span>
              </div>
            </a>
          ))}
          <p style={{ fontSize: 15.5, color: 'var(--muted)', marginTop: 18 }}>
            Begriffe kurz nachschlagen? <a href="/glossar" className="d-link">Zum Glossar <span className="arw">→</span></a>
          </p>
        </div>
      </section>
      <ContentCTA />
      </main>
      <Footer />
    </>
  )
}

/** Inhaltsverzeichnis rechts neben dem Artikel: klebt beim Scrollen und markiert den Abschnitt, in dem man gerade liest. */
function RatgeberToc({ items }: { items: { id: string; label: string }[] }) {
  const [active, setActive] = useState(items[0]?.id ?? '')
  useEffect(() => {
    const onScroll = () => {
      let current = items[0]?.id ?? ''
      for (const it of items) {
        const el = document.getElementById(it.id)
        if (el && el.getBoundingClientRect().top <= 140) current = it.id
      }
      setActive(current)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll) }
  }, [items.map(i => i.id).join('|')])
  return (
    <nav className="rg-toc" aria-label="Inhalt des Artikels">
      <p className="kick" style={{ fontSize: 12, margin: '0 0 14px' }}>Inhalt</p>
      <ol style={{ listStyle: 'none', margin: 0, padding: 0, borderLeft: '1px solid var(--line)' }}>
        {items.map(it => {
          const on = it.id === active
          return (
            <li key={it.id}>
              <a href={`#${it.id}`} aria-current={on ? 'true' : undefined} style={{
                display: 'block', padding: '8px 0 8px 16px', marginLeft: -1,
                borderLeft: `2px solid ${on ? 'var(--electric)' : 'transparent'}`,
                fontSize: 13.5, lineHeight: 1.45, textDecoration: 'none',
                color: on ? 'var(--ink)' : 'var(--muted)', fontWeight: on ? 600 : 500,
                transition: 'color .2s, border-color .2s',
              }}>{it.label}</a>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

/** Ratgeber-Text mit Links im Format [Text](/pfad) oder [Text](https://…). */
function RatgeberText({ t }: { t: string }) {
  const parts = t.split(/(\[[^\]]+\]\([^)\s]+\))/g)
  return <>{parts.map((part, i) => {
    const m = part.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/)
    if (!m) return part
    const ext = /^https?:/.test(m[2])
    return <a key={i} href={m[2]} className="ul" style={{ color: 'var(--electric)' }} {...(ext ? { target: '_blank', rel: 'noopener' } : {})}>{m[1]}</a>
  })}</>
}

/** Für JSON-LD: Links zu reinem Text. */
const ratgeberPlain = (t: string) => t.replace(/\[([^\]]+)\]\([^)\s]+\)/g, '$1')

function RatgeberTable({ table }: { table: { head: string[]; rows: string[][] } }) {
  return (
    <div style={{ overflowX: 'auto', margin: '4px 0 18px', border: '1px solid var(--line)', borderRadius: 14 }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14.5, lineHeight: 1.6 }}>
        <thead>
          <tr>{table.head.map(h => <th key={h} style={{ textAlign: 'left', padding: '12px 14px', fontWeight: 600, color: 'var(--ink)', borderBottom: '1px solid var(--line)', whiteSpace: 'nowrap' }}>{h}</th>)}</tr>
        </thead>
        <tbody>
          {table.rows.map((r, ri) => (
            <tr key={ri}>{r.map((c, ci) => <td key={ci} style={{ padding: '12px 14px', verticalAlign: 'top', color: ci === 0 ? 'var(--ink)' : 'var(--muted)', borderTop: ri ? '1px solid var(--line)' : undefined }}><RatgeberText t={c} /></td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function RatgeberFigure({ img }: { img: RatgeberImage }) {
  return (
    <figure style={{ margin: '6px 0 clamp(30px, 4vw, 48px)' }}>
      <img src={img.src} alt={img.alt} width={img.width} height={img.height} loading="lazy" decoding="async"
        style={{ display: 'block', width: '100%', height: 'auto', borderRadius: 18, border: '1px solid var(--line)' }} />
    </figure>
  )
}

/** 2026-11-27 → 27.11.2026 */
function formatDateDE(iso: string) {
  const [y, m, d] = iso.split('-')
  return `${d}.${m}.${y}`
}

function RatgeberArticlePage({ slug }: { slug: string }) {
  const a = ratgeberArticles.find(x => x.slug === slug)
  usePageMeta(
    a ? `${a.metaTitle ?? a.title} | OrtsFuchs` : 'Artikel nicht gefunden | OrtsFuchs',
    a ? (a.metaDescription ?? a.teaser) : 'Dieser Ratgeber-Artikel existiert nicht.',
    'article',
  )
  if (!a) {
    return (
      <>
        <Nav />
        <main id="inhalt" style={{ padding: '180px var(--rx-edge) 120px' }}>
          <div style={{ ...SHELL }}>
            <h1 className="display" style={{ fontSize: 30, marginBottom: 14 }}>{accent('Artikel nicht gefunden')}</h1>
            <a href="/ratgeber" className="ul" style={{ color: 'var(--electric)', fontWeight: 600 }}>← Zurück zum Ratgeber</a>
          </div>
        </main>
        <Footer />
      </>
    )
  }

  const service = modules.find(m => m.slug === a.serviceSlug)
  const terms = glossarEntries.filter(g => a.terms.includes(g.term))
  const others = ratgeberArticles.filter(x => x.slug !== a.slug)

  return (
    <>
      <style>{glossarCSS}</style>
      <Nav />
      <main id="inhalt">
      <article>
      <JsonLd data={{
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: a.title,
        description: a.teaser,
        inLanguage: 'de',
        image: siteOrigin() + (a.introImage?.src ?? '/og-image.png'),
        keywords: a.keyword,
        datePublished: a.published,
        dateModified: a.updated,
        author: RATGEBER_AUTHOR.name
          ? { '@type': 'Person', name: RATGEBER_AUTHOR.name, ...(RATGEBER_AUTHOR.linkedin ? { url: RATGEBER_AUTHOR.linkedin, sameAs: [RATGEBER_AUTHOR.linkedin] } : {}) }
          : { '@type': 'Organization', '@id': siteOrigin() + '/#organization', name: SITE_NAME },
        publisher: { '@type': 'Organization', '@id': siteOrigin() + '/#organization', name: SITE_NAME, logo: { '@type': 'ImageObject', url: siteOrigin() + '/icon-512.png' } },
        mainEntityOfPage: siteOrigin() + '/ratgeber/' + a.slug,
        citation: a.sources.map(src => src.url),
      }} />
      {a.faq.length > 0 && (
        <JsonLd data={{
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: a.faq.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: ratgeberPlain(f.a) } })),
        }} />
      )}
      <ContentHero
        crumbs={[{ label: 'Start', href: '/' }, { label: 'Ratgeber', href: '/ratgeber' }, { label: a.title }]}
        kicker="RATGEBER"
        title={a.title}
        sub={a.teaser}
        meta={`${a.minutes} Minuten Lesezeit · Aktualisiert am ${formatDateDE(a.updated)}`}
      />

      <section style={{ backgroundColor: 'var(--paper)', padding: 'clamp(56px, 7vw, 90px) var(--rx-edge)' }}>
        <div className="rg-layout" style={{ ...SHELL }}><div style={{ minWidth: 0 }}>
          <aside aria-label="Kurz gesagt" style={{ borderLeft: '3px solid var(--electric)', backgroundColor: 'var(--bone)', padding: 'clamp(18px, 2.4vw, 28px) clamp(18px, 2.6vw, 32px)', margin: '0 0 clamp(30px, 3.6vw, 44px)' }}>
            <p className="kick" style={{ fontSize: 12, margin: '0 0 10px' }}>Kurz gesagt</p>
            <p style={{ fontSize: 17, lineHeight: 1.7, color: 'var(--ink)', margin: 0 }}>{a.kurz}</p>
          </aside>
          <p className="lead" style={{ color: 'var(--ink)', margin: '0 0 clamp(34px, 4vw, 52px)' }}>{a.intro}</p>
          {a.introImage && <RatgeberFigure img={a.introImage} />}
          {a.sections.map((sec, si) => {
            const List = sec.ordered ? 'ol' : 'ul'
            return (
              <section key={sec.h} id={`abschnitt-${si + 1}`} style={{ marginBottom: 'clamp(30px, 4vw, 48px)', scrollMarginTop: 110 }}>
                <h2 className="display" style={{ fontSize: 'clamp(20px, 2vw, 27px)', lineHeight: 1.22, margin: '0 0 14px' }}>{sec.h}</h2>
                {sec.p.map((t, i) => (
                  <p key={i} style={{ fontSize: 15.5, lineHeight: 1.85, color: i === 0 ? 'var(--ink)' : 'var(--muted)', margin: '0 0 14px' }}><RatgeberText t={t} /></p>
                ))}
                {sec.table && <RatgeberTable table={sec.table} />}
                {sec.list && (
                  <List style={{ fontSize: 15.5, lineHeight: 1.75, color: 'var(--muted)', margin: '0 0 14px', paddingLeft: 22, listStyle: sec.ordered ? 'decimal' : 'disc' }}>
                    {sec.list.map(li => <li key={li} style={{ marginBottom: 8 }}><RatgeberText t={li} /></li>)}
                  </List>
                )}
                {sec.after?.map((t, i) => (
                  <p key={i} style={{ fontSize: 15.5, lineHeight: 1.85, color: 'var(--muted)', margin: '0 0 14px' }}><RatgeberText t={t} /></p>
                ))}
                {sec.image && <div style={{ marginTop: 22 }}><RatgeberFigure img={sec.image} /></div>}
              </section>
            )
          })}

          {a.faq.length > 0 && (
            <section id="fragen" className="gl-faq" aria-labelledby="ratgeber-faq" style={{ scrollMarginTop: 110, marginTop: 'clamp(10px, 2vw, 20px)', marginBottom: 'clamp(30px, 4vw, 48px)' }}>
              <h2 id="ratgeber-faq" className="display" style={{ fontSize: 'clamp(20px, 2vw, 27px)', lineHeight: 1.22, margin: '0 0 14px' }}>Häufige Fragen</h2>
              <div style={{ borderTop: '1px solid var(--line)' }}>
                {a.faq.map(f => (
                  <details key={f.q} style={{ borderBottom: '1px solid var(--line)' }}>
                    <summary style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, padding: '18px 0' }}>
                      <h3 className="display" style={{ fontSize: 16.5, lineHeight: 1.4, margin: 0 }}>{f.q}</h3>
                      <span className="gl-plus" aria-hidden style={{ fontSize: 22, lineHeight: 1, color: 'var(--electric)', flexShrink: 0 }}>+</span>
                    </summary>
                    <p style={{ fontSize: 15, lineHeight: 1.8, color: 'var(--muted)', margin: '0 0 20px', maxWidth: 680 }}><RatgeberText t={f.a} /></p>
                  </details>
                ))}
              </div>
            </section>
          )}

          <div style={{ borderTop: '1px solid var(--line)', paddingTop: 22, fontSize: 14, lineHeight: 1.75, color: 'var(--muted)' }}>
            <p style={{ margin: '0 0 12px' }}>
              {RATGEBER_AUTHOR.name
                ? <>Von {RATGEBER_AUTHOR.linkedin ? <a href={RATGEBER_AUTHOR.linkedin} className="ul" rel="author noopener" target="_blank" style={{ color: 'var(--ink)', fontWeight: 600 }}>{RATGEBER_AUTHOR.name}</a> : <strong style={{ color: 'var(--ink)' }}>{RATGEBER_AUTHOR.name}</strong>}{RATGEBER_AUTHOR.role ? `, ${RATGEBER_AUTHOR.role}` : ''}</>
                : <>Von der <strong style={{ color: 'var(--ink)' }}>Redaktion {SITE_NAME}</strong></>}
              {' · '}Veröffentlicht am {formatDateDE(a.published)}{a.updated !== a.published ? ` · Aktualisiert am ${formatDateDE(a.updated)}` : ''}
            </p>
            {a.sources.length > 0 && (
              <>
                <p style={{ margin: '0 0 6px', fontWeight: 600, color: 'var(--ink)' }}>Quellen</p>
                <ul style={{ margin: 0, paddingLeft: 20, listStyle: 'disc' }}>
                  {a.sources.map(src => (
                    <li key={src.url}><a href={src.url} className="ul" target="_blank" rel="noopener" style={{ color: 'inherit' }}>{src.label}</a> (Stand: {src.stand})</li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </div>
        <RatgeberToc items={[
          ...a.sections.map((sec, si) => ({ id: `abschnitt-${si + 1}`, label: sec.h })),
          ...(a.faq.length ? [{ id: 'fragen', label: 'Häufige Fragen' }] : []),
        ]} />
        </div>
      </section>

      {/* Glossar → Begriffe aus dem Artikel */}
      <section style={{ backgroundColor: 'var(--bone)', padding: 'clamp(50px, 6vw, 80px) var(--rx-edge)' }}>
        <div style={{ ...SHELL }}><div style={{ maxWidth: 760 }}>
          <Kicker>Begriffe aus diesem Artikel</Kicker>
          <div style={{ marginTop: 22, borderTop: '1px solid var(--line)' }}>
            {terms.map(t => (
              <a key={t.term} href={`/glossar/${t.slug}`} style={{
                display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16,
                padding: '16px 0', borderBottom: '1px solid var(--line)', textDecoration: 'none', color: 'inherit',
              }}>
                <span className="display" style={{ fontSize: 16 }}>{t.term}</span>
                <span style={{ fontSize: 14, lineHeight: 1.7, color: 'var(--muted)' }}>{t.short}</span>
              </a>
            ))}
          </div>
        </div></div>
      </section>

      {/* Ratgeber → Leistung */}
      {service && (
        <section style={{ backgroundColor: 'var(--paper)', padding: 'clamp(50px, 6vw, 80px) var(--rx-edge)' }}>
          <div style={{ ...SHELL }}><div style={{ maxWidth: 760 }}>
            <Kicker>Passende Leistung</Kicker>
            <div className="d-card" style={{ marginTop: 22, padding: 'clamp(24px, 3vw, 36px)' }}>
              <div style={{ marginBottom: 16 }}><IconTile kind={channelKindOf(service.slug)} /></div>
              <h2 className="display" style={{ fontSize: 'clamp(20px, 2vw, 28px)', margin: '0 0 10px' }}>{service.label}</h2>
              <p style={{ fontSize: 15, lineHeight: 1.8, color: 'var(--muted)', margin: '0 0 22px' }}>{a.serviceNote}</p>
              <a href={`/leistungen/${service.slug}`} className="btn btn-md btn-electric">Zur Leistungsseite <span className="arw">→</span></a>
            </div>
            <div style={{ marginTop: 'clamp(34px, 4vw, 52px)' }}>
              <Kicker>Weiterlesen</Kicker>
              <div style={{ marginTop: 18 }}>
                {others.map(o => (
                  <a key={o.slug} href={`/ratgeber/${o.slug}`} className="ul" style={{ display: 'block', width: 'fit-content', fontSize: 15, fontWeight: 600, color: 'var(--ink)', marginBottom: 10 }}>
                    {o.title} →
                  </a>
                ))}
              </div>
            </div>
          </div></div>
        </section>
      )}

      </article>
      {RATGEBER_CHECK_CTA && <ContentCTA />}
      </main>
      <Footer />
    </>
  )
}

const GLOSSAR_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')
const glossarLetter = (term: string) => {
  const c = term.charAt(0).toUpperCase()
  return ({ 'Ä': 'A', 'Ö': 'O', 'Ü': 'U' } as Record<string, string>)[c] ?? c
}
const glossarOrigin = () => siteOrigin()

const glossarCSS = `
.gl-az a{transition:background-color .2s,color .2s,border-color .2s}
.gl-az a:hover{background:var(--electric);color:#fff;border-color:var(--electric)}
.gl-term{transition:color .2s}
.gl-term:hover{color:var(--electric)}
.gl-term .arw{transition:transform .25s}
.gl-term:hover .arw{transform:translateX(4px)}
.gl-search:focus{outline:none;border-color:var(--electric)}
.gl-faq summary{list-style:none;cursor:pointer}
.gl-faq summary::-webkit-details-marker{display:none}
.gl-faq .gl-plus{transition:transform .25s}
.gl-faq details[open] .gl-plus{transform:rotate(45deg)}
.gl-card{transition:border-color .2s,transform .25s}
.gl-card:hover{border-color:#E4E1DB;transform:translateY(-3px);box-shadow:0 28px 70px rgba(16,17,20,.10)}
@media (min-width: 900px){.gl-aside{position:sticky;top:110px}}
.rg-layout{display:grid;grid-template-columns:minmax(0,760px) 260px;justify-content:space-between;gap:clamp(40px,6vw,96px);align-items:start}
.rg-toc{position:sticky;top:110px;max-height:calc(100vh - 140px);overflow:auto}
@media (max-width: 1023px){.rg-layout{grid-template-columns:minmax(0,1fr)}.rg-toc{display:none}}
`

// /glossar — A–Z-Index nach dem Vorbild agenturro.co/glossar:
// Suche, Buchstabenleiste, Begriffe nach Anfangsbuchstaben, jeder Begriff verlinkt auf seine eigene Seite.
function GlossarPage() {
  usePageMeta(
    'Glossar: Begriffe der lokalen Sichtbarkeit | OrtsFuchs',
    'Local Pack, NAP-Konsistenz, GEO, strukturierte Daten: die wichtigsten Begriffe rund um Google Maps, lokale Suche und KI-Suche, kurz erklärt.',
  )
  const [q, setQ] = useState('')
  const query = q.trim().toLowerCase()
  const sorted = [...glossarEntries].sort((a, b) => a.term.localeCompare(b.term, 'de'))
  const visible = query ? sorted.filter(g => (g.term + ' ' + g.short).toLowerCase().includes(query)) : sorted
  const groups = GLOSSAR_ALPHABET
    .map(l => ({ l, items: visible.filter(g => glossarLetter(g.term) === l) }))
    .filter(x => x.items.length > 0)
  const active = new Set(groups.map(g => g.l))
  const origin = glossarOrigin()

  return (
    <>
      <style>{glossarCSS}</style>
      <Nav />
      <main id="inhalt">
      <JsonLd data={{
        '@context': 'https://schema.org',
        '@type': 'DefinedTermSet',
        name: 'Glossar der lokalen Sichtbarkeit',
        inLanguage: 'de',
        url: origin + '/glossar',
        hasDefinedTerm: glossarEntries.map(g => ({
          '@type': 'DefinedTerm',
          name: g.term,
          description: g.short,
          url: origin + '/glossar/' + g.slug,
        })),
      }} />
      <ContentHero
        crumbs={[{ label: 'Start', href: '/' }, { label: 'Glossar' }]}
        kicker="GLOSSAR"
        title={<>Die Begriffe, <span className="serif italic-serif">kurz erklärt</span></>}
        sub="Alle Begriffe von A bis Z, mit Suche. Jeder Begriff hat eine eigene Seite mit Erklärung, Praxis-Tipps und häufigen Fragen."
      />
      <section style={{ backgroundColor: 'var(--paper)', padding: 'clamp(48px, 6vw, 80px) var(--rx-edge) clamp(70px, 8vw, 110px)' }}>
        <div style={{ ...SHELL }}>
          {/* Suche */}
          <label htmlFor="glossar-suche" className="display" style={{ display: 'block', fontSize: 'clamp(18px, 1.8vw, 24px)', marginBottom: 14 }}>
            Für welchen Begriff interessieren Sie sich?
          </label>
          <input
            id="glossar-suche"
            type="search"
            className="gl-search"
            value={q}
            onChange={e => setQ(e.target.value)}
            placeholder="Begriff suchen …"
            autoComplete="off"
            style={{
              width: '100%', maxWidth: 560, height: 54, padding: '0 20px', fontSize: 16,
              border: '1px solid var(--border)', borderRadius: 14, background: '#fff', color: 'var(--ink)', boxShadow: 'var(--shadow-float)',
            }}
          />

          {/* Buchstabenleiste */}
          <nav aria-label="Alphabet" className="gl-az" style={{ display: 'flex', flexWrap: 'wrap', gap: 6, margin: 'clamp(28px, 3vw, 40px) 0 clamp(20px, 3vw, 36px)' }}>
            {GLOSSAR_ALPHABET.map(l => active.has(l)
              ? <a key={l} href={`#buchstabe-${l.toLowerCase()}`} className="display" style={{
                  width: 40, height: 40, display: 'grid', placeItems: 'center', fontSize: 15,
                  border: '1px solid var(--line)', borderRadius: 10, color: 'var(--ink)', textDecoration: 'none',
                }}>{l}</a>
              : <span key={l} aria-disabled="true" className="display" style={{
                  width: 40, height: 40, display: 'grid', placeItems: 'center', fontSize: 15,
                  borderRadius: 10, color: 'var(--ink)', opacity: 0.2,
                }}>{l}</span>)}
          </nav>

          {/* Begriffe nach Buchstaben — zwei Spalten mit Buchstabengruppen, Begriffe untereinander */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 440px), 1fr))', columnGap: 'clamp(32px, 5vw, 80px)', alignItems: 'start', borderBottom: '1px solid var(--line)' }}>
            {groups.map(({ l, items }) => (
              <section key={l} id={`buchstabe-${l.toLowerCase()}`} aria-label={l} style={{
                display: 'grid', gridTemplateColumns: 'clamp(52px, 5vw, 80px) minmax(0, 1fr)', gap: 'clamp(12px, 2vw, 28px)',
                padding: 'clamp(22px, 2.6vw, 32px) 0', borderTop: '1px solid var(--line)', scrollMarginTop: 100,
              }}>
                <h2 className="display" style={{ fontSize: 'clamp(30px, 3vw, 44px)', lineHeight: 1, margin: '4px 0 0', color: 'var(--electric)' }}>{l}</h2>
                <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
                  {items.map(g => (
                    <li key={g.slug}>
                      <a href={`/glossar/${g.slug}`} className="gl-term display" style={{
                        display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12,
                        padding: '9px 0', fontSize: 'clamp(16px, 1.4vw, 19px)', lineHeight: 1.35, color: 'var(--ink)', textDecoration: 'none',
                      }}>
                        <span>{g.term}</span>
                        <span className="arw" aria-hidden style={{ color: 'var(--electric)', flexShrink: 0 }}>→</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
            {groups.length === 0 && (
              <div style={{ padding: '40px 0', borderTop: '1px solid var(--line)' }}>
                <p style={{ fontSize: 15.5, color: 'var(--muted)', margin: '0 0 14px' }}>Kein Begriff gefunden.</p>
                <button type="button" onClick={() => setQ('')} className="ul" style={{ background: 'none', border: 0, padding: 0, cursor: 'pointer', fontSize: 14, fontWeight: 600, color: 'var(--electric)' }}>Suche zurücksetzen</button>
              </div>
            )}
          </div>
        </div>
      </section>
      <ContentCTA />
      </main>
      <Footer />
    </>
  )
}

// /glossar/:slug — eigene Seite pro Begriff: Navigation, nummerierte Abschnitte, FAQ,
// passende Leistung und verwandte Begriffe (wie agenturro.co/glossar/wordpress).
function GlossarTermPage({ slug }: { slug: string }) {
  const g = glossarEntries.find(x => x.slug === slug)
  usePageMeta(
    g ? `${g.term}: einfach erklärt | OrtsFuchs` : 'Begriff nicht gefunden | OrtsFuchs',
    g ? g.short : 'Diesen Begriff gibt es im Glossar nicht.',
    'article',
  )
  if (!g) {
    return (
      <>
        <Nav />
        <main id="inhalt" style={{ padding: '180px var(--rx-edge) 120px' }}>
          <div style={{ ...SHELL }}>
            <h1 className="display" style={{ fontSize: 30, marginBottom: 14 }}>{accent('Begriff nicht gefunden')}</h1>
            <a href="/glossar" className="ul" style={{ color: 'var(--electric)', fontWeight: 600 }}>← Zurück zum Glossar</a>
          </div>
        </main>
        <Footer />
      </>
    )
  }

  const service = g.service ? modules.find(m => m.slug === g.service) : undefined
  const related = g.related.map(s => glossarEntries.find(x => x.slug === s)).filter((x): x is GlossarEntry => !!x)
  const origin = glossarOrigin()
  const toc = [
    ...g.sections.map((s, i) => ({ id: `abschnitt-${i + 1}`, n: `${i + 1}.`, label: s.h })),
    ...(g.faq.length ? [{ id: 'fragen', n: '', label: 'Häufige Fragen' }] : []),
    ...(service ? [{ id: 'leistung', n: '', label: 'Passende Leistung' }] : []),
  ]

  return (
    <>
      <style>{glossarCSS}</style>
      <Nav />
      <main id="inhalt">
      <article>
      <JsonLd data={{
        '@context': 'https://schema.org',
        '@type': 'DefinedTerm',
        name: g.term,
        description: g.body,
        url: origin + '/glossar/' + g.slug,
        inLanguage: 'de',
        inDefinedTermSet: { '@type': 'DefinedTermSet', name: 'Glossar der lokalen Sichtbarkeit', url: origin + '/glossar' },
      }} />
      {g.faq.length > 0 && (
        <JsonLd data={{
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: g.faq.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
        }} />
      )}
      <ContentHero
        crumbs={[{ label: 'Start', href: '/' }, { label: 'Glossar', href: '/glossar' }, { label: g.term }]}
        kicker="GLOSSAR"
        title={g.term}
        sub={g.short}
      />

      <section style={{ backgroundColor: 'var(--paper)', padding: 'clamp(48px, 6vw, 84px) var(--rx-edge)' }}>
        <div style={{ ...SHELL, display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', gap: 'clamp(32px, 5vw, 80px)' }}>
          {/* Navigation */}
          <aside className="gl-aside" style={{ flex: '1 1 220px', maxWidth: 300 }}>
            <Kicker>Navigation</Kicker>
            <ol style={{ listStyle: 'none', margin: '18px 0 26px', padding: 0 }}>
              {toc.map(t => (
                <li key={t.id} style={{ borderBottom: '1px solid var(--line)' }}>
                  <a href={`#${t.id}`} className="gl-term" style={{ display: 'flex', gap: 10, padding: '11px 0', fontSize: 14, lineHeight: 1.45, color: 'var(--ink)', textDecoration: 'none' }}>
                    <span aria-hidden style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: 'var(--electric)', marginTop: 8, flexShrink: 0 }} />
                    <span>{t.label}</span>
                  </a>
                </li>
              ))}
            </ol>
            <a href="/glossar" className="ul" style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--ink)' }}>← Alle Begriffe im Glossar</a>
          </aside>

          {/* Inhalt */}
          <div style={{ flex: '999 1 480px', maxWidth: 760, minWidth: 0 }}>
            {g.sections.map((s, i) => (
              <section key={s.h} id={`abschnitt-${i + 1}`} style={{ marginBottom: 'clamp(34px, 4vw, 52px)', scrollMarginTop: 100 }}>
                <h2 className="display" style={{ fontSize: 'clamp(21px, 2.1vw, 29px)', lineHeight: 1.22, margin: '0 0 14px' }}>
                  <span>{s.h}</span>
                </h2>
                {s.p.map((t, j) => (
                  <p key={j} style={{ fontSize: 15.5, lineHeight: 1.85, color: 'var(--muted)', margin: '0 0 14px' }}>{t}</p>
                ))}
              </section>
            ))}

            {g.faq.length > 0 && (
              <section id="fragen" className="gl-faq" style={{ marginBottom: 'clamp(34px, 4vw, 52px)', scrollMarginTop: 100 }}>
                <h2 className="display" style={{ fontSize: 'clamp(21px, 2.1vw, 29px)', lineHeight: 1.22, margin: '0 0 18px' }}>{accent('Häufige Fragen')}</h2>
                <div style={{ borderTop: '1px solid var(--line)' }}>
                  {g.faq.map(f => (
                    <details key={f.q} style={{ borderBottom: '1px solid var(--line)' }}>
                      <summary style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, padding: '18px 0' }}>
                        <span className="display" style={{ fontSize: 16.5, lineHeight: 1.4 }}>{f.q}</span>
                        <span className="gl-plus" aria-hidden style={{ fontSize: 22, lineHeight: 1, color: 'var(--electric)', flexShrink: 0 }}>+</span>
                      </summary>
                      <p style={{ fontSize: 15, lineHeight: 1.8, color: 'var(--muted)', margin: '0 0 20px', maxWidth: 680 }}>{f.a}</p>
                    </details>
                  ))}
                </div>
              </section>
            )}

            {service && (
              <section id="leistung" style={{ scrollMarginTop: 100 }}>
                <Kicker>Passende Leistung</Kicker>
                <div className="d-card" style={{ marginTop: 18, padding: 'clamp(24px, 3vw, 36px)' }}>
                  <div style={{ marginBottom: 16 }}><IconTile kind={channelKindOf(service.slug)} /></div>
                  <h2 className="display" style={{ fontSize: 'clamp(20px, 2vw, 28px)', margin: '0 0 10px' }}>{service.label}</h2>
                  <p style={{ fontSize: 15, lineHeight: 1.8, color: 'var(--muted)', margin: '0 0 8px' }}>{service.sentence}</p>
                  <p style={{ fontSize: 14, lineHeight: 1.7, color: 'var(--muted)', margin: '0 0 22px' }}>Wie wir das für Ihr Unternehmen umsetzen, lesen Sie auf der Leistungsseite.</p>
                  <a href={`/leistungen/${service.slug}`} className="btn btn-md btn-electric">Zur Leistungsseite <span className="arw">→</span></a>
                </div>
              </section>
            )}
          </div>
        </div>
      </section>
      </article>

      {/* Verwandte Begriffe */}
      {related.length > 0 && (
        <section style={{ backgroundColor: 'var(--bone)', padding: 'clamp(50px, 6vw, 84px) var(--rx-edge)' }}>
          <div style={{ ...SHELL }}>
            <Kicker>Das könnte Sie auch interessieren</Kicker>
            <div style={{ marginTop: 22, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16 }}>
              {related.map(r => (
                <a key={r.slug} href={`/glossar/${r.slug}`} className="gl-card" style={{
                  display: 'flex', flexDirection: 'column', gap: 10, padding: 'clamp(20px, 2.4vw, 28px)',
                  background: 'var(--paper)', border: '1px solid var(--border)', borderRadius: 20, boxShadow: 'var(--shadow-card)', textDecoration: 'none', color: 'inherit',
                }}>
                  <span className="display" style={{ fontSize: 18, lineHeight: 1.3 }}>{r.term}</span>
                  <span style={{ fontSize: 14, lineHeight: 1.7, color: 'var(--muted)', flex: 1 }}>{r.short}</span>
                  <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--electric)' }}>Begriff ansehen →</span>
                </a>
              ))}
            </div>
            <a href="/glossar" className="ul" style={{ display: 'inline-block', marginTop: 28, fontSize: 14, fontWeight: 600, color: 'var(--ink)' }}>← Alle Begriffe im Glossar</a>
          </div>
        </section>
      )}
      <ContentCTA />
      </main>
      <Footer />
    </>
  )
}

function ServicesIndex() {
  usePageMeta(
    'Wo man Sie sucht: woraus lokale Sichtbarkeit besteht | OrtsFuchs',
    'KI-Suche, Google Maps, Website & Google Search und Social Media: die vier Kanäle lokaler Sichtbarkeit, einzeln erklärt, mit Preisen und Paketen.',
  )
  return (
    <>
      <Nav />
      <main id="inhalt">
      <JsonLd data={{
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: 'Leistungen von OrtsFuchs',
        itemListElement: modules.map((m, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: m.label,
          url: siteOrigin() + '/leistungen/' + m.slug,
        })),
      }} />
      <PageCrumbs items={[{ label: 'Start', href: '/' }, { label: 'Wo man Sie sucht' }]} />
      <section style={{ backgroundColor: 'var(--bone)', color: 'var(--ink)', padding: `${AFTER_CRUMBS} var(--rx-edge) clamp(70px, 8vw, 110px)`, position: 'relative', overflow: 'hidden' }}>
        <MapBackdrop fade="left" shift={120} pins={false} />
        <div style={{ ...SHELL, position: 'relative' }}>
          <p className="kick" style={{ marginBottom: 18 }}>Wo man Sie sucht</p>
          <h1 className="display h-lg" style={{ marginBottom: 22, maxWidth: 900 }}>
            Woraus lokale <span className="serif italic-serif">Sichtbarkeit besteht</span>
          </h1>
          <p className="lead" style={{ color: 'var(--muted)', maxWidth: 640, margin: '0 0 34px' }}>
            Vier Kanäle, die zusammen darüber entscheiden, ob lokale Kunden Sie finden, verstehen und Ihnen vertrauen: KI-Suche, Google Maps, Google Search und Social Media.
          </p>
          <a href="/#audit-quiz" className="btn btn-lg btn-electric">Kostenlosen Sichtbarkeits-Check starten <span className="arw">→</span></a>
        </div>
      </section>

      <ServiceSelector />
      </main>
      <Footer />
    </>
  )
}

// Pakete auf den Leistungsseiten — dieselben Preise wie auf /preise (25.09.2026).
type PriceItemId = 'profile' | PackageId | 'social'
const SERVICE_PACKAGES: Record<string, { title?: string; intro: string; items: PriceItemId[]; highlight: PriceItemId; combo?: boolean; fromYou?: string; addons?: ('social' | 'onepager')[] }> = {
  'google-unternehmensprofil': {
    title: 'Wir richten Ihr Profil bei Google Maps ein',
    intro: 'Wir machen das für Sie, einmal und richtig. Danach gehört das Profil Ihnen, ganz ohne Abo.',
    items: ['profile'], highlight: 'profile', addons: ['social', 'onepager'],
    fromYou: 'Von Ihnen: 15 Minuten für ein paar Fragen, 10–15 Fotos vom Handy und der Bestätigungscode von Google.',
  },
  'website-google-suche': {
    title: 'Wir bauen Ihre Website so, dass Google sie versteht',
    intro: 'Sie kümmern sich um Ihre Kunden, wir um Ihre Website und darum, dass Google sie richtig liest.',
    items: ['onepager', 'local', 'aiplus'], highlight: 'local',
    fromYou: 'Von Ihnen: ein Gespräch von 30–45 Minuten und Fotos Ihrer Arbeiten. Die Texte schreiben wir, Sie geben nur frei.',
  },
  'ki-sichtbarkeit': {
    title: 'Wir sorgen dafür, dass die KI Sie kennt',
    intro: 'Wir kümmern uns darum, damit Sie sich auf Ihre Aufträge konzentrieren können. Was sich verändert, sehen Sie im Bericht.',
    items: ['local', 'aiplus'], highlight: 'aiplus',
    fromYou: 'Von Ihnen: ein Gespräch von 30–45 Minuten und Fotos Ihrer Arbeiten. Den Rest machen wir.',
  },
  'social-media': {
    title: 'Wir führen Ihr Profil für Sie',
    intro: 'Sie schicken Fotos aus dem Arbeitsalltag, wir machen daraus Beiträge und veröffentlichen sie. Den Plan für den Monat geben Sie vorher frei.',
    items: ['social'], highlight: 'social', combo: true,
    fromYou: 'Von Ihnen: Fotos und kurze Videos von den Einsätzen in den Chat schicken und einmal im Monat den Plan freigeben. Was und wie Sie filmen, zeigen wir Ihnen. Texte und Veröffentlichung übernehmen wir.',
  },
}

function priceItem(id: PriceItemId) {
  if (id === 'profile') return { name: PROFILE_PACKAGE.name, tag: PROFILE_PACKAGE.tag, price: PROFILE_PACKAGE.price, unit: 'einmalig', thesis: PROFILE_PACKAGE.thesis, includes: PROFILE_PACKAGE.includes, highlightsTitle: undefined as string | undefined, highlights: undefined as string[] | undefined }
  if (id === 'social') return { name: SOCIAL_ADDON.name, tag: 'Auch einzeln', price: SOCIAL_ADDON.price, unit: '/ Monat', thesis: SOCIAL_ADDON.thesis, includes: SOCIAL_ADDON.includes, highlightsTitle: undefined as string | undefined, highlights: undefined as string[] | undefined }
  const p = WEBSITE_PACKAGES.find(w => w.id === id)!
  return { name: p.name, tag: p.tag, price: p.price, unit: '/ Monat', thesis: p.thesis, includes: p.includes, highlightsTitle: p.highlightsTitle, highlights: p.highlights }
}

function ServicePackages({ slug }: { slug: string }) {
  const cfg = SERVICE_PACKAGES[slug]
  const [pkgOrder, setPkgOrder] = useState<PackageOrder | null>(null)
  const [profileOrder, setProfileOrder] = useState<null | { social: boolean; web: boolean }>(null)
  const [addSocial, setAddSocial] = useState(false)
  const [addWeb, setAddWeb] = useState(false)
  if (!cfg) return null
  const order = (id: PriceItemId) => {
    if (id === 'profile') setProfileOrder({ social: slug === 'social-media' || addSocial, web: addWeb })
    else if (id === 'social') setPkgOrder({ pkg: null, social: true })
    else setPkgOrder({ pkg: id, social: false })
  }
  const single = cfg.items.length === 1
  return (
    <>
      {pkgOrder && <PackageOrderModal initial={pkgOrder} onClose={() => setPkgOrder(null)} />}
      {profileOrder && <ProfileOrderModal initialSocial={profileOrder.social} initialWeb={profileOrder.web} onClose={() => setProfileOrder(null)} />}
      <section id="pakete" style={{ backgroundColor: 'var(--bone)', padding: '0 var(--rx-edge) var(--sec-y, 110px)', scrollMarginTop: 80 }}>
        <div style={{ ...SHELL }}>
          <div style={{ textAlign: 'center', maxWidth: 1120, margin: '0 auto' }}>
            <Reveal delay={0.05}><h2 className="display h-md" style={{ margin: '18px 0 16px' }}>{accent(cfg.title ?? 'Was es kostet')}</h2></Reveal>
            <Reveal delay={0.1}><p style={{ fontSize: 'clamp(16px, 1.3vw, 18px)', lineHeight: 1.65, color: 'var(--muted)', margin: '0 auto', maxWidth: 760 }}>{cfg.intro}</p></Reveal>
          </div>
          <div className="svc-pk" style={{ display: 'grid', gridTemplateColumns: `repeat(${cfg.items.length}, minmax(0, 1fr))`, gap: 'clamp(16px, 2vw, 28px)', margin: 'clamp(40px, 5vw, 64px) auto 0', alignItems: 'stretch' }}>
            {cfg.items.map((id, i) => {
              const it = priceItem(id)
              const hi = id === cfg.highlight
              const head = (
                <>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                    <IconTile kind={id === 'profile' ? 'maps' : id === 'social' ? 'social' : id === 'aiplus' ? 'ki' : 'website'} />
                    <PriceTag>{it.tag}</PriceTag>
                  </div>
                  <div>
                    <h3 className="display" style={{ fontSize: 'clamp(22px, 2vw, 26px)', lineHeight: 1.15, margin: '0 0 8px' }}>{it.name}</h3>
                    <p style={{ fontSize: 15.5, lineHeight: 1.6, color: 'var(--muted)', margin: 0 }}>{it.thesis}</p>
                  </div>
                  {id === 'social' && (
                    <div style={{ padding: '16px 18px', borderRadius: 16, backgroundColor: 'var(--brand-soft)' }}>
                      <p style={{ fontSize: 14, fontWeight: 600, margin: '0 0 10px' }}>Ihr Hauptkanal nach Wahl</p>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                        {['Instagram', 'Facebook', 'TikTok', 'LinkedIn', 'Threads'].map(c => (
                          <span key={c} style={{ padding: '6px 12px', borderRadius: 999, backgroundColor: '#fff', border: '1px solid #D9D6D0', fontSize: 14, fontWeight: 700 }}>{c}</span>
                        ))}
                      </div>
                      <p style={{ fontSize: 13.5, lineHeight: 1.5, color: 'var(--muted)', margin: '10px 0 0' }}>Weitere Kanäle auf Wunsch gegen Aufpreis.</p>
                    </div>
                  )}
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                    <span className="display" style={{ fontSize: 'clamp(40px, 4vw, 56px)', lineHeight: 1, color: hi ? 'var(--electric)' : 'var(--ink)' }}>{it.price} €</span>
                    <span style={{ fontSize: 15, color: 'var(--muted)' }}>{it.unit}</span>
                  </div>
                </>
              )
              const list = (
                <div style={{ display: single ? 'grid' : 'flex', flexDirection: 'column', gridTemplateColumns: single ? 'repeat(auto-fit, minmax(240px, 1fr))' : undefined, gap: single ? '16px 28px' : 12, ...(single ? {} : { borderTop: '1px solid var(--divider)', paddingTop: 20 }) }}>
                  {single && <p className="kick" style={{ fontSize: 12, margin: 0, gridColumn: '1 / -1' }}>Das ist enthalten</p>}
                  {!single && it.highlights && <p className="kick" style={{ fontSize: 11.5, margin: 0, color: 'var(--muted)' }}>Außerdem enthalten</p>}
                  {it.includes.map(x => (
                    <div key={x} style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                      {checkIcon()}<span style={{ fontSize: it.highlights ? 14.5 : 15.5, lineHeight: 1.5, color: it.highlights ? 'var(--muted)' : undefined }}>{x}</span>
                    </div>
                  ))}
                </div>
              )
              const monthly = (addSocial ? SOCIAL_ADDON.price : 0) + (addWeb ? WEBSITE_PACKAGES.find(w => w.id === 'onepager')!.price : 0)
              const addonRow = (on: boolean, toggle: () => void, label: string, price: number) => (
                <label key={label} style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', padding: '10px 14px', borderRadius: 14, border: `1px solid ${on ? 'var(--electric)' : 'var(--border)'}`, backgroundColor: on ? 'var(--brand-soft)' : '#fff', fontSize: 14.5, transition: 'all 0.2s ease' }}>
                  <input type="checkbox" checked={on} onChange={toggle} style={{ width: 17, height: 17, margin: 0, accentColor: '#101114', flexShrink: 0 }} />
                  <span style={{ flex: 1 }}>{label}</span>
                  <strong style={{ whiteSpace: 'nowrap' }}>+ {price} € <span style={{ fontWeight: 500, color: 'var(--muted)' }}>/ Monat</span></strong>
                </label>
              )
              const addons = cfg.addons && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <p className="kick" style={{ fontSize: 12, margin: '0 0 2px' }}>Auf Wunsch dazu</p>
                  {cfg.addons.includes('social') && addonRow(addSocial, () => setAddSocial(!addSocial), SOCIAL_ADDON.name, SOCIAL_ADDON.price)}
                  {cfg.addons.includes('onepager') && addonRow(addWeb, () => setAddWeb(!addWeb), 'One Pager: Website auf einer Seite', WEBSITE_PACKAGES.find(w => w.id === 'onepager')!.price)}
                  {monthly > 0 && <p style={{ fontSize: 14, color: 'var(--muted)', margin: '4px 0 0' }}>Zusammen: <strong style={{ color: 'var(--ink)' }}>{it.price} € einmalig + {monthly} € / Monat</strong></p>}
                </div>
              )
              const btn = (
                <button type="button" onClick={() => order(id)} className={`btn btn-md ${hi ? 'btn-electric' : 'btn-outline-dark'}`} style={{ marginTop: 'auto', width: '100%', justifyContent: 'center' }}>
                  Paket anfragen <span className="arw">→</span>
                </button>
              )
              return (
                <Reveal key={id} delay={0.06 * i} style={{ display: 'flex' }}>
                  <article className={`d-card${single ? ' svc-pk-wide' : ''}`} style={{ position: 'relative', flex: 1, display: single ? 'grid' : 'flex', flexDirection: 'column', gridTemplateColumns: single ? 'minmax(0, 0.85fr) minmax(0, 1.15fr)' : undefined, gap: single ? 'clamp(28px, 4vw, 64px)' : 20, padding: 'clamp(26px, 2.8vw, 44px)', color: 'var(--ink)', border: hi ? '2px solid var(--electric)' : '1px solid var(--border)', boxShadow: hi ? '0 30px 70px rgba(16,17,20,0.16)' : undefined }}>
                    {hi && !single && (
                      <span style={{ position: 'absolute', top: -16, left: 'clamp(26px, 2.8vw, 40px)', height: 32, padding: '0 14px', borderRadius: 999, backgroundColor: 'var(--electric)', color: '#fff', fontSize: 13, fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 6 }}><span aria-hidden>★</span><span>Passt hierzu</span></span>
                    )}
                    {single ? (
                      <>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>{head}{addons}{btn}</div>
                        <div className="svc-pk-list" style={{ borderLeft: '1px solid var(--divider)', paddingLeft: 'clamp(28px, 4vw, 64px)' }}>{list}</div>
                      </>
                    ) : (
                      <>{head}{it.highlights && it.highlightsTitle
                        ? <><PackageHighlights title={it.highlightsTitle} items={it.highlights} strong={id === 'aiplus'} /><MoreIncludes items={it.includes} /></>
                        : list}{btn}</>
                    )}
                  </article>
                </Reveal>
              )
            })}
          </div>
          {cfg.fromYou && (
            <p style={{ fontSize: 15.5, lineHeight: 1.6, fontWeight: 600, margin: '28px auto 0', textAlign: 'center', maxWidth: 720 }}>{cfg.fromYou}</p>
          )}
          {cfg.combo && (
            <p style={{ fontSize: 15, lineHeight: 1.7, color: 'var(--muted)', margin: '24px auto 0', textAlign: 'center', maxWidth: 720 }}>
              Kombinierbar mit: Google-Profil schlüsselfertig (149 € einmalig) · One Pager (30 €/Monat) · Local Website (299 €/Monat) · AI Plus (499 €/Monat).
            </p>
          )}
          <div style={{ textAlign: 'center', marginTop: 28 }}>
            <a href="/preise" className="d-link" style={{ fontSize: 15.5 }}>Alle Pakete und Preise <span className="arw">→</span></a>
          </div>
        </div>
      </section>
    </>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// LEISTUNGSSEITEN /leistungen/:slug — 6 Blöcke nach den Kundendokumenten (30.09.2026):
// 1 Hero + Check-Formular · 2 Problem · 3 Was Sie brauchen — und wobei wir helfen ·
// 4 Preis · 5 FAQ · 6 Abschlussleiste (Button zurück zum Formular im Hero).
// Block 3 zählt NICHT noch einmal die Punkte aus dem Problem auf, sondern sagt,
// was der Kunde haben muss und wobei wir ihm das abnehmen.
// ─────────────────────────────────────────────────────────────────────────────

/** Zeile unter dem Check-Formular im Hero: führt je Leistungsseite zum Quiz /start. */
const SERVICE_CONSULT: Record<string, { lead: string; link: string }> = {
  'google-unternehmensprofil': { lead: 'Noch kein Google-Profil?', link: 'In 2 Minuten zu Ihrem Plan' },
  'website-google-suche': { lead: 'Noch keine Website oder unsicher, welche Sie brauchen?', link: 'Finden Sie es mit 4 kurzen Fragen heraus' },
  'ki-sichtbarkeit': { lead: 'Sie wissen nicht, wo Sie anfangen sollen?', link: '4 Fragen, und wir zeigen Ihnen den Startpunkt' },
  'social-media': { lead: 'Noch kein Profil oder keine Zeit dafür?', link: 'Ihre Ausgangslage in 4 Fragen' },
}

// Beschriftung des Check-Buttons im Hero je Leistungsseite — das Formular ist überall dasselbe (/check).
// Logos auf der Check-Karte: welche Dienste wir für diese Seite prüfen. ChatGPT und LinkedIn ohne Logo (nicht frei verfügbar).
const SERVICE_CHECK_BRANDS: Record<string, string[]> = {
  'ki-sichtbarkeit': ['chatgpt', 'googlegemini', 'claude', 'perplexity'],
  'google-unternehmensprofil': ['googlemaps'],
  'website-google-suche': ['google'],
  'social-media': ['instagram', 'facebook', 'tiktok', 'threads'],
}
const BRAND_TEXT_ONLY: Record<string, string> = { chatgpt: 'ChatGPT', linkedin: 'LinkedIn' }
function BrandChips({ ids }: { ids: string[] }) {
  if (!ids.length) return null
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16 }} data-no-translate>
      {ids.map(id => {
        const b = BRAND_ICONS[id]
        const title = b?.title ?? BRAND_TEXT_ONLY[id] ?? id
        return (
          <span key={id} style={{ display: 'inline-flex', alignItems: 'center', gap: 7, padding: '6px 11px 6px 9px', borderRadius: 999, backgroundColor: '#fff', border: '1px solid var(--border)', fontSize: 13, fontWeight: 700, color: 'var(--ink)' }}>
            {b ? (
              <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" style={{ flexShrink: 0 }}><path d={b.path} fill={b.hex} /></svg>
            ) : (
              <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" style={{ flexShrink: 0 }} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"><path d="M4 5h16v11H9l-5 4z" /></svg>
            )}
            {title}
          </span>
        )
      })}
    </div>
  )
}

const SERVICE_CHECK_BUTTON: Record<string, string> = {
  'google-unternehmensprofil': 'Google-Profil prüfen',
  'website-google-suche': 'Website prüfen',
  'ki-sichtbarkeit': 'KI-Sichtbarkeit prüfen',
  'social-media': 'Social Media prüfen',
}

type ServiceNeed = { need: string; why: string; help: string }
type ServiceContent = {
  title: string
  sub: string
  priceLink: string
  problem: { title: string; text: string; points?: string[]; outro: string; visual: 'chat' | 'map' | 'serp' | 'social' }
  article?: { href: string; label: string }
  layers?: { title: string; intro: string; items: { kind: 'ads' | 'ai' | 'map' | 'links'; name: string; what: string; source: string }[] }
  needsTitle: string
  needs?: ServiceNeed[]
  // Variante ohne «Wobei wir helfen»: nur, was nötig ist (KI-Seite). Unsere Hilfe steht dann im Preisblock.
  needsIntro?: string
  factors?: { title: string; items: { name: string; why: string }[] }[]
  factorsNote?: string
  fromYou?: string
  faq: { q: string; a: string }[]
  final: { text: string; button: string }
}

const SERVICE_CONTENT: Record<string, ServiceContent> = {
  'ki-sichtbarkeit': {
    title: 'Lokale Suche beginnt immer öfter mit einer Frage an die KI',
    sub: 'Wer etwas sucht, bekommt die Antwort immer öfter von ChatGPT, Perplexity oder den KI-Übersichten bei Google. Sie nennen und beschreiben die Betriebe, über die es im Netz die meisten verständlichen Informationen gibt. Wir sorgen dafür, dass Sie dabei sind.',
    priceLink: 'Paket und Preis',
    problem: {
      title: 'Ihr nächster Kunde sucht über ChatGPT und andere KI',
      text: 'In so einer Antwort gibt es keine Werbung und keine zweite Seite. Die KI nennt die Betriebe, über die sie vier Dinge sicher weiß:',
      points: ['was der Betrieb macht', 'wo er arbeitet', 'was Kunden über ihn sagen', 'ob seine Angaben auf der Website, bei Google und in Verzeichnissen übereinstimmen'],
      outro: 'Fehlt etwas davon, empfiehlt die KI einen anderen Betrieb, auch wenn Sie besser arbeiten.',
      visual: 'chat',
    },
    article: { href: '/ratgeber/in-chatgpt-und-perplexity-gefunden-werden', label: 'Warum empfiehlt die KI andere? Im Ratgeber erklärt' },
    needsTitle: 'Was die KI über Sie wissen muss, um Sie zu empfehlen',
    needsIntro: 'Die KI empfiehlt nicht nach Werbung, sondern nach dem, was sie im Netz über Sie findet.',
    factors: [
      {
        title: 'Was Sie anbieten',
        items: [
          { name: 'Eine eigene Seite für jede Leistung', why: 'Mit Ablauf, Dauer und Preis ab. Daraus zitiert die KI.' },
          { name: 'Antworten auf Fragen Ihrer Kunden', why: 'Artikel und FAQ dazu, was Kunden wirklich fragen: Kosten, Dauer, Förderung.' },
          { name: 'Fotos und Beispiele echter Arbeiten', why: 'Sie zeigen, dass es Sie und Ihre Arbeit wirklich gibt.' },
          { name: 'Eine Website, die die KI lesen kann', why: 'Texte als Text und nicht im Bild, eine schnelle Seite, kein gesperrter Zugang für ChatGPT, Perplexity und Google.' },
        ],
      },
      {
        title: 'Wo Sie arbeiten',
        items: [
          { name: 'Ein klar benanntes Einsatzgebiet', why: 'Orte und Stadtteile auf der Website, für wichtige Orte eine eigene Seite.' },
          { name: 'Google-Unternehmensprofil', why: 'Daraus lesen die KI-Übersichten bei Google und Gemini.' },
          { name: 'Bing Places', why: 'ChatGPT stützt sich bei der Suche unter anderem auf Bing.' },
          { name: 'Apple Business Connect', why: 'Daraus antworten Siri und Apple Karten.' },
        ],
      },
      {
        title: 'Was Kunden und andere über Sie sagen',
        items: [
          { name: 'Viele frische Bewertungen mit Text', why: 'Die KI übernimmt Formulierungen wie „schnell da, sauber gearbeitet“.' },
          { name: 'Antworten auf Bewertungen', why: 'Sie zeigen, dass der Betrieb aktiv ist und sich kümmert.' },
          { name: 'Erwähnungen auf anderen Seiten', why: 'Lokale Presse, Partner, Branchenportale, Innung: Je mehr unabhängige Quellen Sie nennen, desto sicherer ist sich die KI.' },
          { name: 'Nachweise', why: 'Meisterbrief, Zertifikate, Mitgliedschaften, Jahre am Markt.' },
        ],
      },
      {
        title: 'Ob Ihre Angaben übereinstimmen',
        items: [
          { name: 'Gleicher Name, Adresse und Telefon überall', why: 'Auf der Website, im Impressum, bei Google und in Verzeichnissen. Sonst ist die KI nicht sicher, dass es derselbe Betrieb ist.' },
          { name: 'Gleiche Kategorie und Leistungen', why: 'Wer bei Google „Elektriker“ heißt und auf der Website „Haustechnik“, wirkt wie zwei Betriebe.' },
          { name: 'Einträge in Verzeichnissen', why: 'Gelbe Seiten, Das Örtliche, 11880 und die Portale Ihrer Branche.' },
          { name: 'Strukturierte Daten auf der Website', why: 'Eine maschinenlesbare Visitenkarte im Code der Seite.' },
          { name: 'Aktuelle Angaben', why: 'Öffnungszeiten, Telefonnummer, Leistungen. Veraltete Daten kosten Vertrauen.' },
        ],
      },
    ],
    factorsNote: 'Je mehr davon stimmt, desto öfter nennt die KI Sie. Garantieren kann das niemand: Die Antworten ändern sich von Frage zu Frage.',
    faq: [
      { q: 'Garantieren Sie, dass ChatGPT mich empfiehlt?', a: 'Nein. Und glauben Sie niemandem, der das verspricht. Wir versprechen, dass es mehr und verständlichere Informationen über Sie gibt als über Ihre Mitbewerber. Im Bericht sehen Sie jeden Monat, wie sich die Antworten verändern.' },
      { q: 'Wann sehe ich Ergebnisse?', a: 'Erste Veränderungen nach einigen Wochen, stabile Ergebnisse nach einigen Monaten.' },
      { q: 'Ich habe schon eine Website.', a: 'Dann prüfen wir sie zuerst. Meistens lässt sie sich weiter nutzen und verbessern.' },
      { q: 'Meine Kunden nutzen kein ChatGPT.', a: 'Alles, was wir für die KI tun, wirkt auch in der normalen Google-Suche. Und Google zeigt KI-Antworten inzwischen selbst über den Links.' },
    ],
    final: { text: 'Sehen wir nach, was die KI schon über Sie weiß', button: 'In der KI prüfen' },
  },
  'google-unternehmensprofil': {
    title: 'Google Maps ist Pflicht für lokale Unternehmen',
    sub: 'Wenn man schnell etwas in der Nähe braucht, öffnet man die Karte und entscheidet nach dem Profil. Wir richten Ihr Google-Profil so ein, dass die Wahl auf Sie fällt.',
    priceLink: 'Ihr Profil bei Google Maps: 149 € einmalig',
    problem: {
      title: 'Kunden entscheiden in einer halben Minute. Nach Ihrem Profil bei Google Maps',
      text: 'Jemand tippt „Elektriker Frankfurt“ und sieht drei Betriebe. Angerufen wird der, bei dem im Profil sofort zu sehen ist:',
      points: ['echte Fotos vom Betrieb und von Arbeiten', 'frische Bewertungen', 'aktuelle Öffnungszeiten und Telefonnummer', 'welche Leistungen es gibt'],
      outro: 'Sie können der beste Betrieb der Stadt sein. Ist Ihr Profil leer oder steht dort eine alte Nummer, ruft man den Nachbarn an.',
      visual: 'map',
    },
    article: { href: '/ratgeber/google-maps-ranking-verbessern', label: 'Wovon hängt der Platz auf der Karte ab? Im Ratgeber erklärt' },
    needsTitle: 'Was Ihr Profil bei Google Maps braucht, damit man Sie anruft',
    needsIntro: 'Google zeigt zuerst Betriebe, deren Profil vollständig und aktiv ist. Angerufen wird der, der auf den ersten Blick überzeugt.',
    factors: [
      {
        title: 'Was Sie anbieten',
        items: [
          { name: 'Die richtige Hauptkategorie', why: 'Damit Google weiß, bei welchen Suchen es Sie zeigen soll.' },
          { name: 'Passende Zusatzkategorien', why: 'Für alles, was Sie außerdem anbieten.' },
          { name: 'Alle Leistungen mit kurzer Beschreibung', why: 'Kunden und Google sehen sofort, was Sie machen.' },
          { name: 'Ein klares Einsatzgebiet', why: 'Die Orte, in die Sie fahren. Ihre Privatadresse muss nicht sichtbar sein.' },
          { name: 'Eine Beschreibung des Betriebs', why: 'Wer Sie sind, was Sie besonders gut machen, seit wann es Sie gibt.' },
        ],
      },
      {
        title: 'Wie man Sie erreicht',
        items: [
          { name: 'Eine Telefonnummer, unter der jemand rangeht', why: 'Wer nicht durchkommt, ruft den Nächsten an.' },
          { name: 'Aktuelle Öffnungszeiten', why: 'Auch an Feiertagen und im Urlaub.' },
          { name: 'Ein Link zur passenden Seite Ihrer Website', why: 'Wer mehr wissen will, landet direkt bei der Leistung.' },
          { name: 'Kontakt-Buttons', why: 'Anrufen, schreiben, Termin anfragen: mit einem Tipp.' },
        ],
      },
      {
        title: 'Echte Fotos und Bewertungen',
        items: [
          { name: 'Fotos von Ihnen, Ihrem Team und Fahrzeug', why: 'Menschen wollen sehen, wer zu ihnen nach Hause kommt.' },
          { name: 'Fotos echter Arbeiten', why: 'Vorher und nachher, keine Bilder aus dem Internet.' },
          { name: 'Regelmäßig neue Bewertungen', why: 'Frische Bewertungen mit Text zählen mehr als viele alte.' },
          { name: 'Antworten auf jede Bewertung', why: 'Auch auf kritische. Künftige Kunden lesen mit.' },
        ],
      },
      {
        title: 'Ob Google Ihnen vertraut',
        items: [
          { name: 'Ein bestätigtes Profil auf Ihren Namen', why: 'Nur dann können Sie es selbst verwalten.' },
          { name: 'Kein zweites Profil', why: 'Doppelte Einträge verwirren Google und Kunden.' },
          { name: 'Gleiche Angaben überall', why: 'Name, Adresse und Telefon wie auf der Website und in Verzeichnissen.' },
          { name: 'Ein aktives Profil', why: 'Neue Fotos und Beiträge zeigen Google, dass Sie arbeiten.' },
          { name: 'Eine Website mit Seiten für Ihre Leistungen', why: 'Sie bestätigt Google, was im Profil steht.' },
        ],
      },
    ],
    factorsNote: 'Wie nah ein Kunde an Ihrem Betrieb ist, können Sie nicht ändern. Alles andere auf dieser Liste schon.',
    faq: [
      { q: 'Kostet das Google-Profil selbst etwas?', a: 'Nein. Die 149 € sind für unsere Arbeit.' },
      { q: 'Ich habe kein Büro, ich fahre zu den Kunden.', a: 'Kein Problem: Wir hinterlegen Ihr Einsatzgebiet. Ihre Privatadresse muss nicht sichtbar sein.' },
      { q: 'Garantieren Sie Platz 1?', a: 'Nein. Den Platz auf der Karte kann man weder bei uns noch bei Google kaufen. Er hängt davon ab, wo der Suchende ist, wie vollständig das Profil ist und wie viele Bewertungen Sie haben. Das Erste können wir nicht ändern, am Zweiten und Dritten arbeiten wir.' },
      { q: 'Kann ich Bewertungen kaufen, damit es schneller geht?', a: 'Nein. Für gefälschte Bewertungen kann Google das Profil sperren. Es hilft nur eines: echte Kunden regelmäßig fragen.' },
      { q: 'Muss ich danach etwas zahlen?', a: 'Nein. Ein Abo gibt es nur, wenn Sie eine Website oder Social Media möchten.' },
    ],
    final: { text: 'Prüfen Sie, wie man Sie auf der Karte sieht', button: 'Mein Profil prüfen' },
  },
  'website-google-suche': {
    title: 'Google baut seine Antwort aus allem, was es über Sie findet',
    sub: 'Wir sorgen dafür, dass Google Sie findet und jede Kundenfrage beantworten kann.',
    priceLink: 'Website ab 30 € im Monat',
    problem: {
      title: 'Google zeigt den, über den es sich am sichersten ist',
      text: 'Google sammelt alles, was es über einen Betrieb findet: Website, Google-Profil, Bewertungen, Verzeichnisse. Nach oben kommt, bei wem Google vier Dinge sicher versteht:',
      points: ['welche Leistungen es gibt, jede auf eigener Seite', 'in welchem Ort und welcher Region', 'dass die Angaben überall gleich sind', 'dass der Betrieb aktiv ist und man ihm trauen kann'],
      outro: 'Eine Website, die einmal gebaut und dann vergessen wurde, liefert Google keine Antworten. Dann zeigt Google einen anderen Betrieb, auch wenn Ihre Seite schön aussieht.',
      visual: 'serp',
    },
    article: { href: '/ratgeber/wie-funktioniert-lokales-seo', label: 'Wie wählt Google aus, wen es zeigt? Im Ratgeber erklärt' },
    layers: {
      title: 'So sieht die Google-Suche heute aus',
      intro: 'Unter einer Suche wie „Elektriker Frankfurt“ stehen heute vier Dinge. Google füllt sie aus allem, was es über Sie findet. Ihre Website ist dabei die Quelle, die Sie selbst in der Hand haben.',
      items: [
        { kind: 'ads', name: 'Anzeigen', what: 'Bezahlte Plätze ganz oben, markiert mit „Gesponsert“.', source: 'Hilft sofort, aber nur, solange Sie zahlen.' },
        { kind: 'ai', name: 'KI-Übersicht', what: 'Eine fertige Antwort von Google: Preise, Tipps, oft schon Namen von Betrieben. Dazu der KI-Modus: Suche im Chat.', source: 'Woher: Seiten, die die Frage klar beantworten, Bewertungen und Verzeichnisse.' },
        { kind: 'map', name: 'Karte mit drei Betrieben', what: 'Sterne, Bewertungen, „Jetzt geöffnet“, Button „Anrufen“. Viele entscheiden schon hier.', source: 'Woher: Google-Profil, Bewertungen und die Nähe zum Suchenden.' },
        { kind: 'links', name: 'Websites und Verzeichnisse', what: 'Klassische Treffer, gemischt mit Gelbe Seiten, MyHammer, YouTube und Foren.', source: 'Woher: Ihre Website, am besten eine eigene Seite für jede Leistung und jeden Ort.' },
      ],
    },
    needsTitle: 'Was Google über Ihre Website wissen muss, um Sie zu zeigen',
    factors: [
      {
        title: 'Welche Leistungen Sie anbieten',
        items: [
          { name: 'Eine eigene Seite für jede Leistung', why: 'Mit Ablauf, Dauer und Preis ab. Eine Seite „Alle Elektroarbeiten“ reicht Google nicht.' },
          { name: 'Klare Überschriften und Seitentitel', why: 'Damit Google auf einen Blick sieht, worum es auf der Seite geht.' },
          { name: 'Antworten auf Fragen Ihrer Kunden', why: 'Artikel zu Kosten, Dauer und Förderung. Genau das zitiert Google in der KI-Übersicht.' },
          { name: 'Fotos echter Arbeiten', why: 'Eigene Bilder statt Fotos aus dem Internet.' },
        ],
      },
      {
        title: 'Wo Sie arbeiten',
        items: [
          { name: 'Ort und Region im Text', why: 'Auf jeder Leistungsseite steht, wo Sie diese Leistung anbieten.' },
          { name: 'Eigene Seiten für wichtige Orte', why: 'Wenn Sie in mehreren Städten arbeiten.' },
          { name: 'Adresse und Einsatzgebiet bei Kontakt und im Impressum', why: 'Genau so wie im Google-Profil.' },
          { name: 'Ein verknüpftes Google-Profil', why: 'Die Karte mit drei Betrieben nimmt ihre Daten von dort.' },
        ],
      },
      {
        title: 'Ob die Angaben überall gleich sind',
        items: [
          { name: 'Gleicher Name, Adresse und Telefon überall', why: 'Website, Google-Profil, Verzeichnisse. Widersprechen sie sich, traut Google keinem.' },
          { name: 'Gleiche Leistungen überall', why: 'Was auf der Website steht, steht auch im Google-Profil.' },
          { name: 'Einträge in Verzeichnissen', why: 'Gelbe Seiten, Das Örtliche, 11880 und die Portale Ihrer Branche.' },
          { name: 'Strukturierte Daten auf der Website', why: 'Eine maschinenlesbare Visitenkarte im Code der Seite.' },
        ],
      },
      {
        title: 'Ob man Ihnen trauen kann',
        items: [
          { name: 'Eine schnelle Website, die auf dem Handy funktioniert', why: 'Die meisten suchen unterwegs. Langsame Seiten verlieren Kunden und Plätze.' },
          { name: 'Sicher und vollständig', why: 'HTTPS, Impressum und Datenschutz. Ohne das wirkt ein Betrieb unseriös.' },
          { name: 'Bewertungen und Nachweise auf der Seite', why: 'Meisterbrief, Zertifikate, echte Kundenstimmen.' },
          { name: 'Regelmäßig neue Inhalte', why: 'Eine Website, die sich nicht verändert, wirkt verlassen.' },
          { name: 'Links von anderen Seiten', why: 'Wenn Partner, Presse und Portale auf Sie verlinken, vertraut Google Ihnen mehr.' },
        ],
      },
    ],
    factorsNote: 'Je mehr davon stimmt, desto öfter zeigt Google Sie. Einen festen Platz kann niemand versprechen.',
    faq: [
      { q: 'Wozu eine Website, wenn Google die Antwort selbst zeigt?', a: 'Weil Google sie irgendwoher nehmen muss. Die KI-Übersicht zitiert Seiten, die eine Frage klar beantworten, und verlinkt sie. Ihre Website ist der einzige Ort, an dem Sie selbst bestimmen, was dort steht.' },
      { q: 'Ich habe schon eine Website. Wozu eine neue?', a: 'Eine neue ist nicht nötig. Wir prüfen zuerst Ihre: Bringt sie schon Kunden, sagen wir Ihnen das. Wenn nicht, verbessern wir, was sie bremst.' },
      { q: 'Brauche ich eine Website, wenn ich ein Google-Profil habe?', a: 'Für den Anfang reicht das Profil, es füllt die Karte. Für die KI-Übersicht und die Suche nach einzelnen Leistungen braucht Google mehr Text, als in ein Profil passt. Diese Quelle ist Ihre Website.' },
      { q: 'Wann sehe ich Ergebnisse?', a: 'Die ersten Seiten erscheinen nach einigen Wochen in der Suche, spürbar mehr Anfragen kommen nach einigen Monaten.' },
      { q: 'Wohin gehen die Anfragen?', a: 'Direkt an Ihre E-Mail-Adresse.' },
    ],
    final: { text: 'Prüfen Sie, ob Google Ihre Website findet', button: 'Meine Website prüfen' },
  },
  'social-media': {
    title: 'In sozialen Netzwerken sehen Kunden Menschen',
    sub: 'Wir erarbeiten Ihre Inhalte und betreuen Ihre Social-Media-Kanäle, zeigen Ihr Team und Ihre Arbeit: Wir richten Ihre Profile so ein, dass man Sie in den sozialen Netzwerken und bei Google findet.',
    priceLink: 'Betreuung Ihres Kanals mit 3 Beiträgen pro Woche: 199 € im Monat',
    problem: {
      title: 'Der Kunde hat Sie schon gefunden. Jetzt prüft er Sie',
      text: 'Jemand findet Sie auf Instagram, und dort ist der letzte Beitrag von vorletztem Jahr. Bevor man anruft, will man im Profil sehen:',
      points: ['eine klare Kopfzeile: wer Sie sind, was Sie machen, wo und wie man Sie erreicht', 'dass der Betrieb gerade arbeitet', 'wer dahintersteht', 'echte Arbeiten und Ergebnisse', 'dasselbe Bild wie bei Google und auf der Website'],
      outro: 'Social Media bringt selten von allein Aufträge. Aber es entscheidet, ob jemand anruft, der Sie bei Google schon gefunden hat.',
      visual: 'social',
    },
    article: { href: '/ratgeber/brauchen-handwerker-instagram', label: 'Brauchen Handwerker überhaupt Instagram? Im Ratgeber erklärt' },
    needsTitle: 'Was Ihr Profil braucht, damit man Sie anruft',
    factors: [
      {
        title: 'Eine klare Kopfzeile',
        items: [
          { name: 'Ein Name, unter dem man Sie findet', why: 'Betriebsname und Gewerk, zum Beispiel „Muster Elektrotechnik Siegen“.' },
          { name: 'Eine Bio in einem Satz', why: 'Was Sie machen und wo. Keine Werbesprüche.' },
          { name: 'Die richtige Kategorie', why: 'Damit das Netzwerk Sie bei passenden Suchen zeigt.' },
          { name: 'Kontakt-Buttons und Link', why: 'Anrufen, Nachricht schreiben, zur Website: mit einem Tipp.' },
          { name: 'Highlights', why: 'Leistungen, Arbeiten und Bewertungen, die oben im Profil bleiben.' },
        ],
      },
      {
        title: 'Dass Sie gerade arbeiten',
        items: [
          { name: 'Regelmäßige Beiträge', why: 'Dreimal pro Woche. Ein Profil ohne neue Beiträge wirkt wie geschlossen.' },
          { name: 'Stories aus dem Alltag', why: 'Kurz und ungeschnitten: unterwegs, beim Kunden, in der Werkstatt.' },
          { name: 'Kurze Videos', why: 'Die Netzwerke zeigen Videos öfter als Fotos.' },
          { name: 'Antworten auf Kommentare und Nachrichten', why: 'Wer schnell antwortet, bekommt den Auftrag.' },
        ],
      },
      {
        title: 'Wer dahintersteht',
        items: [
          { name: 'Gesichter', why: 'Sie und Ihr Team. Man will wissen, wer ins Haus kommt.' },
          { name: 'Ihre Geschichte', why: 'Seit wann es Sie gibt und was Ihnen bei der Arbeit wichtig ist.' },
          { name: 'Auch ohne Kamera möglich', why: 'Dann zeigen Hände, Werkzeug und Fahrzeug, wer hier arbeitet.' },
        ],
      },
      {
        title: 'Echte Arbeiten und ein Bild überall',
        items: [
          { name: 'Vorher und nachher', why: 'Erklärt Qualität besser als jeder Werbespruch.' },
          { name: 'Kurze Erklärungen zur Arbeit', why: 'Was gemacht wurde und warum. Das beantwortet gleich die Fragen künftiger Kunden.' },
          { name: 'Bewertungen zeigen', why: 'Echte Kundenstimmen als Beitrag oder Highlight.' },
          { name: 'Gleicher Name, Logo und Fotos überall', why: 'Wer Sie bei Google und auf Instagram sieht, erkennt denselben Betrieb.' },
          { name: 'Link zu Website und Google-Profil', why: 'Damit man vom Profil direkt zu Ihnen findet.' },
        ],
      },
    ],
    factorsNote: 'Entscheidend ist die Regelmäßigkeit: lieber dreimal pro Woche ehrlich als einmal im Monat perfekt.',
    faq: [
      { q: 'Muss ich selbst vor die Kamera?', a: 'Nicht unbedingt. Arbeiten, Werkzeug und Team zeigen auch die Menschen hinter dem Betrieb.' },
      { q: 'Bringt Social Media mir Aufträge?', a: 'Direkt eher selten. Es überzeugt die, die Sie bei Google schon gefunden haben, dass es Sie wirklich gibt und man Sie anrufen kann.' },
      { q: 'Ich habe noch gar kein Profil.', a: 'Dann bauen wir es von null auf: Konto anlegen, Profil und Kopfzeile einrichten, die ersten Beiträge vorbereiten.' },
      { q: 'Ein Profil gibt es, aber es ist eingeschlafen.', a: 'Wir sehen es uns zuerst genau an, räumen auf und bauen darauf auf. Follower und bisherige Beiträge bleiben erhalten.' },
      { q: 'Welchen Kanal betreuen Sie?', a: 'Den, auf dem Ihre Kunden sind: Instagram, Facebook, TikTok, LinkedIn oder Threads. Welcher passt, klären wir im ersten Gespräch. Weitere Kanäle kommen auf Wunsch gegen Aufpreis dazu. Für TikTok braucht es kurze Videos im Hochformat. Wie Sie sie mit dem Handy drehen, zeigen wir Ihnen.' },
      { q: 'Wie oft wird gepostet?', a: 'Dreimal pro Woche ein Beitrag oder ein kurzes Video und jeden Tag drei Stories, wo der Kanal sie hat. Den Plan für den Monat geben Sie vorher frei.' },
      { q: 'Geht auch nur Social Media, ohne Website?', a: 'Ja, für 199 € im Monat.' },
      { q: 'Und wenn wir nichts zu zeigen haben?', a: 'Doch: Jeder Einsatz ist ein „Vorher und nachher“, jede Kundenfrage ein Thema für einen Beitrag.' },
    ],
    final: { text: 'Menschen wählen Menschen. Zeigen Sie Ihre', button: 'Meine Kanäle prüfen' },
  },
}

/** Icons der Karten „Was Sie brauchen“ — je Leistungsseite in der Reihenfolge von `needs`. */
type NeedIconKind = 'page' | 'data' | 'star' | 'chart' | 'list' | 'camera' | 'shield' | 'chat' | 'refresh' | 'calendar' | 'users'
const NEED_ICONS: Record<string, NeedIconKind[]> = {
  'ki-sichtbarkeit': ['page', 'list', 'star', 'data'],
  'google-unternehmensprofil': ['list', 'chat', 'camera', 'shield'],
  'website-google-suche': ['page', 'list', 'data', 'shield'],
  'social-media': ['list', 'calendar', 'users', 'camera'],
}
function NeedIcon({ kind }: { kind: NeedIconKind }) {
  const p = { width: 22, height: 22, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true }
  switch (kind) {
    case 'page': return <svg {...p}><path d="M7 3h7l5 5v13H7z" /><path d="M14 3v5h5M10 13h6M10 17h6" /></svg>
    case 'data': return <svg {...p}><rect x="3" y="5" width="18" height="14" rx="3" /><path d="M7 10h6M7 14h10" /></svg>
    case 'star': return <svg {...p}><path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z" /></svg>
    case 'chart': return <svg {...p}><path d="M5 19V10M11 19V5M17 19v-7M3 19h18" /></svg>
    case 'list': return <svg {...p}><rect x="4" y="3" width="16" height="18" rx="3" /><path d="M8 8.5l1.5 1.5L12 7.5M8 14.5l1.5 1.5 2.5-2.5M14.5 9h2M14.5 15h2" /></svg>
    case 'camera': return <svg {...p}><path d="M4 8h3l1.5-2.5h7L17 8h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></svg>
    case 'shield': return <svg {...p}><path d="M12 3l7 3v5.5c0 4.5-3 8-7 9.5-4-1.5-7-5-7-9.5V6z" /><path d="M9 12l2 2 4-4" /></svg>
    case 'chat': return <svg {...p}><path d="M4 5h16v11H9l-5 4z" /><path d="M8 9.5h8M8 12.5h5" /></svg>
    case 'refresh': return <svg {...p}><path d="M20 11a8 8 0 0 0-14.3-4.9L4 8" /><path d="M4 4v4h4" /><path d="M4 13a8 8 0 0 0 14.3 4.9L20 16" /><path d="M20 20v-4h-4" /></svg>
    case 'calendar': return <svg {...p}><rect x="3.5" y="5" width="17" height="15" rx="3" /><path d="M3.5 10h17M8 3v4M16 3v4" /></svg>
    case 'users': return <svg {...p}><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c0-3.6 2.9-6.5 6.5-6.5s6.5 2.9 6.5 6.5" /><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 13.8c2.1.8 3.5 3 3.5 6.2" /></svg>
  }
}

/** Ikonen der Ebenen auf der Google-Ergebnisseite. */
function SerpLayerIcon({ kind }: { kind: 'ads' | 'ai' | 'map' | 'links' }) {
  if (kind === 'ai') return <ChannelIcon kind="ki" />
  if (kind === 'map') return <ChannelIcon kind="maps" />
  if (kind === 'links') return <ChannelIcon kind="website" />
  return <svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M4 10v4h3l6 4V6L7 10z" /><path d="M16.5 9a4 4 0 0 1 0 6" /></svg>
}

/** Schema einer heutigen Google-Ergebnisseite: Anzeige · KI-Übersicht · Karte · Links. */
function SerpLayersVisual() {
  const line = (w: string, h = 9) => <div aria-hidden style={{ width: w, height: h, borderRadius: 6, backgroundColor: 'var(--divider)' }} />
  const tag = (kind: 'ads' | 'ai' | 'map' | 'links') => <span aria-hidden style={{ position: 'absolute', right: 12, top: 12, width: 30, height: 30, borderRadius: 10, backgroundColor: '#fff', color: 'var(--electric)', display: 'grid', placeItems: 'center', boxShadow: '0 4px 12px rgba(16,17,20,0.08)' }}><span style={{ transform: 'scale(0.75)', display: 'grid' }}><SerpLayerIcon kind={kind} /></span></span>
  return (
    <div className="d-card" style={{ overflow: 'hidden' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '16px 18px', borderBottom: '1px solid var(--divider)' }}>
        <GLogo />
        <span style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: '9px 16px', borderRadius: 999, border: '1px solid var(--border)', fontSize: 14.5 }}>
          Elektriker Frankfurt <ChannelIcon kind="search" size={16} />
        </span>
      </div>
      <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ position: 'relative', padding: '12px 14px', borderRadius: 14, border: '1px solid var(--border)' }}>
          {tag('ads')}
          <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 6 }}>Gesponsert</div>
          {line('55%')}
        </div>
        <div style={{ position: 'relative', padding: '12px 14px', borderRadius: 14, backgroundColor: 'var(--brand-soft)' }}>
          {tag('ai')}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, fontWeight: 600, color: 'var(--electric)', marginBottom: 8 }}><ChannelIcon kind="ki" size={14} />KI-Übersicht</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>{line('92%')}{line('80%')}{line('64%')}</div>
        </div>
        <div style={{ position: 'relative', borderRadius: 14, border: '1px solid var(--border)', overflow: 'hidden' }}>
          {tag('map')}
          <div aria-hidden style={{ position: 'relative', height: 64, backgroundColor: '#EEEDEA', backgroundImage: 'linear-gradient(#F7F6F4 6px, transparent 6px), linear-gradient(90deg, #F7F6F4 6px, transparent 6px)', backgroundSize: '64px 48px' }}>
            <div style={{ position: 'absolute', left: '22%', top: 12 }}><PinD size={18} filled /></div>
            <div style={{ position: 'absolute', left: '50%', top: 22 }}><PinD size={18} filled /></div>
            <div style={{ position: 'absolute', left: '72%', top: 8 }}><PinD size={18} filled /></div>
          </div>
          <div style={{ padding: '10px 14px', display: 'flex', flexDirection: 'column', gap: 8 }}>
            {['Elektro Becker', 'Schmidt Elektrotechnik', 'Voltwerk'].map(n => (
              <div key={n} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: 700 }}>{n}<span style={{ color: '#E9A100' }}>★★★★★</span></div>
            ))}
          </div>
        </div>
        <div style={{ position: 'relative', padding: '12px 14px', borderRadius: 14, border: '1px dashed #D9D6D0', display: 'flex', flexDirection: 'column', gap: 7 }}>
          {tag('links')}
          {line('35%', 8)}{line('70%', 11)}{line('50%', 8)}{line('62%', 11)}
        </div>
      </div>
    </div>
  )
}

/** Visual im Problem-Block — je Kanal ein kleines Mockup. */
function ProblemVisual({ kind }: { kind: ServiceContent['problem']['visual'] }) {
  const muted: React.CSSProperties = { fontSize: 13, color: 'var(--muted)' }
  if (kind === 'chat') {
    return (
      <div className="d-card" style={{ padding: 'clamp(20px, 2.4vw, 28px)', display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ alignSelf: 'flex-end', maxWidth: 320, backgroundColor: 'var(--ink)', color: '#fff', borderRadius: '18px 18px 4px 18px', padding: '12px 16px', fontSize: 15, lineHeight: 1.5 }}>
          Kannst du mir einen Elektriker in Berlin empfehlen?
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
          <IconTile kind="ki" small />
          <div style={{ flex: 1 }}>
            <p style={{ margin: '0 0 10px', fontSize: 15, lineHeight: 1.55 }}>Gern, diese Betriebe werden häufig empfohlen:</p>
            {['Elektro Becker', 'Schmidt Elektrotechnik', 'Voltwerk Berlin'].map(n => (
              <div key={n} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '9px 12px', marginBottom: 6, borderRadius: 12, backgroundColor: 'var(--bone)', fontSize: 14.5, fontWeight: 700 }}>
                <span aria-hidden style={{ color: '#E9A100' }}>★</span>{n}
              </div>
            ))}
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px', borderRadius: 12, border: '1px dashed #D9D6D0', fontSize: 14 }}>
          <span aria-hidden style={{ width: 9, height: 9, borderRadius: '50%', backgroundColor: '#E5484D' }} />
          <span><strong>Ihr Betrieb</strong> <span style={muted}>· nicht genannt</span></span>
        </div>
      </div>
    )
  }
  if (kind === 'map') {
    const rows = [
      { n: 'Elektro Becker', r: '4,8', c: 60, extra: 'Fotos · Geöffnet bis 22:00', strong: true },
      { n: 'Schmidt Elektrotechnik', r: '4,5', c: 23, extra: 'Fotos · Geöffnet', strong: false },
    ]
    return (
      <div className="d-card" style={{ overflow: 'hidden' }}>
        <div aria-hidden style={{ position: 'relative', height: 150, backgroundColor: '#EEEDEA', backgroundImage: 'linear-gradient(#F7F6F4 8px, transparent 8px), linear-gradient(90deg, #F7F6F4 8px, transparent 8px)', backgroundSize: '96px 80px' }}>
          <div style={{ position: 'absolute', left: '22%', top: 30 }}><PinD size={30} filled /></div>
          <div style={{ position: 'absolute', left: '58%', top: 58 }}><PinD size={30} filled /></div>
          <div style={{ position: 'absolute', left: '80%', top: 26 }}><PinD size={30} opacity={0.5} /></div>
        </div>
        <div style={{ padding: 'clamp(16px, 2vw, 22px)', display: 'flex', flexDirection: 'column', gap: 8 }}>
          {rows.map(x => (
            <div key={x.n} style={{ padding: '12px 14px', borderRadius: 14, border: `1px solid ${x.strong ? '#D9D6D0' : 'var(--border)'}`, backgroundColor: x.strong ? 'var(--brand-soft)' : '#fff' }}>
              <div style={{ fontWeight: 600, fontSize: 15 }}>{x.n}</div>
              <div style={muted}><span style={{ color: '#E9A100' }}>★</span> {x.r} ({x.c}) · {x.extra}</div>
            </div>
          ))}
          <div style={{ padding: '12px 14px', borderRadius: 14, border: '1px dashed #D9D6D0' }}>
            <div style={{ fontWeight: 600, fontSize: 15 }}>Ihr Betrieb</div>
            <div style={muted}>Nur Adresse · keine Fotos · keine Bewertungen</div>
          </div>
        </div>
      </div>
    )
  }
  if (kind === 'serp') {
    return (
      <div className="d-card" style={{ overflow: 'hidden' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '16px 20px', borderBottom: '1px solid var(--divider)' }}>
          <GLogo />
          <span style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: '10px 16px', borderRadius: 999, border: '1px solid var(--border)', fontSize: 14.5 }}>
            Wallbox installieren Bremen <ChannelIcon kind="search" size={16} />
          </span>
        </div>
        <div style={{ padding: 'clamp(16px, 2vw, 22px)', display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ padding: '14px 16px', borderRadius: 14, backgroundColor: 'var(--bone)' }}>
            <div style={muted}>voltwerk-bern.ch › wallbox</div>
            <div style={{ fontWeight: 600, fontSize: 16.5, color: 'var(--electric)', margin: '2px 0 4px' }}>Wallbox-Installation in Bremen: Kosten, Ablauf, Förderung</div>
            <div style={{ fontSize: 13.5, color: 'var(--muted)', lineHeight: 1.5 }}>Mitbewerber mit einer eigenen Seite genau zu dieser Leistung.</div>
          </div>
          <div aria-hidden style={{ padding: '4px 16px' }}>
            <div style={{ width: '40%', height: 9, borderRadius: 5, backgroundColor: 'var(--divider)', marginBottom: 8 }} />
            <div style={{ width: '70%', height: 12, borderRadius: 6, backgroundColor: 'var(--divider)' }} />
          </div>
          <div style={{ padding: '14px 16px', borderRadius: 14, border: '1px dashed #D9D6D0' }}>
            <div style={muted}>ihr-betrieb.de</div>
            <div style={{ fontWeight: 600, fontSize: 16, margin: '2px 0 4px' }}>Alle Elektroarbeiten</div>
            <div style={{ fontSize: 13.5, color: 'var(--muted)' }}>Ihre Website: weit unten, weil es keine Seite zur Wallbox gibt.</div>
          </div>
        </div>
      </div>
    )
  }
  // social
  const Tile = ({ bg }: { bg: string }) => <span aria-hidden style={{ aspectRatio: '1', borderRadius: 8, backgroundColor: bg }} />
  const Profile = ({ name, note, fresh }: { name: string; note: string; fresh: boolean }) => (
    <div className="d-card" style={{ padding: 16, opacity: fresh ? 1 : 0.7 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
        <span aria-hidden style={{ width: 34, height: 34, borderRadius: '50%', backgroundColor: fresh ? 'var(--electric)' : '#C9C9D6' }} />
        <span><span style={{ display: 'block', fontWeight: 600, fontSize: 14 }}>{name}</span><span style={muted}>{note}</span></span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 4 }}>
        {(fresh ? ['#F0EEEA', '#E6F4EE', '#FFF1DE', '#E6F4EE', '#F0EEEA', '#FFF1DE'] : ['#ECEAE6', '#ECEAE6', '#ECEAE6']).map((c, i) => <Tile key={i} bg={c} />)}
      </div>
    </div>
  )
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 14, alignItems: 'start' }}>
      <Profile name="ihr_betrieb" note="Letzter Beitrag: 2023" fresh={false} />
      <Profile name="elektro_becker" note="Neuer Beitrag vor 2 Tagen" fresh />
    </div>
  )
}

function ServicePage({ slug }: { slug: string }) {
  const data = servicePages.find(s => s.slug === slug)
  const content = SERVICE_CONTENT[slug]
  const [faqOpen, setFaqOpen] = useState<number | null>(0)
  const moduleLabel = modules.find(m => m.slug === slug)?.label
  usePageMeta(
    data ? `${SERVICE_SEO_TITLE[slug] ?? content?.title ?? data.heroTitle} | OrtsFuchs` : 'Leistung nicht gefunden | OrtsFuchs',
    data ? (content?.sub ?? data.heroSubtitle) : 'Diese Leistungsseite existiert nicht.',
  )

  if (!data || !content) {
    return (
      <>
        <Nav />
        <main id="inhalt" style={{ padding: '180px var(--rx-edge) 120px' }}>
          <div style={{ ...SHELL }}>
          <h1 className="display" style={{ fontSize: 30, marginBottom: 14 }}>{accent('Leistung nicht gefunden')}</h1>
          <a href="/leistungen" className="d-link">← Zurück zu den Leistungen</a>
          </div>
        </main>
        <Footer />
      </>
    )
  }

  const toForm = () => {
    const el = document.getElementById('check-form')
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    window.setTimeout(() => (el?.querySelector('input') as HTMLInputElement | null)?.focus({ preventScroll: true }), 500)
  }
  const sec: React.CSSProperties = { padding: 'var(--sec-y, 110px) var(--rx-edge)', position: 'relative', overflow: 'hidden' }

  return (
    <>
      <Nav />
      <main id="inhalt">
      <JsonLd data={{
        '@context': 'https://schema.org',
        '@type': 'Service',
        name: moduleLabel ?? content.title,
        description: content.sub,
        serviceType: data.kicker,
        areaServed: ['Germany'],
        provider: { '@type': 'ProfessionalService', '@id': siteOrigin() + '/#organization', name: SITE_NAME },
        offers: (SERVICE_PACKAGES[slug]?.items ?? []).map(id => {
          const it = priceItem(id)
          return { '@type': 'Offer', name: it.name, price: it.price, priceCurrency: 'EUR' }
        }),
      }} />
      <JsonLd data={{
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: content.faq.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
      }} />

      {/* 1 — Hero + Check-Formular */}
      <PageCrumbs items={[{ label: 'Start', href: '/' }, { label: 'Wo man Sie sucht', href: '/leistungen' }, { label: moduleLabel ?? content.title }]} />
      <section style={{ backgroundColor: 'var(--bone)', color: 'var(--ink)', padding: `${AFTER_CRUMBS} var(--rx-edge) clamp(70px, 8vw, 110px)`, position: 'relative', overflow: 'hidden' }}>
        <MapBackdrop fade="left" shift={120} pins={false} />
        <div style={{ ...SHELL, position: 'relative' }}>
          <div className="svc-hero" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.45fr) minmax(0, 0.8fr)', gap: 'clamp(28px, 4vw, 56px)', alignItems: 'center' }}>
            <div>
              <h1 className="display" style={{ fontSize: 'clamp(36px, 4.6vw, 64px)', lineHeight: 1.03, letterSpacing: '-0.04em', marginBottom: 24 }}>{accent(content.title)}</h1>
              <p className="lead" style={{ color: 'var(--muted)', maxWidth: 600, margin: '0 0 26px' }}>{content.sub}</p>
              {SERVICE_PACKAGES[slug] && <a href="#pakete" className="d-link" style={{ fontSize: 15.5 }}>{content.priceLink} <span className="arw">↓</span></a>}
            </div>
            <div id="check-form" style={{ position: 'relative', scrollMarginTop: 120 }}>
              <RingsBackdrop size={560} style={{ left: '50%', top: '50%', transform: 'translate(-50%,-50%)' }} />
              <div className="d-card" style={{ position: 'relative', zIndex: 5, padding: 'clamp(24px, 3vw, 36px)' }}>
                <BrandChips ids={SERVICE_CHECK_BRANDS[slug] ?? []} />
                <h2 className="display" style={{ fontSize: 'clamp(22px, 2.2vw, 28px)', lineHeight: 1.15, margin: '0 0 20px' }}>{accent(data.ctaTitle)}</h2>
                <CompanySearch variant="plain" buttonLabel={SERVICE_CHECK_BUTTON[slug]} placeholder="Name Ihres Unternehmens und Ort" />
                {SERVICE_CONSULT[slug] && (
                  <p style={{ fontSize: 14, lineHeight: 1.6, color: 'var(--muted)', margin: '16px 0 0' }}>
                    <span>{SERVICE_CONSULT[slug].lead}</span>{' '}
                    <a href={`/fragebogen?from=${slug}`} className="d-link" style={{ fontWeight: 700 }}>{SERVICE_CONSULT[slug].link} <span className="arw">→</span></a>
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
        <style>{`@media (max-width: 900px) { .svc-hero, .svc-two { grid-template-columns: minmax(0, 1fr) !important; } .svc-needs, .svc-pts, .svc-pk, .svc-pk-wide, .audit-grid { grid-template-columns: minmax(0, 1fr) !important; } .svc-pk-list { border-left: 0 !important; padding-left: 0 !important; } .footer-grid { grid-template-columns: 1fr 1fr !important; } }`}</style>
      </section>

      {/* 2 — Problem: Überschrift mittig · Text + Visual · Ratgeber-Link mittig (Stil der Startseite) */}
      <section style={{ ...sec, backgroundColor: 'var(--paper)' }}>
        <DotsCorner style={{ right: -80, top: -60 }} />
        <div style={{ ...SHELL, position: 'relative' }}>
          <div style={{ textAlign: 'center', maxWidth: 900, margin: '0 auto' }}>
            <Reveal delay={0.05}><h2 className="display h-md" style={{ margin: '18px 0 0' }}>{accent(content.problem.title)}</h2></Reveal>
          </div>
          <div className="svc-two" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: 'clamp(36px, 6vw, 88px)', alignItems: 'center', marginTop: 'clamp(40px, 5vw, 72px)' }}>
            <Reveal delay={0.1}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 26 }}>
                <p style={{ fontSize: 'clamp(18px, 1.6vw, 21px)', lineHeight: 1.6, color: 'var(--ink)', fontWeight: 500, margin: 0 }}>{content.problem.text}</p>
                {content.problem.points && (
                  <div className="svc-pts" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 12 }}>
                    {content.problem.points.map((p, i, arr) => (
                      <div key={p} style={{ gridColumn: arr.length % 2 === 1 && i === arr.length - 1 ? '1 / -1' : undefined, display: 'flex', gap: 12, alignItems: 'center', padding: '14px 16px', borderRadius: 16, backgroundColor: 'var(--bone)' }}>
                        {checkIcon()}<span style={{ fontSize: 15.5, lineHeight: 1.4, fontWeight: 700 }}>{p}</span>
                      </div>
                    ))}
                  </div>
                )}
                <p className="display" style={{ fontSize: 'clamp(19px, 1.8vw, 24px)', lineHeight: 1.4, margin: 0 }}>{content.problem.outro}</p>
              </div>
            </Reveal>
            <Reveal delay={0.15} style={{ position: 'relative' }}>
              <div aria-hidden style={{ position: 'absolute', left: '50%', top: '50%', width: 250, height: 250, transform: 'translate(-50%,-50%)', borderRadius: '50%', backgroundColor: '#F3F1EE' }} />
              <RingsBackdrop size={580} style={{ left: '50%', top: '50%', transform: 'translate(-50%,-50%)' }} />
              <div style={{ position: 'relative' }}><ProblemVisual kind={content.problem.visual} /></div>
            </Reveal>
          </div>
          {content.article && (
            <Reveal delay={0.2}>
              <div style={{ textAlign: 'center', marginTop: 'clamp(36px, 4vw, 56px)' }}>
                <a href={content.article.href} className="d-link" style={{ fontSize: 16 }}>{content.article.label} <span className="arw">→</span></a>
              </div>
            </Reveal>
          )}
        </div>
      </section>

      {/* 2b — So sieht Google heute aus (nur wenn content.layers) */}
      {content.layers && (
        <section style={{ ...sec, backgroundColor: 'var(--bone)', paddingBottom: 0 }}>
          <div style={{ ...SHELL, position: 'relative' }}>
            <div style={{ textAlign: 'center', maxWidth: 860, margin: '0 auto' }}>
              <Reveal delay={0.05}><h2 className="display h-md" style={{ margin: '18px 0 16px' }}>{accent(content.layers.title)}</h2></Reveal>
              <Reveal delay={0.1}><p style={{ fontSize: 'clamp(16px, 1.3vw, 18px)', lineHeight: 1.65, color: 'var(--muted)', margin: 0 }}>{content.layers.intro}</p></Reveal>
            </div>
            <div className="svc-two" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 0.9fr) minmax(0, 1.1fr)', gap: 'clamp(32px, 5vw, 72px)', alignItems: 'center', marginTop: 'clamp(40px, 5vw, 64px)' }}>
              <Reveal delay={0.1}><SerpLayersVisual /></Reveal>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {content.layers.items.map((it, i) => (
                  <Reveal key={it.kind} delay={0.05 * i}>
                    <div className="d-card" style={{ display: 'flex', gap: 18, alignItems: 'flex-start', padding: 'clamp(18px, 2vw, 24px)' }}>
                      <span className="d-tile" aria-hidden><SerpLayerIcon kind={it.kind} /></span>
                      <div>
                        <h3 className="display" style={{ fontSize: 'clamp(18px, 1.5vw, 20px)', lineHeight: 1.25, margin: '2px 0 6px' }}>{it.name}</h3>
                        <p style={{ fontSize: 15.5, lineHeight: 1.6, margin: '0 0 6px' }}>{it.what}</p>
                        <p style={{ fontSize: 14.5, lineHeight: 1.55, color: it.kind === 'links' ? 'var(--electric)' : 'var(--muted)', fontWeight: it.kind === 'links' ? 700 : 500, margin: 0 }}>{it.source}</p>
                      </div>
                    </div>
                  </Reveal>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 3 — Was Sie brauchen — und wobei wir helfen: großes Brand-Soft-Panel mit Stadtplan */}
      <section style={{ backgroundColor: 'var(--bone)', padding: 'var(--sec-y, 110px) var(--rx-edge)' }}>
        <div className="d-panel" style={{ ...SHELL, backgroundColor: 'var(--brand-soft)', padding: 'clamp(48px, 7vw, 104px) clamp(20px, 6vw, 100px) clamp(44px, 6vw, 96px)' }}>
          {/* Recto: ruhige Fläche statt Stadtplan-Kacheln. */}
          <div style={{ position: 'relative' }}>
            <div style={{ textAlign: 'center', maxWidth: 920, margin: '0 auto' }}>
              <Reveal delay={0.05}><h2 className="display h-md" style={{ margin: '18px 0 0' }}>{accent(content.needsTitle)}</h2></Reveal>
              {content.needsIntro && <Reveal delay={0.08}><p style={{ fontSize: 'clamp(16px, 1.3vw, 18px)', lineHeight: 1.65, color: 'var(--muted)', margin: '16px auto 0', maxWidth: 720 }}>{content.needsIntro}</p></Reveal>}
            </div>
            {content.factors && (
              <div className="svc-needs" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 'clamp(14px, 1.8vw, 24px)', marginTop: 'clamp(36px, 4.4vw, 64px)' }}>
                {content.factors.map((g, i) => (
                  <Reveal key={g.title} delay={0.05 * i} style={{ display: 'flex' }}>
                    <div className="d-card" style={{ flex: 1, padding: 'clamp(24px, 2.6vw, 34px)' }}>
                      <div style={{ display: 'flex', gap: 16, alignItems: 'center', marginBottom: 14 }}>
                        <span className="d-tile" aria-hidden><NeedIcon kind={NEED_ICONS[slug]?.[i] ?? 'page'} /></span>
                        <h3 className="display" style={{ fontSize: 'clamp(19px, 1.7vw, 22px)', lineHeight: 1.25, margin: 0 }}>{g.title}</h3>
                      </div>
                      {g.items.map(f => (
                        <div key={f.name} style={{ display: 'flex', gap: 12, alignItems: 'flex-start', padding: '13px 0', borderTop: '1px solid var(--divider)' }}>
                          {checkIcon()}
                          <p style={{ fontSize: 15, lineHeight: 1.55, margin: 0 }}><strong>{f.name}.</strong> <span style={{ color: 'var(--muted)' }}>{f.why}</span></p>
                        </div>
                      ))}
                    </div>
                  </Reveal>
                ))}
              </div>
            )}
            {content.needs && <div className="svc-needs" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 'clamp(14px, 1.8vw, 24px)', marginTop: 'clamp(36px, 4.4vw, 64px)' }}>
              {content.needs.map((n, i) => (
                <Reveal key={n.need} delay={0.05 * i} style={{ display: 'flex' }}>
                  <div className="d-card" style={{ flex: 1, padding: 'clamp(24px, 2.6vw, 34px)', display: 'flex', flexDirection: 'column', gap: 18 }}>
                    <div style={{ display: 'flex', gap: 18, alignItems: 'flex-start' }}>
                      <span className="d-tile" aria-hidden><NeedIcon kind={NEED_ICONS[slug]?.[i] ?? 'page'} /></span>
                      <div>
                        <h3 className="display" style={{ fontSize: 'clamp(19px, 1.7vw, 22px)', lineHeight: 1.25, margin: '4px 0 8px' }}>{n.need}</h3>
                        <p style={{ fontSize: 15.5, lineHeight: 1.6, color: 'var(--muted)', margin: 0 }}>{n.why}</p>
                      </div>
                    </div>
                    <div style={{ marginTop: 'auto', borderTop: '1px solid var(--divider)', paddingTop: 18, display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                      {checkIcon()}
                      <p style={{ fontSize: 15.5, lineHeight: 1.6, margin: 0 }}><strong style={{ color: 'var(--electric)' }}>Wobei wir helfen:</strong> {n.help}</p>
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>}
            <Reveal delay={0.1}>
              <div style={{ display: 'flex', justifyContent: 'center', marginTop: 'clamp(24px, 3vw, 40px)' }}>
                <div className="d-card-flat" style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '12px 22px 12px 12px', borderRadius: 28, maxWidth: 900, boxShadow: '0 10px 30px rgba(16,17,20,0.06)' }}>
                  <span className="d-tile d-tile-sm" aria-hidden style={{ borderRadius: 999 }}><ChannelIcon kind={content.fromYou ? 'social' : 'ki'} size={18} /></span>
                  <p style={{ margin: 0, fontSize: 15.5, lineHeight: 1.55, fontWeight: 600 }}>{content.fromYou ?? content.factorsNote}</p>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* 4 — Preis */}
      <ServicePackages slug={slug} />

      {/* 5 — FAQ */}
      <section style={{ ...sec, backgroundColor: 'var(--paper)' }}>
        <div style={{ ...SHELL, maxWidth: 900 }}>
          <div style={{ textAlign: 'center', marginBottom: 'clamp(32px, 4vw, 56px)' }}>
            <Reveal delay={0.05}><h2 className="display h-md" style={{ marginTop: 16 }}>{accent('Häufige Fragen')}</h2></Reveal>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {content.faq.map((item, i) => {
              const open = faqOpen === i
              return (
                <div key={item.q} className={open ? 'd-card' : 'd-card-flat'} style={{ borderRadius: 20, overflow: 'hidden' }}>
                  <button onClick={() => setFaqOpen(open ? null : i)} aria-expanded={open}
                    style={{ width: '100%', padding: 'clamp(18px, 2vw, 24px) clamp(20px, 2.4vw, 28px)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left', gap: 16, fontFamily: 'inherit' }}>
                    <span style={{ fontWeight: 600, fontSize: 'clamp(16px, 1.4vw, 18px)', color: open ? 'var(--electric)' : 'var(--ink)' }}>{item.q}</span>
                    <span style={{ flexShrink: 0, width: 32, height: 32, borderRadius: 999, backgroundColor: open ? 'var(--electric)' : 'var(--brand-soft)', display: 'flex', alignItems: 'center', justifyContent: 'center', transform: open ? 'rotate(45deg)' : 'none', transition: `transform 0.5s ${EASE}, background-color .3s ease` }}>
                      <svg width="12" height="12" viewBox="0 0 14 14"><path d="M7 1v12M1 7h12" stroke={open ? '#fff' : '#101114'} strokeWidth="1.8" strokeLinecap="round" /></svg>
                    </span>
                  </button>
                  <div style={{ overflow: 'hidden', maxHeight: open ? 320 : 0, transition: `max-height 0.5s ${EASE}` }}>
                    <p style={{ margin: 0, padding: '0 clamp(20px, 2.4vw, 28px) 22px', paddingRight: 64, fontSize: 15.5, color: 'var(--muted)', lineHeight: 1.7 }}>{item.a}</p>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* 6 — Abschluss: Brand-Panel mit Formular und Beispielbericht (wie der Check auf der Startseite) */}
      <section style={{ backgroundColor: 'var(--paper)', padding: '0 var(--rx-edge) var(--sec-y, 110px)' }}>
        <div className="d-panel on-brand" style={{ ...SHELL, backgroundColor: 'var(--electric)', color: '#fff', padding: 'clamp(40px, 5.4vw, 88px) clamp(20px, 5.6vw, 96px)' }}>
          <RingsBackdrop size={900} color="rgba(255,255,255,0.14)" style={{ right: -240, top: -220 }} />
          <div className="audit-grid" style={{ position: 'relative', display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 420px)', gap: 'clamp(36px, 5vw, 80px)', alignItems: 'center' }}>
            <div>
              <Reveal><p className="kick" style={{ color: '#D9D6D0' }}>Kostenlos · unverbindlich</p></Reveal>
              <Reveal delay={0.05}><h2 className="display h-md" style={{ margin: '18px 0 18px', color: '#fff' }}>{accent(content.final.text)}</h2></Reveal>
              <Reveal delay={0.1}><p style={{ fontSize: 17, lineHeight: 1.65, color: '#E4E1DB', margin: '0 0 28px', maxWidth: 540 }}>{data.ctaBody}</p></Reveal>
              <Reveal delay={0.16} style={{ position: 'relative', zIndex: 5 }}>
                <CompanySearch buttonLabel={content.final.button} placeholder="Name Ihres Unternehmens und Ort" />
              </Reveal>
            </div>
            <Reveal delay={0.1}>
              <div className="d-card" style={{ color: 'var(--ink)', padding: 'clamp(24px, 3vw, 32px)', boxShadow: '0 40px 80px rgba(16,17,20,0.25)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, marginBottom: 20 }}>
                  <p style={{ fontWeight: 600, margin: 0 }}>Beispielbericht</p>
                  <span style={{ fontSize: 12, fontWeight: 700, padding: '4px 10px', borderRadius: 999, backgroundColor: 'var(--bone)', color: 'var(--muted)' }}>nur Beispiel</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 20, marginBottom: 20 }}>
                  <div aria-hidden style={{ width: 96, height: 96, borderRadius: '50%', background: 'conic-gradient(#101114 0 62%, #F0EEEA 62% 100%)', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                    <div style={{ width: 74, height: 74, borderRadius: '50%', backgroundColor: '#fff', display: 'grid', placeItems: 'center', fontSize: 28, fontWeight: 600 }}>62</div>
                  </div>
                  <p className="display" style={{ fontSize: 20, margin: 0 }}>Lokale Sichtbarkeit</p>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
                  {([['Google Maps', 72, 'maps'], ['Google Search', 64, 'search'], ['KI-Suche', 44, 'ki'], ['Social Media', 67, 'social']] as const).map(([l, v, k]) => {
                    const mine = k === channelKindOf(slug)
                    return (
                      <div key={l} style={{ backgroundColor: mine ? 'var(--brand-soft)' : 'var(--bone)', border: `1px solid ${mine ? '#D9D6D0' : 'transparent'}`, borderRadius: 14, padding: '12px 14px' }}>
                        <div style={{ fontSize: 13, color: mine ? 'var(--electric)' : 'var(--muted)', fontWeight: mine ? 700 : 500 }}>{l}</div>
                        <div style={{ fontSize: 24, fontWeight: 600, color: mine ? 'var(--electric)' : 'var(--ink)' }}>{v}</div>
                      </div>
                    )
                  })}
                </div>
                <p style={{ fontSize: 12.5, lineHeight: 1.6, color: 'var(--muted)', margin: '14px 0 0' }}>Die Zahlen sind nur ein Beispiel für den späteren Bericht.</p>
              </div>
            </Reveal>
          </div>
        </div>
      </section>
      </main>

      <Footer />
    </>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// RESPONSIVE
// ─────────────────────────────────────────────────────────────────────────────
const responsiveCSS = `
@keyframes fadeSwap {
  from { opacity: 0; transform: translateY(14px) scale(0.985); }
  to   { opacity: 1; transform: none; }
}

@media (max-width: 1024px) {
  .hero-grid { grid-template-columns: 1fr !important; }
  .hero-visual { justify-content: flex-start !important; margin-top: 8px; }
  .hero-visual > div { max-width: 100% !important; }
  .about-top, .about-band, .problem-head, .sol-head, .res-head, .faq-head { grid-template-columns: 1fr !important; }
  .about-band { gap: 40px !important; }
  .problem-grid { grid-template-columns: 1fr !important; gap: 40px !important; }
  .problem-sticky > div { position: static !important; }
  .audit-grid { grid-template-columns: 1fr !important; gap: 40px !important; }
  .res-body { grid-template-columns: 1fr !important; }
  .expl-grid { grid-template-columns: 1fr !important; }
  .expl-sticky { position: static !important; }
  .expl-row { grid-template-columns: 40px 1fr !important; }
  .expl-row > p { grid-column: 2 / -1; margin-top: 12px !important; }
  .mod-row { grid-template-columns: 44px minmax(0,1fr) auto !important; }
  .mod-sentence { display: none; }
  .mod-detail { grid-template-columns: 1fr !important; }
  .mod-detail-cols { grid-template-columns: 1fr !important; gap: 18px !important; }
  .footer-grid { grid-template-columns: 1fr 1fr !important; }
}

/* desktop nav between tablet and wide: drop the phone, tighten the gaps */
@media (max-width: 1180px) {
  .nav-phone { display: none !important; }
  .nav-links { gap: 20px !important; }
}

:root { --sec-y: clamp(72px, 8.4vw, 120px); }

/* Startseite: Kanal-Karten und Kanalblöcke (21.09) */
.chan-card {
  display: flex; flex-direction: column; gap: 12px; height: 100%; box-sizing: border-box;
  padding: clamp(22px, 2.2vw, 30px); border: 1px solid var(--line); border-radius: 22px;
  background: var(--paper); color: inherit; text-decoration: none;
  transition: border-color .25s ease, transform .3s ease, box-shadow .3s ease;
}
.chan-card { padding: clamp(24px, 2.4vw, 32px); border-radius: 24px; gap: 14px; }
.chan-num { display: none; }
.chan-more { font-size: 14.5px; font-weight: 700; color: var(--electric); margin-top: 6px; }
@media (max-width: 900px) {
  .hub { min-height: 0 !important; }
  .hub-center { position: relative !important; left: auto !important; top: auto !important; transform: none !important; margin: 0 auto 20px; width: 140px !important; height: 140px !important; }
  .hub-grid { grid-template-columns: minmax(0,1fr) !important; row-gap: 12px !important; min-height: 0 !important; padding-top: 0 !important; }
  .hub-grid > div { grid-column: 1 !important; grid-row: auto !important; }
  .social-card { transform: none !important; }
}
.chan-arrow { display: inline-block; transition: transform .25s ease; }
.chan-card:hover .chan-arrow { transform: translateY(3px); }
.chan-article:hover .chan-arrow { transform: translateX(4px); }
@media (max-width: 900px) {
  .chan-grid, .chan-head { grid-template-columns: 1fr !important; }
  .chan-rev > :first-child { order: 0 !important; }
}
@media (max-width: 560px) {
  .bc-form { flex-direction: column; border-radius: 22px !important; }
  .bc-form input { padding: 12px 14px !important; }
}

.promo-row-head {
  all: unset; box-sizing: border-box; cursor: pointer; width: 100%;
  display: grid; grid-template-columns: 56px minmax(0, 0.85fr) minmax(0, 1.25fr) 170px;
  column-gap: clamp(16px, 2.4vw, 40px); align-items: center;
  padding: clamp(20px, 2.2vw, 28px) 0;
}
.promo-row-head:focus-visible { outline: 2px solid var(--electric); outline-offset: 4px; border-radius: 6px; }
.promo-row-num { font-size: 13px; color: var(--electric); letter-spacing: 0.08em; align-self: start; padding-top: 6px; }
.promo-row-title { align-self: start; }
.promo-row-change { font-size: 14.5px; line-height: 1.6; color: var(--muted); }
.promo-row-toggle { display: inline-flex; align-items: center; gap: 12px; justify-self: end; }
.promo-row-more { font-size: 13px; font-weight: 600; color: var(--ink); white-space: nowrap; }
.promo-row-icon {
  width: 38px; height: 38px; border-radius: 50%; border: 1px solid var(--line);
  display: inline-flex; align-items: center; justify-content: center;
  font-size: 20px; line-height: 1; color: var(--ink);
  transition: transform 0.35s ease, background-color 0.25s ease, color 0.25s ease, border-color 0.25s ease;
}
.promo-row-head:hover .promo-row-icon { border-color: var(--electric); color: var(--electric); }
.promo-row.is-open .promo-row-icon { transform: rotate(45deg); background-color: var(--electric); border-color: var(--electric); color: #fff; }
.promo-row-panel { display: grid; grid-template-rows: 0fr; transition: grid-template-rows 0.4s ease; }
.promo-row.is-open .promo-row-panel { grid-template-rows: 1fr; }
.promo-row-body {
  display: grid; grid-template-columns: minmax(0, 0.85fr) minmax(0, 1.25fr);
  column-gap: clamp(16px, 2.4vw, 40px); row-gap: 18px;
  padding: 0 calc(170px + clamp(16px, 2.4vw, 40px)) clamp(24px, 2.6vw, 34px) calc(56px + clamp(16px, 2.4vw, 40px));
}
.promo-row-items { list-style: none; padding: 0; margin: 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); column-gap: 24px; }
.promo-row-items li { display: flex; gap: 10px; font-size: 14px; line-height: 1.5; color: var(--ink); padding: 8px 0; border-top: 1px solid var(--line-soft); }

.ratgeber-link { transition: border-color 0.25s ease; }
.ratgeber-link:hover { border-top-color: var(--electric) !important; }
.ratgeber-link .ratgeber-arrow { transition: transform 0.25s ease; display: inline-block; }
.ratgeber-link:hover .ratgeber-arrow { transform: translateX(4px); }

@media (min-width: 769px) {
  .res-dots { display: none !important; }
}

@media (max-width: 900px) {
  .ratgeber-row { grid-template-columns: 1fr !important; }
  .ratgeber-links { grid-template-columns: 1fr !important; gap: 0 !important; }
  .ratgeber-link { padding: 16px 0 !important; border-top-width: 1px !important; }
  .ratgeber-link .ratgeber-arrow { display: none; }
  .maps-grid { grid-template-columns: 1fr !important; }
  .promo-row-head { grid-template-columns: 36px minmax(0, 1fr) auto; column-gap: 16px; row-gap: 10px; }
  .promo-row-change { grid-column: 2 / 4; grid-row: 2; font-size: 14px; }
  .promo-row-toggle { grid-column: 3; grid-row: 1; align-self: start; }
  .promo-row-more { display: none; }
  .promo-row-body { grid-template-columns: 1fr; padding: 0 0 24px 52px; }
}


@media (max-width: 768px) {
  .hidden-mobile { display: none !important; }
  .show-mobile { display: flex !important; }
  .hero-stats { gap: 20px !important; }
  .process-wrap { grid-template-columns: 1fr !important; }
  .process-rail { display: none !important; }
  .step-row { grid-template-columns: 1fr !important; margin-left: 0 !important; gap: 14px !important; }
  .step-row > div:last-child { padding-top: 0 !important; }
  .dual-cta-grid { grid-template-columns: 1fr !important; }
  .audit-grid { grid-template-columns: 1fr !important; gap: 34px !important; }
  .res-row { grid-template-columns: 1fr !important; gap: 6px !important; }
  .about-stats { grid-template-columns: 1fr !important; }
  .about-stats > div { border-right: none !important; border-bottom: 1px solid var(--line); padding-left: 0 !important; padding-bottom: 22px; }
  .footer-grid { grid-template-columns: 1fr !important; }
  .faq-answer { padding-right: 0 !important; }
  .mod-row { grid-template-columns: 34px minmax(0,1fr) !important; row-gap: 14px !important; }
  .mod-row > div:last-child { grid-column: 1 / -1; justify-content: flex-start !important; }
}

@media (min-width: 769px) {
  .show-mobile { display: none !important; }
}

/* пины фона: в боковых полях, если они есть, иначе у нижнего края */
.mb-pin-side { display: block; }
.mb-pin-edge { display: none; }
@media (max-width: 1660px) {
  .mb-pin-side { display: none; }
  .mb-pin-edge { display: block; }
}

/* legacy reveal (service pages) */
.reveal { opacity: 0; transform: translateY(22px); transition: opacity 0.6s ease, transform 0.6s ease; }
.reveal.visible { opacity: 1; transform: none; }
`

// ─────────────────────────────────────────────────────────────────────────────
// APP
// ─────────────────────────────────────────────────────────────────────────────
// ─────────────────────────────────────────────────────────────────────────────
// FLOATING BOOK-A-CALL WIDGET
// ─────────────────────────────────────────────────────────────────────────────
function BookCallWidget({ sentinelRef }: { sentinelRef: React.RefObject<HTMLDivElement | null> }) {
  const [modal, setModal] = useState(false)
  const [hovered, setHovered] = useState(false)
  const [visible, setVisible] = useState(true)

  useEffect(() => {
    const el = sentinelRef.current
    if (!el) return
    const obs = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0 })
    obs.observe(el)
    return () => obs.disconnect()
  }, [sentinelRef])

  return (
    <>
      {modal && <BookCallModal onClose={() => setModal(false)} />}
      <div
        className="hidden-mobile"
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        style={{
          position: 'fixed', right: 18, top: '50%', transform: 'translateY(-50%)',
          zIndex: 80, display: 'flex', flexDirection: 'column', alignItems: 'flex-end',
          pointerEvents: visible ? 'auto' : 'none',
          opacity: visible ? 1 : 0,
          transition: 'opacity 0.45s ease',
        }}>
        <div style={{
          backgroundColor: 'rgba(255,255,255,0.94)',
          backdropFilter: 'blur(14px)', WebkitBackdropFilter: 'blur(14px)',
          border: '1px solid rgba(16,17,20,0.08)',
          borderRadius: 20,
          boxShadow: '0 20px 50px rgba(0,0,0,0.18)',
          padding: hovered ? '20px' : '14px 12px',
          display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10,
          transition: `padding 0.45s ${EASE}, max-width 0.45s ${EASE}`,
          maxWidth: hovered ? 210 : 52,
          overflow: 'hidden',
        }}>
          {!hovered ? (
            <button onClick={() => setModal(true)} aria-label="Anruf buchen"
              style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#101114" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07A19.5 19.5 0 013.07 10a19.79 19.79 0 01-3.07-8.67A2 2 0 012 .18h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L6.09 7.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0122 14.92z" />
              </svg>
              <span className="eyebrow" style={{ fontSize: 9, color: '#101114', writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}>Buchen</span>
            </button>
          ) : (
            <>
              <p style={{ fontSize: 12.5, color: 'var(--muted)', textAlign: 'center', lineHeight: 1.5, margin: 0, whiteSpace: 'normal' }}>Wissen Sie schon, was Sie brauchen?</p>
              <p style={{ fontSize: 12, fontWeight: 700, color: 'var(--ink)', textAlign: 'center', margin: 0 }}>Kein Check nötig.</p>
              <button onClick={() => setModal(true)} className="btn btn-md btn-electric" style={{ width: '100%', fontSize: 13 }}>Anruf buchen</button>
            </>
          )}
        </div>
      </div>
    </>
  )
}

function LandingPage() {
  // Beim direkten Aufruf von /#anchor steht der Inhalt erst nach dem Mount —
  // ohne diesen Sprung landet der Besucher oben statt beim gewünschten Abschnitt.
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1))
    if (!id) return
    // Schriften und Scroll-Szenen verschieben das Layout noch nach dem Mount,
    // deshalb mehrfach nachfassen statt einmal zu springen.
    const timers = [60, 300, 800, 1500].map(delay => setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({ block: 'start' })
    }, delay))
    return () => timers.forEach(clearTimeout)
  }, [])
  // Knöpfe «Sichtbarkeitsindex prüfen» (Kopfzeile, Hero, Fußzeile) → Abschnitt mit der Firmensuche.
  // Weiches Scrollen durch die Scroll-Szenen endet zu früh (das Layout verschiebt sich unterwegs),
  // deshalb direkt springen und kurz danach nachfassen; danach das Suchfeld fokussieren.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null
      const href = a?.getAttribute('href') ?? ''
      if (!/^\/?#(unternehmen|audit-quiz)$/.test(href)) return
      const el = document.getElementById('unternehmen')
      if (!el) return
      e.preventDefault()
      history.replaceState(null, '', '#unternehmen')
      const jump = () => { const top = el.getBoundingClientRect().top + window.scrollY - 70; window.scrollTo({ top, behavior: 'instant' as ScrollBehavior }) }
      jump()
      ;[120, 400, 900].forEach(d => setTimeout(jump, d))
      setTimeout(() => (el.querySelector('input') as HTMLInputElement | null)?.focus({ preventScroll: true }), 950)
    }
    document.addEventListener('click', onClick)
    return () => document.removeEventListener('click', onClick)
  }, [])
  usePageMeta(
    'OrtsFuchs – Werden Sie zur ersten Wahl in Ihrer Region',
    'Google Maps, Website, Bewertungen und KI-Suche: Wir machen Ihren lokalen Betrieb sichtbar. Starten Sie Ihren kostenlosen Sichtbarkeits-Check.',
  )
  // Startseite im Recto-Stil: src/home/HomePage.tsx (Stilbeschreibung: DESIGN.md).
  return (
    <HomePage headerMenu={<HeaderMenu />}>
      <JsonLd data={{
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        '@id': siteOrigin() + '/#website',
        name: SITE_NAME,
        url: siteOrigin() + '/',
        inLanguage: 'de-DE',
        publisher: { '@id': siteOrigin() + '/#organization' },
      }} />
      <JsonLd data={{
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: HOME_FAQ.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
      }} />
    </HomePage>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// ROOT — plain pathname dispatch, no router lib. "/" renders the full
// landing page; "/leistungen/:slug" renders a standalone service page. Vite's
// dev server (and any SPA-fallback host) serves index.html for both.
// ─────────────────────────────────────────────────────────────────────────────
// Admin-Bereich: eigene, nicht verlinkte Adresse; Code wird nur dort geladen.
const AdminApp = lazy(() => import('./admin/AdminApp'))

/** Öffentliche Seiten, die beim Build als statisches HTML vorgerendert werden (+ Sitemap). */
export function prerenderRoutes(): string[] {
  return [
    '/',
    '/leistungen',
    ...modules.map(m => `/leistungen/${m.slug}`),
    '/preise',
    '/ratgeber',
    ...ratgeberArticles.map(a => `/ratgeber/${a.slug}`),
    '/glossar',
    ...glossarEntries.map(g => `/glossar/${g.slug}`),
    '/fragebogen',
    '/impressum',
    '/datenschutz',
    '/agb',
  ]
}

export default function App() {
  // Doppelte Schrägstriche (z. B. //leistungen/…) wie einfache behandeln, statt 404 zu zeigen.
  const rawPath = currentPath()
  const path = rawPath.replace(/\/{2,}/g, '/')
  if (!isServer && path !== rawPath) window.history.replaceState(null, '', path + window.location.search + window.location.hash)
  if (/^\/rag-intern(\/(einladung|profil|team|leads|passwort-neu))?\/?$/.test(path)) {
    return <Suspense fallback={null}><AdminApp /></Suspense>
  }
  const serviceMatch = path.match(/^\/leistungen\/([a-z0-9-]+)\/?$/)
  if (serviceMatch && SERVICE_REDIRECTS[serviceMatch[1]]) {
    if (isServer) return null
    window.location.replace(SERVICE_REDIRECTS[serviceMatch[1]])
    return null
  }
  if (serviceMatch) {
    return <ServicePage slug={serviceMatch[1]} />
  }
  if (/^\/leistungen\/?$/.test(path)) {
    return <ServicesIndex />
  }
  const ratgeberMatch = path.match(/^\/ratgeber\/([a-z0-9-]+)\/?$/)
  if (ratgeberMatch) {
    return <RatgeberArticlePage slug={ratgeberMatch[1]} />
  }
  if (/^\/ratgeber\/?$/.test(path)) {
    return <RatgeberIndex />
  }
  const glossarMatch = path.match(/^\/glossar\/([a-z0-9-]+)\/?$/)
  if (glossarMatch) {
    return <GlossarTermPage slug={glossarMatch[1]} />
  }
  if (/^\/check\/?$/.test(path)) {
    return <CheckPage />
  }
  if (/^\/kabinett\/?$/.test(path)) {
    // alter Pfad (E-Mails, Lesezeichen) → /kundenbereich
    if (!isServer) window.history.replaceState(null, '', '/kundenbereich' + window.location.search + window.location.hash)
    return <CabinetPage />
  }
  if (/^\/kundenbereich\/?$/.test(path)) {
    return <CabinetPage />
  }
  if (/^\/anfrage\/?$/.test(path)) {
    return <OrderPage items={orderItemsFromUrl()} />
  }
  if (/^\/login\/?$/.test(path)) {
    return <><Nav /><LoginPage /><Footer /></>
  }
  if (/^\/passwort-vergessen\/?$/.test(path)) {
    return <><Nav /><ForgotPasswordPage /><Footer /></>
  }
  if (/^\/passwort-neu\/?$/.test(path)) {
    return <><Nav /><ResetPasswordPage /><Footer /></>
  }
  if (/^\/preise\/?$/.test(path)) {
    return <PreisePage />
  }
  const berichtMatch = path.match(/^\/bericht(?:\/([^/]+))?\/?$/)
  if (berichtMatch) {
    return <BerichtPage code={berichtMatch[1] ? decodeURIComponent(berichtMatch[1]) : undefined} />
  }
  if (/^\/start\/?$/.test(path)) {
    // alter Pfad → /fragebogen
    if (!isServer) window.history.replaceState(null, '', '/fragebogen' + window.location.search + window.location.hash)
    return <StartQuizPage />
  }
  if (/^\/fragebogen\/?$/.test(path)) {
    return <StartQuizPage />
  }
  if (/^\/glossar\/?$/.test(path)) {
    return <GlossarPage />
  }
  const legalMatch = path.match(/^\/(impressum|datenschutz|agb)\/?$/)
  if (legalMatch) {
    return <LegalPage kind={legalMatch[1] as LegalKind} />
  }
  if (path === '/' || path === '/index.html') {
    return <LandingPage />
  }
  return <NotFoundPage />
}

// ─────────────────────────────────────────────────────────────────────────────
// QUIZ /start — für alle, die noch keine Website, kein Google-Profil o. Ä. haben
// (Wunsch des Kunden, 01.10.2026). 5 Schritte: erst Auswahl, ganz am Ende Text.
// Ergebnis: «Ihre Ausgangslage» + Empfehlungen + Termin (Google-Kalender, noch Platzhalter).
// TODO Supabase: Antworten (QuizAnswers + from) in Tabelle `leads` speichern und im Admin anzeigen —
// Logik siehe Projekt-Doc claude/quiz-start-2026-10.md. Aktuell wird NICHTS gesendet.
// ─────────────────────────────────────────────────────────────────────────────

/** Link zur Google-Kalender-Terminbuchung — Platzhalter, bis der Kalender eingerichtet ist. */
// Terminbuchung (Google Calendar): zentral in src/config.ts → BOOKING_URL

type QuizHave = 'profile' | 'website' | 'social' | 'none'
type QuizSource = 'referral' | 'google' | 'portals' | 'social' | 'unknown'
type QuizGoal = 'calls' | 'service' | 'region' | 'trust'
type QuizAnswers = { have: QuizHave[]; sources: QuizSource[]; goal: QuizGoal | null; branche: string; ort: string; firma: string; email: string }

type QuizOption<T extends string> = { id: T; label: string; hint?: string }
const QUIZ_HAVE: QuizOption<QuizHave>[] = [
  { id: 'profile', label: 'Google-Profil', hint: 'Eintrag bei Google Maps' },
  { id: 'website', label: 'Website' },
  { id: 'social', label: 'Social Media', hint: 'Instagram, Facebook, TikTok …' },
  { id: 'none', label: 'Noch nichts davon' },
]
const QUIZ_SOURCES: QuizOption<QuizSource>[] = [
  { id: 'referral', label: 'Über Empfehlungen' },
  { id: 'google', label: 'Über Google' },
  { id: 'portals', label: 'Über Portale', hint: 'MyHammer, Check24, Gelbe Seiten …' },
  { id: 'social', label: 'Über Social Media' },
  { id: 'unknown', label: 'Weiß ich nicht genau' },
]
const QUIZ_GOALS: QuizOption<QuizGoal>[] = [
  { id: 'calls', label: 'Mehr Anrufe und Anfragen' },
  { id: 'service', label: 'Mehr Kunden für eine bestimmte Leistung' },
  { id: 'region', label: 'Kunden in einem neuen Ort oder Gebiet' },
  { id: 'trust', label: 'Professioneller wirken als die Konkurrenz' },
]

type QuizRec = { title: string; text: string; href: string; kind: ChannelKind }
function quizRecommendations(a: QuizAnswers): QuizRec[] {
  const has = (h: QuizHave) => a.have.includes(h)
  const recs: QuizRec[] = []
  if (!has('profile')) recs.push({ kind: 'maps', title: 'Zuerst: Google-Profil', text: 'Wer Sie in der Nähe sucht, schaut auf die Karte. Ohne Profil tauchen Sie dort nicht auf. Das ist der schnellste Start, schlüsselfertig für 149 € einmalig.', href: '/leistungen/google-unternehmensprofil' })
  if (!has('website')) recs.push({ kind: 'search', title: 'Eine Website, die Fragen beantwortet', text: 'Damit Google und die KI verstehen, was Sie anbieten und wo. Eine eigene Seite pro Leistung bringt Anfragen genau für die Arbeiten, die Sie wollen.', href: '/leistungen/website-google-suche' })
  else if (a.goal === 'service' || a.goal === 'region') recs.push({ kind: 'search', title: 'Seiten für Ihre Leistungen und Orte', text: 'Ihre Website ist eine gute Basis. Mit eigenen Seiten für die Leistung oder den Ort, um den es Ihnen geht, zeigt Google Sie genau bei diesen Suchen.', href: '/leistungen/website-google-suche' })
  if (a.sources.includes('portals')) recs.push({ kind: 'maps', title: 'Weniger abhängig von Portalen', text: 'Portale nehmen Provision und zeigen Ihre Konkurrenz direkt daneben. Eigene Sichtbarkeit bei Google bringt Anfragen ohne Zwischenhändler.', href: '/leistungen/google-unternehmensprofil' })
  if (a.goal === 'trust' || (!has('social') && recs.length < 2)) recs.push({ kind: 'social', title: 'Social Media, das Vertrauen schafft', text: 'Wer Sie gefunden hat, prüft Sie. Ein lebendiges Profil mit Team und echten Arbeiten macht aus dem Klick einen Anruf.', href: '/leistungen/social-media' })
  if (has('profile') && has('website')) recs.push({ kind: 'ki', title: 'Sichtbar in der KI-Suche', text: 'Immer mehr Kunden fragen ChatGPT oder sehen die KI-Übersicht bei Google. Genannt wird, über wen es klare, übereinstimmende Informationen gibt.', href: '/leistungen/ki-sichtbarkeit' })
  return recs.slice(0, 3)
}

function QuizOptionTile({ label, hint, selected, multi, onClick }: { label: string; hint?: string; selected: boolean; multi: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={selected}
      style={{ display: 'flex', alignItems: 'center', gap: 14, width: '100%', textAlign: 'left', padding: '16px 18px', borderRadius: 16, cursor: 'pointer', fontFamily: 'inherit', color: 'var(--ink)', backgroundColor: selected ? 'var(--brand-soft)' : '#fff', border: `${selected ? 2 : 1}px solid ${selected ? 'var(--electric)' : 'var(--border)'}`, boxShadow: selected ? 'none' : '0 4px 14px rgba(16,17,20,0.04)', transition: 'background-color .2s, border-color .2s' }}>
      <span aria-hidden style={{ flexShrink: 0, width: 24, height: 24, borderRadius: multi ? 7 : 999, border: `2px solid ${selected ? 'var(--electric)' : '#D9D6D0'}`, backgroundColor: selected ? 'var(--electric)' : '#fff', display: 'grid', placeItems: 'center' }}>
        {selected && <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>}
      </span>
      <span>
        <span style={{ display: 'block', fontSize: 16.5, fontWeight: 700, lineHeight: 1.35 }}>{label}</span>
        {hint && <span style={{ display: 'block', fontSize: 14, color: 'var(--muted)', lineHeight: 1.45, marginTop: 2 }}>{hint}</span>}
      </span>
    </button>
  )
}

function StartQuizPage() {
  usePageMeta('In 4 Fragen zu Ihrem Plan | OrtsFuchs', 'Noch keine Website oder kein Google-Profil? Beantworten Sie 4 kurze Fragen, wir zeigen, womit Sie anfangen sollten.')
  const from = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('from') ?? '' : ''
  const [step, setStep] = useState(0)
  const [a, setA] = useState<QuizAnswers>({ have: [], sources: [], goal: null, branche: '', ort: '', firma: '', email: '' })
  const TOTAL = 4
  const done = step >= TOTAL
  const toggle = <K extends 'have' | 'sources'>(key: K, id: QuizAnswers[K][number], exclusive?: string) => setA(prev => {
    const cur = prev[key] as string[]
    let next: string[]
    if (cur.includes(id)) next = cur.filter(x => x !== id)
    else if (id === exclusive) next = [id]
    else next = [...cur.filter(x => x !== exclusive), id]
    return { ...prev, [key]: next }
  })
  const canNext = [a.have.length > 0, a.sources.length > 0, !!a.goal, a.branche.trim().length > 1 && a.ort.trim().length > 1][step]
  const next = () => { setStep(s => s + 1); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  const back = () => setStep(s => Math.max(0, s - 1))
  const recs = done ? quizRecommendations(a) : []
  // Quiz mit Konto: Antworten werden erst nach der Registrierung gespeichert (Lead → Konto).
  // Im Kundenbereich trägt der Kunde dann sein Unternehmen ein; bei «Noch nichts davon» ist der Termin sofort frei.
  const fromScratch = a.have.includes('none')
  // Mit Google: Antworten vor der Weiterleitung speichern; der Kundenbereich ordnet sie nach der Rückkehr dem Konto zu.
  const saveForGoogle = async () => {
    const id = (() => { try { return crypto.randomUUID() } catch { return null } })()
    if (!id) return
    const { getSupabase, rememberLead } = await import('./check/data')
    const { error } = await (await getSupabase()).from('leads').insert({
      id, source: 'quiz', from_page: from || null, email: null, answers: a, recommendations: quizRecommendations(a).map(r => r.title),
    })
    if (!error) rememberLead(id)
  }
  const saveAndGo = async (user: { email?: string | null; created_at?: string }): Promise<string | null> => {
    const id = (() => { try { return crypto.randomUUID() } catch { return null } })()
    if (!id) return 'Das Speichern hat nicht geklappt. Bitte versuchen Sie es noch einmal.'
    const s = await import('./check/data').then(({ getSupabase }) => getSupabase())
    const { error } = await s.from('leads').insert({
      id, source: 'quiz', from_page: from || null, email: (user.email ?? '').toLowerCase() || null, answers: a, recommendations: quizRecommendations(a).map(r => r.title),
    })
    if (error) return 'Das Speichern hat nicht geklappt. Bitte versuchen Sie es noch einmal.'
    rememberLead(id)
    await s.rpc('claim_lead', { p_lead: id })
    // Begrüßung nur für ein gerade angelegtes Konto.
    const fresh = !!user.created_at && Date.now() - new Date(user.created_at).getTime() < 15 * 60 * 1000
    window.location.href = fresh ? '/kundenbereich?welcome=1' : '/kundenbereich'
    return null
  }
  const label = <T extends string>(list: QuizOption<T>[], id: T | null) => list.find(o => o.id === id)?.label ?? ''
  const field: React.CSSProperties = { width: '100%', boxSizing: 'border-box', padding: '15px 18px', borderRadius: 14, border: '1px solid var(--border)', fontSize: 16, fontFamily: 'inherit', color: 'var(--ink)', backgroundColor: '#fff', outline: 'none' }

  const questions: { title: string; hint?: string; body: React.ReactNode }[] = [
    { title: 'Was haben Sie schon?', hint: 'Mehrere Antworten möglich', body: QUIZ_HAVE.map(o => <QuizOptionTile key={o.id} label={o.label} hint={o.hint} multi selected={a.have.includes(o.id)} onClick={() => toggle('have', o.id, 'none')} />) },
    { title: 'Wie kommen neue Kunden heute zu Ihnen?', hint: 'Mehrere Antworten möglich', body: QUIZ_SOURCES.map(o => <QuizOptionTile key={o.id} label={o.label} hint={o.hint} multi selected={a.sources.includes(o.id)} onClick={() => toggle('sources', o.id, 'unknown')} />) },
    { title: 'Was ist Ihnen gerade am wichtigsten?', body: QUIZ_GOALS.map(o => <QuizOptionTile key={o.id} label={o.label} multi={false} selected={a.goal === o.id} onClick={() => setA(p => ({ ...p, goal: o.id }))} />) },
    { title: 'Zum Schluss: Womit und wo sind Sie tätig?', body: (
      <>
        <label style={{ display: 'block' }}>
          <span style={{ display: 'block', fontSize: 14, fontWeight: 700, marginBottom: 8 }}>Branche</span>
          <input style={field} value={a.branche} onChange={e => setA(p => ({ ...p, branche: e.target.value }))} placeholder="z. B. Elektriker, Friseur, Physiotherapie" autoComplete="organization-title" />
        </label>
        <label style={{ display: 'block' }}>
          <span style={{ display: 'block', fontSize: 14, fontWeight: 700, marginBottom: 8 }}>Ort oder Region</span>
          <input style={field} value={a.ort} onChange={e => setA(p => ({ ...p, ort: e.target.value }))} placeholder="z. B. Hannover und Umgebung" autoComplete="address-level2" />
        </label>
        <label style={{ display: 'block' }}>
          <span style={{ display: 'block', fontSize: 14, fontWeight: 700, marginBottom: 8 }}>Name Ihres Unternehmens <span style={{ fontWeight: 400, color: 'var(--muted)' }}>(optional)</span></span>
          <input style={field} value={a.firma} onChange={e => setA(p => ({ ...p, firma: e.target.value }))} placeholder={a.have.includes('profile') ? 'So wie bei Google eingetragen' : 'z. B. Elektro Becker'} autoComplete="organization" />
        </label>
      </>
    ) },
  ]

  return (
    <>
      <Nav />
      <main id="inhalt">
        <PageCrumbs items={[{ label: 'Start', href: '/' }, { label: 'Fragebogen' }]} />
        <section style={{ backgroundColor: 'var(--bone)', color: 'var(--ink)', padding: `${AFTER_CRUMBS} var(--rx-edge) var(--sec-y, 110px)`, position: 'relative', overflow: 'hidden', minHeight: '80vh' }}>
          <MapBackdrop fade="center" pins={!done} />
          <div style={{ position: 'relative', maxWidth: done ? 980 : 680, margin: '0 auto' }}>
            {!done ? (
              <>
                <div style={{ textAlign: 'center', marginBottom: 28 }}>
                  <Kicker>In 4 Fragen zu Ihrem Plan</Kicker>
                  <div aria-hidden style={{ display: 'flex', gap: 6, justifyContent: 'center', marginTop: 18 }}>
                    {Array.from({ length: TOTAL }).map((_, i) => (
                      <span key={i} style={{ width: i === step ? 36 : 18, height: 6, borderRadius: 999, backgroundColor: i <= step ? 'var(--electric)' : '#E4E1DB', transition: 'width .3s, background-color .3s' }} />
                    ))}
                  </div>
                </div>
                <div className="d-card" style={{ padding: 'clamp(24px, 3.4vw, 44px)' }}>
                  <h1 className="display" style={{ fontSize: 'clamp(24px, 2.6vw, 34px)', lineHeight: 1.2, margin: 0 }}>{accent(questions[step].title)}</h1>
                  {questions[step].hint && <p style={{ fontSize: 14.5, color: 'var(--muted)', margin: '8px 0 0' }}>{questions[step].hint}</p>}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 24 }}>{questions[step].body}</div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginTop: 28 }}>
                    {step > 0 ? <button type="button" onClick={back} className="d-link" style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', font: 'inherit', fontWeight: 700, fontSize: 15 }}>← Zurück</button> : <span />}
                    <button type="button" onClick={next} disabled={!canNext} className="btn btn-md btn-electric" style={{ opacity: canNext ? 1 : 0.4, cursor: canNext ? 'pointer' : 'not-allowed' }}>
                      {step === TOTAL - 1 ? 'Auswertung ansehen' : 'Weiter'} <span className="arw">→</span>
                    </button>
                  </div>
                </div>
                <p style={{ textAlign: 'center', fontSize: 14, color: 'var(--muted)', margin: '18px 0 0' }}>Kostenlos · etwa 2 Minuten</p>
              </>
            ) : (
              <>
                <div style={{ textAlign: 'center', maxWidth: 760, margin: '0 auto' }}>
                  <Kicker>Ihre Ausgangslage</Kicker>
                  <h1 className="display h-md" style={{ margin: '18px 0 14px' }}>{accent('Das ist Ihr Startpunkt')}</h1>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
                    {[`${a.branche.trim()} · ${a.ort.trim()}`, ...a.have.map(h => label(QUIZ_HAVE, h)), label(QUIZ_GOALS, a.goal)].filter(Boolean).map(t => (
                      <span key={t} style={{ padding: '7px 14px', borderRadius: 999, backgroundColor: '#fff', border: '1px solid var(--border)', fontSize: 14, fontWeight: 700 }}>{t}</span>
                    ))}
                  </div>
                </div>
                <div className="svc-needs" style={{ display: 'grid', gridTemplateColumns: `repeat(${recs.length}, minmax(0, 1fr))`, gap: 16, marginTop: 'clamp(32px, 4vw, 48px)' }}>
                  {recs.map(r => (
                    <a key={r.title} href={r.href} className="d-card d-lift" style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: 'clamp(22px, 2.4vw, 30px)', color: 'var(--ink)', textDecoration: 'none' }}>
                      <IconTile kind={r.kind} />
                      <h2 className="display" style={{ fontSize: 'clamp(19px, 1.7vw, 22px)', lineHeight: 1.25, margin: '6px 0 0' }}>{r.title}</h2>
                      <p style={{ fontSize: 15.5, lineHeight: 1.6, color: 'var(--muted)', margin: 0 }}>{r.text}</p>
                      <span className="d-link" style={{ marginTop: 'auto', fontSize: 15 }}>Mehr dazu <span className="arw">→</span></span>
                    </a>
                  ))}
                </div>
                <div className="d-card" style={{ marginTop: 24, padding: 'clamp(24px, 3.4vw, 44px)', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 'clamp(20px, 3vw, 40px)', alignItems: 'start' }}>
                  <div>
                    <Kicker>Kostenlos · Ihr Kundenbereich</Kicker>
                    <h2 className="display" style={{ fontSize: 'clamp(22px, 2.4vw, 30px)', lineHeight: 1.2, margin: '14px 0 10px' }}>{accent(fromScratch ? 'Besprechen wir *Ihren Start*' : 'Wir prüfen, wie man Sie *heute findet*')}</h2>
                    <p style={{ fontSize: 15.5, lineHeight: 1.6, color: 'var(--muted)', margin: 0 }}>
                      {fromScratch
                        ? 'Legen Sie Ihren Kundenbereich an und tragen Sie kurz Ihr Unternehmen ein. Danach wählen Sie direkt einen Termin für ein kostenloses Gespräch von 20 Minuten.'
                        : 'Legen Sie Ihren Kundenbereich an und tragen Sie Ihr Unternehmen ein. Wir analysieren Google, Website, KI-Suche und Social Media. Den Bericht und einen Termin für das Gespräch finden Sie danach dort.'}
                    </p>
                  </div>
                  <AccountStep submitLabel="Kundenbereich anlegen" loggedInLabel="Weiter zum Kundenbereich" onAuthed={saveAndGo}
                    googleNext="/kundenbereich" onBeforeGoogle={saveForGoogle} />
                </div>
                <p style={{ textAlign: 'center', margin: '20px 0 0' }}>
                  <button type="button" onClick={() => setStep(0)} className="d-link" style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', font: 'inherit', fontWeight: 700, fontSize: 15 }}>Antworten ändern</button>
                </p>
                {from && <span hidden data-from={from} />}
              </>
            )}
          </div>
        </section>
      </main>
      <Footer />
    </>
  )
}

// Unknown URL — real "not found" instead of silently rendering the landing page.
function NotFoundPage() {
  usePageMeta('Seite nicht gefunden | OrtsFuchs', 'Diese Seite existiert nicht.')
  if (isServer && ssr.meta) ssr.meta.noindex = true
  useEffect(() => {
    let robots = document.head.querySelector('meta[name="robots"]') as HTMLMetaElement | null
    if (!robots) {
      robots = document.createElement('meta')
      robots.name = 'robots'
      document.head.appendChild(robots)
    }
    robots.content = 'noindex'
  }, [])
  // Die angefragte Adresse zeigen wir wie eine Suchanfrage (nur im Browser bekannt).
  const [asked, setAsked] = useState('')
  useEffect(() => { setAsked(decodeURIComponent(window.location.pathname)) }, [])
  const ways: [string, string, string][] = [
    ['Startseite', 'Alles über lokale Sichtbarkeit auf einen Blick.', '/'],
    ['Wo man Sie sucht', 'KI-Suche, Google Maps, Google Search und Social Media.', '/leistungen'],
    ['Preise', 'Google-Profil ab 149 €, Websites als Monatspaket.', '/preise'],
    ['Ratgeber', 'Ehrliche Antworten auf die häufigsten Fragen.', '/ratgeber'],
  ]
  return (
    <>
      <Nav />
      <main id="inhalt" className="rx-404">
        <div className="rx-404-halo" aria-hidden="true" />
        <section className="rx-404-hero" aria-labelledby="rx-404-title">
          <p className="rx-404-badge"><span />Fehler 404</p>
          <div className="rx-404-code" aria-hidden="true">
            <span>4</span>
            <span className="rx-404-pin">
              <svg viewBox="77.3 0 357.4 512" width="100%" height="100%">
                <path d="M310.1 8.5c-17-5.4-35.6-8.5-54.5-8.5C201.1 0 152 24.7 119.1 63.8l84.3 70.8z" fill="#1a73e8" />
                <path d="M119.1 63.8C93.2 94.7 77.3 135 77.3 178.3c0 33.6 6.6 60.7 17.8 85.1l108.3-128.8z" fill="#ea4335" />
                <path d="M256 110.2c37.9 0 68.4 30.5 68.4 68.4 0 16.6-6.2 32.1-16.2 44.1 0 0 53.8-64.2 106.3-126.5-21.7-41.8-59.2-73.5-104.4-87.8L203.4 134.6c12.8-14.7 31.3-24.4 52.6-24.4" fill="#4285f4" />
                <path d="M256 246.7c-37.9 0-68.4-30.5-68.4-68.4 0-16.6 5.8-32.1 15.9-43.7L95.1 263.3c18.6 41 49.5 74.2 81.2 115.6l131.9-156.6c-12.8 15.1-31.3 24.4-52.2 24.4" fill="#fbbc04" />
                <path d="M305.9 422.3c59.6-93.2 128.8-135.3 128.8-243.6 0-29.8-7.3-57.6-20.1-82.4L176.3 379c10.1 13.1 20.5 28.2 30.5 43.7 36.4 56.1 26.3 89.3 49.5 89.3s13.2-33.6 49.6-89.7" fill="#34a853" />
              </svg>
              <i className="rx-404-shadow" />
            </span>
            <span>4</span>
          </div>
          <h1 id="rx-404-title" className="display">Diese Adresse<br /><em>finden wir nicht.</em></h1>
          <p className="rx-404-lead">Vielleicht hat sich ein Tippfehler eingeschlichen oder die Seite ist umgezogen. Ihrem Betrieb soll das nicht passieren: Den finden Kunden bei uns sicher.</p>
          {asked && (
            <p className="rx-404-query"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" /><path d="m15.5 15.5 5 5" /></svg>
              <span>{asked}</span><small>0 Ergebnisse</small></p>
          )}
        </section>
        <nav className="rx-404-ways" aria-label="Hier geht es weiter">
          {ways.map(([title, text, href]) => (
            <a key={href} href={href} className="rx-404-way">
              <strong>{title}</strong>
              <span>{text}</span>
              <i aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M6 18 18 6M6 6h12v12" /></svg></i>
            </a>
          ))}
        </nav>
        <section className="rx-404-check" aria-labelledby="rx-404-check-title">
          <h2 id="rx-404-check-title" className="display">Wenn Sie schon hier sind: <em>Wie sichtbar ist Ihr Unternehmen?</em></h2>
          <CompanySearch variant="plain" buttonLabel="Mein Unternehmen prüfen" placeholder="Ihr Firmenname und Ort" inputLabel="Ihr Firmenname und Ort" />
          <small>Kostenlos &amp; unverbindlich</small>
        </section>
      </main>
      <Footer />
    </>
  )
}
