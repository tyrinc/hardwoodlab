// Volume Converter — a tools module that converts a lumber quantity between the
// units a hardwood trader works in: MBF, board feet, cubic meters and feet,
// square meters and feet, and lineal feet. The area/length conversions need a
// cross-section, so width and thickness (in inches) feed SQFT, SQM, and LF.
//
// This is straight unit arithmetic, not a board tally — so results carry their
// decimals rather than following the whole-foot SM rounding the Board Grader
// uses. All conversions route through board feet as the common pivot.

import { useEffect, useMemo, useRef, useState } from 'react'
import { useDialog } from '../ui/useDialog'

// 1 BF = 144 in³; 1 in = 25.4 mm exactly, so 1 m³ = 1 / (144 × 0.0254³) BF.
const BF_PER_M3 = 423.776
const BF_PER_FT3 = 12 // 1 ft³ = 12 board feet
const SQFT_PER_SQM = 10.7639
const DASH = '—'

type UnitKey = 'mbf' | 'bf' | 'm3' | 'ft3' | 'sqft' | 'sqm' | 'lf'

const UNIT_OPTIONS: { key: UnitKey; label: string }[] = [
  { key: 'mbf', label: 'MBF' },
  { key: 'bf', label: 'Board Feet (BF)' },
  { key: 'm3', label: 'Cubic Meters (m³)' },
  { key: 'ft3', label: 'Cubic Feet (ft³)' },
  { key: 'sqft', label: 'Square Feet (sq ft)' },
  { key: 'sqm', label: 'Square Meters (m²)' },
  { key: 'lf', label: 'Lineal Feet (LF)' },
]

const UNIT_LABEL: Record<UnitKey, string> = {
  mbf: 'MBF',
  bf: 'Board Feet',
  m3: 'Cubic Meters',
  ft3: 'Cubic Feet',
  sqft: 'Square Feet',
  sqm: 'Square Meters',
  lf: 'Lineal Feet',
}

interface Results {
  bf: number
  mbf: number
  m3: number
  ft3: number
  /** null when the cross-section it depends on is missing */
  sqft: number | null
  sqm: number | null
  lf: number | null
}

/** a dimension field's value: a positive number, or null when blank or invalid */
function parseDim(s: string): number | null {
  const n = parseFloat(s)
  return isFinite(n) && n > 0 ? n : null
}

/**
 * All conversions pivot through board feet. Returns null when there's nothing
 * to convert: no positive quantity, or an input unit that needs a width or
 * thickness that hasn't been given. Outputs that need a missing dimension are
 * null rather than guessed.
 */
function compute(value: number, unit: UnitKey, width: number | null, thick: number | null): Results | null {
  if (!isFinite(value) || value <= 0) return null

  let bf: number
  switch (unit) {
    case 'bf': bf = value; break
    case 'mbf': bf = value * 1000; break
    case 'm3': bf = value * BF_PER_M3; break
    case 'ft3': bf = value * BF_PER_FT3; break
    case 'sqft':
      if (thick === null) return null
      bf = value * thick
      break
    case 'sqm':
      if (thick === null) return null
      bf = value * SQFT_PER_SQM * thick
      break
    case 'lf':
      if (thick === null || width === null) return null
      bf = (value * width * thick) / 12
      break
  }

  return {
    bf,
    mbf: bf / 1000,
    m3: bf / BF_PER_M3,
    ft3: bf / BF_PER_FT3,
    sqft: thick === null ? null : bf / thick,
    sqm: thick === null ? null : bf / thick / SQFT_PER_SQM,
    lf: thick === null || width === null ? null : (bf * 12) / (width * thick),
  }
}

/** Copy text, falling back to a hidden textarea where the Clipboard API is unavailable. */
async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    // permission denied or not focused: try the fallback
  }
  try {
    const ta = document.createElement('textarea')
    ta.value = text
    ta.style.position = 'fixed'
    ta.style.opacity = '0'
    document.body.appendChild(ta)
    ta.select()
    const ok = document.execCommand('copy')
    ta.remove()
    return ok
  } catch {
    return false
  }
}

function fmt(n: number | null): string {
  if (n === null) return DASH
  if (n === 0) return '0'
  const abs = Math.abs(n)
  if (abs >= 1000) return n.toLocaleString('en-US', { maximumFractionDigits: 2 })
  if (abs >= 1) return n.toLocaleString('en-US', { maximumFractionDigits: 4 })
  return n.toLocaleString('en-US', { maximumFractionDigits: 6 })
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

// A shareable PNG of the results, drawn in the TYR light palette.
function renderImage(res: Results, inputSummary: string, width: number | null, thick: number | null): string {
  const dpr = 2
  const W = 600 * dpr
  const pad = 40 * dpr
  // Match the app's UI font stack so the shared PNG reads like the on-screen results.
  const SANS = 'Inter, Aptos, "Helvetica Neue", Arial, sans-serif'

  const data = [
    { label: 'Board Feet', value: fmt(res.bf) },
    { label: 'MBF', value: fmt(res.mbf) },
    { label: 'Cubic Meters', value: fmt(res.m3) },
    { label: 'Cubic Feet', value: fmt(res.ft3) },
    { label: thick === null ? 'Square Feet' : `Square Feet @ ${thick}"`, value: fmt(res.sqft) },
    { label: thick === null ? 'Square Meters' : `Square Meters @ ${thick}"`, value: fmt(res.sqm) },
    { label: width === null || thick === null ? 'Lineal Feet' : `Lineal Feet @ ${width}" × ${thick}"`, value: fmt(res.lf) },
  ]

  const titleH = 50 * dpr
  const subtitleH = 30 * dpr
  const rowH = 70 * dpr
  const rowGap = 12 * dpr
  const colGap = 12 * dpr
  const gridTop = pad + titleH + subtitleH + 20 * dpr
  const cols = 2
  const rows = Math.ceil(data.length / cols)
  const colW = (W - pad * 2 - colGap) / cols
  const gridH = rows * rowH + (rows - 1) * rowGap
  const footerH = 40 * dpr
  const H = gridTop + gridH + footerH + pad

  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')!

  const bg = ctx.createLinearGradient(0, 0, 0, H)
  bg.addColorStop(0, '#F7F5F0')
  bg.addColorStop(1, '#EEEAE0')
  ctx.fillStyle = bg
  roundRect(ctx, 0, 0, W, H, 20 * dpr)
  ctx.fill()
  ctx.strokeStyle = '#C8C1B4'
  ctx.lineWidth = 2 * dpr
  roundRect(ctx, 1 * dpr, 1 * dpr, W - 2 * dpr, H - 2 * dpr, 19 * dpr)
  ctx.stroke()

  ctx.textAlign = 'center'
  ctx.fillStyle = '#2D7363'
  ctx.font = `700 ${22 * dpr}px ${SANS}`
  ctx.fillText('Volume Converter', W / 2, pad + 28 * dpr)
  ctx.fillStyle = '#4A4540'
  ctx.font = `${13 * dpr}px ${SANS}`
  ctx.fillText(`Input: ${inputSummary}`, W / 2, pad + titleH + 12 * dpr)

  for (let i = 0; i < data.length; i++) {
    const col = i % cols
    const row = Math.floor(i / cols)
    const x = pad + col * (colW + colGap)
    const y = gridTop + row * (rowH + rowGap)
    ctx.fillStyle = '#FFFFFF'
    roundRect(ctx, x, y, colW, rowH, 10 * dpr)
    ctx.fill()
    ctx.strokeStyle = '#EEEAE0'
    ctx.lineWidth = 1 * dpr
    roundRect(ctx, x, y, colW, rowH, 10 * dpr)
    ctx.stroke()
    ctx.fillStyle = '#191715'
    ctx.font = `600 ${20 * dpr}px ${SANS}`
    ctx.fillText(data[i].value, x + colW / 2, y + 32 * dpr)
    ctx.fillStyle = '#4A4540'
    ctx.font = `${10 * dpr}px ${SANS}`
    ctx.fillText(data[i].label.toUpperCase(), x + colW / 2, y + 54 * dpr)
  }

  ctx.fillStyle = '#9A8D7E'
  ctx.font = `${10 * dpr}px ${SANS}`
  ctx.fillText('TYR HARDWOOD LAB', W / 2, H - pad + 10 * dpr)

  return canvas.toDataURL('image/png')
}

const RESULT_ROWS: { key: keyof Results; unit: UnitKey; dim?: 'thick' | 'both'; wide?: boolean }[] = [
  { key: 'bf', unit: 'bf' },
  { key: 'mbf', unit: 'mbf' },
  { key: 'm3', unit: 'm3' },
  { key: 'ft3', unit: 'ft3' },
  { key: 'sqft', unit: 'sqft', dim: 'thick' },
  { key: 'sqm', unit: 'sqm', dim: 'thick' },
  { key: 'lf', unit: 'lf', dim: 'both', wide: true },
]

export function VolumeConverter() {
  const [value, setValue] = useState('')
  const [unit, setUnit] = useState<UnitKey>('mbf')
  const [width, setWidth] = useState('6')
  const [thick, setThick] = useState('1')
  const [toast, setToast] = useState<{ key: string; ok: boolean } | null>(null)
  const [allCopied, setAllCopied] = useState<'ok' | 'failed' | null>(null)
  const [image, setImage] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  const w = parseDim(width)
  const t = parseDim(thick)
  const res = useMemo(() => compute(parseFloat(value), unit, w, t), [value, unit, w, t])

  // say what's missing instead of quietly assuming a 6" x 1" cross-section
  const needsThick = unit === 'sqft' || unit === 'sqm' || unit === 'lf'
  const needsWidth = unit === 'lf'
  const hints: string[] = []
  if (value !== '' && !(parseFloat(value) > 0)) hints.push('Enter a quantity above 0.')
  if (t === null) hints.push(needsThick ? 'Enter a thickness above 0 to convert from this unit.' : 'Enter a thickness above 0 for square feet, square meters and lineal feet.')
  if (w === null) hints.push(needsWidth ? 'Enter a width above 0 to convert from lineal feet.' : 'Enter a width above 0 for lineal feet.')

  const dimNote = (dim?: 'thick' | 'both') => {
    if (dim === 'thick' && t !== null) return `@ ${t}" thick`
    if (dim === 'both' && t !== null && w !== null) return `@ ${w}" × ${t}"`
    return ''
  }

  const resultsText = () => {
    if (!res) return ''
    return RESULT_ROWS.filter(r => res[r.key] !== null).map(r => {
      const note = dimNote(r.dim)
      return `${UNIT_LABEL[r.unit]}: ${fmt(res[r.key])}${note ? ' ' + note : ''}`
    }).join('\n')
  }

  const copyOne = async (r: (typeof RESULT_ROWS)[number]) => {
    if (!res || res[r.key] === null) return
    const note = dimNote(r.dim)
    const text = `${UNIT_LABEL[r.unit]}: ${fmt(res[r.key])}${note ? ' ' + note : ''}`
    const ok = await copyText(text)
    setToast({ key: r.key, ok })
    setTimeout(() => setToast(c => (c?.key === r.key ? null : c)), ok ? 900 : 1800)
  }

  const copyAll = async () => {
    if (!res) return
    const ok = await copyText(resultsText())
    setAllCopied(ok ? 'ok' : 'failed')
    setTimeout(() => setAllCopied(null), 1500)
  }

  const makeImage = () => {
    if (!res) return
    const inputSummary = `${value} ${UNIT_LABEL[unit]}`
    setImage(renderImage(res, inputSummary, w, t))
  }

  return (
    <div className="gpage">
      <div className="convwrap">
        <header className="ghero">
          <div className="kicker">Hardwood Lab · Tools</div>
          <h1>Volume Converter</h1>
          <p className="sub">
            Enter a quantity in any unit and get it in all the others — board feet, MBF,
            cubic meters, cubic feet, square feet, square meters, and lineal feet. The
            area and length conversions need a cross-section, so set width and thickness.
          </p>
        </header>

        <section className="convcard">
          <div className="convcard-label"><span className="convdot" /> Input</div>
          <div className="convrow">
            <div className="convfield">
              <label htmlFor="conv-value">Value</label>
              <input
                id="conv-value"
                ref={inputRef}
                type="number"
                inputMode="decimal"
                placeholder="0.00"
                min="0"
                step="any"
                value={value}
                onChange={e => setValue(e.target.value)}
              />
            </div>
            <div className="convfield">
              <label htmlFor="conv-unit">Unit</label>
              <select id="conv-unit" value={unit} onChange={e => setUnit(e.target.value as UnitKey)}>
                {UNIT_OPTIONS.map(o => (
                  <option key={o.key} value={o.key}>{o.label}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="convrow">
            <div className="convfield">
              <label htmlFor="conv-width">Width (inches)</label>
              <input
                id="conv-width"
                type="number"
                inputMode="decimal"
                placeholder="6"
                min="0"
                step="any"
                value={width}
                aria-invalid={w === null}
                onChange={e => setWidth(e.target.value)}
              />
            </div>
            <div className="convfield">
              <label htmlFor="conv-thick">Thickness (inches)</label>
              <input
                id="conv-thick"
                type="number"
                inputMode="decimal"
                placeholder="1"
                min="0"
                step="any"
                value={thick}
                aria-invalid={t === null}
                onChange={e => setThick(e.target.value)}
              />
            </div>
          </div>
          <div role="status">
            {hints.map(h => <p className="convhint" key={h}>{h}</p>)}
          </div>
        </section>

        <section className="convcard convresults-card">
          <div className="convresults-head">
            <div className="convcard-label"><span className="convdot" /> Results</div>
            <div className="convactions">
              <button className={allCopied === 'ok' ? 'convbtn done' : 'convbtn'} onClick={copyAll} disabled={!res}>
                {allCopied === 'ok' ? 'Copied' : allCopied === 'failed' ? 'Copy failed' : 'Copy all'}
              </button>
              <button className="convbtn" onClick={makeImage} disabled={!res}>Image</button>
            </div>
          </div>
          <div className="convgrid">
            {RESULT_ROWS.map(r => (
              <button
                key={r.key}
                className={r.wide ? 'convres wide' : 'convres'}
                onClick={() => copyOne(r)}
                disabled={!res || res[r.key] === null}
                title="Click to copy"
              >
                <span className="convval">{res ? fmt(res[r.key]) : DASH}</span>
                <span className="convunit">
                  {UNIT_LABEL[r.unit]}
                  {res && r.dim && <span className="convdim"> {dimNote(r.dim)}</span>}
                </span>
                {toast?.key === r.key && <span className="convtoast" role="status">{toast.ok ? 'Copied' : 'Copy failed'}</span>}
              </button>
            ))}
          </div>
        </section>

        <div className="convinfo">
          <div><b>1 board foot</b> = 1 ft × 1 ft × 1 in = 144 in³</div>
          <div><b>1 MBF</b> = 1,000 board feet</div>
          <div><b>1 m³</b> ≈ {BF_PER_M3} board feet · <b>1 ft³</b> = 12 board feet</div>
          <div><b>Square feet</b> = BF ÷ thickness · <b>Lineal feet</b> = BF × 12 ÷ (width × thickness)</div>
          <div className="convinfo-note">Width and thickness drive the SQFT, SQM, and LF conversions.</div>
        </div>
      </div>

      {image && <ImageModal image={image} onClose={() => setImage(null)} />}
    </div>
  )
}

function ImageModal({ image, onClose }: { image: string; onClose: () => void }) {
  const ref = useDialog<HTMLDivElement>(onClose)
  return (
    <div className="convmodal" onClick={onClose}>
      <div
        className="convmodal-inner"
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label="Conversion results image"
        tabIndex={-1}
        onClick={e => e.stopPropagation()}
      >
        <img src={image} alt="Volume conversion results" />
        <div className="convmodal-row">
          <a className="pill primary" href={image} download="TYR-volume-conversion.png">Download</a>
          <button className="pill plain" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  )
}
