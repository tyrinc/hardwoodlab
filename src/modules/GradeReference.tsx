// The Grades — a non-interactive reference module covering the standard
// NHLA grades in full, including the sound-cutting grades (No. 2B, No. 3B)
// that the Board Grader lab doesn't simulate. Same caveat as everywhere
// else in the app: a simplified teaching summary, not the official rules.

interface GradeInfo {
  id: string
  name: string
  aka?: string
  stats: [string, string][]
  bars: { n: number; sound?: boolean; label?: string }[]
  body: string
  uses: string
}

const UPPER: GradeInfo[] = [
  {
    id: 'g-fas',
    name: 'FAS',
    aka: 'from “Firsts and Seconds”',
    stats: [
      ['Min board', '6″ wide × 8′ long'],
      ['Smallest cutting', '4″ × 5′ or 3″ × 7′'],
      ['Cuttings allowed', 'SM ÷ 4, at most 4'],
      ['Graded on', 'Both faces'],
    ],
    bars: [{ n: 10, label: '83⅓% of the face, clear' }],
    body: 'The top standard grade. Both faces must independently yield 83⅓% clear wood in a handful of large cuttings — a 12-SM board gets just three. Long, wide, clear runs are the whole point; light wane is admitted along the edges, which is why a top board can still carry a rough edge.',
    uses: 'Fine furniture, architectural millwork, mouldings, export stock.',
  },
  {
    id: 'g-f1f',
    name: 'FAS One Face',
    aka: 'written FAS1F',
    stats: [
      ['Min board', '6″ × 8′'],
      ['Smallest cutting', 'FAS sizes, on the face'],
      ['Cuttings allowed', 'SM ÷ 4 (at most 4), on the face'],
      ['Graded on', 'Best face · back must make No. 1 Common'],
    ],
    bars: [
      { n: 10, label: 'face — 83⅓% clear' },
      { n: 8, label: 'back — 66⅔% clear' },
    ],
    body: 'One FAS face over a back that grades at least No. 1 Common. Much of what trades as “FAS” is really a combination of FAS and FAS1F in the same bundle — one great face over a sound back is all you need anywhere only one face shows.',
    uses: 'Everything FAS does where one face shows — panels, casework, doors.',
  },
  {
    id: 'g-sel',
    name: 'Selects',
    aka: 'often sold as “Selects & Better”',
    stats: [
      ['Min board', '4″ × 6′'],
      ['Smallest cutting', 'FAS sizes, on the face'],
      ['Cuttings allowed', 'SM ÷ 4 (at most 4), on the face'],
      ['Graded on', 'Best face · back must make No. 1 Common'],
    ],
    bars: [
      { n: 10, label: 'face — 83⅓% clear' },
      { n: 8, label: 'back — 66⅔% clear' },
    ],
    body: 'FAS1F requirements admitted on smaller boards: the face grades FAS and the back at least No. 1 Common, but boards from 4″ wide and 6′ long qualify. It lets shorter, narrower boards earn upper-grade prices — a staple of the northern hardwood trade.',
    uses: 'Upper-grade work at smaller sizes — doors, face frames, trim.',
  },
]

const COMMON: GradeInfo[] = [
  {
    id: 'g-1c',
    name: 'No. 1 Common',
    aka: 'written #1C · the “cabinet grade”',
    stats: [
      ['Min board', '3″ × 4′'],
      ['Smallest cutting', '4″ × 2′ or 3″ × 3′'],
      ['Cuttings allowed', '(SM + 1) ÷ 3, at most 5'],
      ['Graded on', 'The poorer face'],
    ],
    bars: [{ n: 8, label: '66⅔% of the face, clear' }],
    body: 'The everyday hardwood grade. Two-thirds of the poor face must come clear, in medium cuttings sized for cabinet doors and furniture parts. A board that misses FAS by a single knot usually lands here — which is why No. 1 Common is often the smart buy for a shop that crosscuts everything into parts anyway.',
    uses: 'Cabinet parts, furniture, flooring blanks.',
  },
  {
    id: 'g-2a',
    name: 'No. 2A Common',
    aka: 'written #2AC · the “economy grade”',
    stats: [
      ['Min board', '3″ × 4′'],
      ['Smallest cutting', '3″ × 2′'],
      ['Cuttings allowed', 'SM ÷ 2, at most 7'],
      ['Graded on', 'The poorer face'],
    ],
    bars: [{ n: 6, label: '50% of the face, clear' }],
    body: 'Half the poor face, clear, in small cuttings. This is the classic flooring grade — narrow strips don’t care where the knots were.',
    uses: 'Hardwood flooring, small furniture parts.',
  },
  {
    id: 'g-2b',
    name: 'No. 2B Common',
    stats: [
      ['Min board', '3″ × 4′'],
      ['Smallest cutting', '3″ × 2′'],
      ['Cuttings allowed', 'SM ÷ 2, at most 7'],
      ['Graded on', 'The poorer face'],
    ],
    bars: [{ n: 6, sound: true, label: '50% of the face, sound' }],
    body: 'The same arithmetic as No. 2A, but the cuttings only need to be sound, not clear — tight knots, stain, and worm holes ride along. Think of it as the paint grade.',
    uses: 'Painted parts, interior framing of furniture.',
  },
  {
    id: 'g-3a',
    name: 'No. 3A Common',
    aka: 'written #3AC',
    stats: [
      ['Min board', '3″ × 4′'],
      ['Smallest cutting', '3″ × 2′'],
      ['Cuttings allowed', 'No limit'],
      ['Graded on', 'The poorer face'],
    ],
    bars: [{ n: 4, label: '33⅓% of the face, clear' }],
    body: 'A third of the poor face in clear cuttings, with no limit on how many pieces it takes to get there.',
    uses: 'Rustic flooring, pallets, crating.',
  },
  {
    id: 'g-3b',
    name: 'No. 3B Common',
    stats: [
      ['Min board', '3″ × 4′'],
      ['Smallest cutting', '1½″ × 2′'],
      ['Cuttings allowed', 'No limit'],
      ['Graded on', 'The poorer face'],
    ],
    bars: [{ n: 3, sound: true, label: '25% of the face, sound' }],
    body: 'The floor of the standard grades: a quarter of the face in sound cuttings as small as 1½″ × 2′. Below this, a board is simply below grade — mill culls.',
    uses: 'Pallets, blocking, industrial lumber.',
  },
]

interface RefRow {
  name: string
  note?: string
  board: string
  cutting: string
  clear: string
  cuts: string
}

const REF_ROWS: RefRow[] = [
  { name: 'FAS', board: '6″ × 8′', cutting: '4″ × 5′ or 3″ × 7′', clear: '83⅓%', cuts: 'SM ÷ 4 (max 4)' },
  { name: 'FAS1F', note: 'back ≥ #1C', board: '6″ × 8′', cutting: 'FAS on the best face', clear: '83⅓%', cuts: 'SM ÷ 4 (max 4)' },
  { name: 'Selects', note: 'back ≥ #1C', board: '4″ × 6′', cutting: 'FAS on the best face', clear: '83⅓%', cuts: 'SM ÷ 4 (max 4)' },
  { name: '#1C', note: 'No. 1 Common', board: '3″ × 4′', cutting: '4″ × 2′ or 3″ × 3′', clear: '66⅔%', cuts: '(SM + 1) ÷ 3 (max 5)' },
  { name: '#2AC', note: 'No. 2A Common', board: '3″ × 4′', cutting: '3″ × 2′', clear: '50%', cuts: 'SM ÷ 2 (max 7)' },
  { name: 'No. 2B Common', note: 'sound cuttings', board: '3″ × 4′', cutting: '3″ × 2′', clear: '50% sound', cuts: 'SM ÷ 2' },
  { name: '#3AC', note: 'No. 3A Common', board: '3″ × 4′', cutting: '3″ × 2′', clear: '33⅓%', cuts: 'No limit' },
  { name: 'No. 3B Common', note: 'sound cuttings', board: '3″ × 4′', cutting: '1½″ × 2′', clear: '25% sound', cuts: 'No limit' },
]

function YieldBar({ n, sound }: { n: number; sound?: boolean }) {
  return (
    <span className={sound ? 'ybar sound' : 'ybar'} role="img" aria-label={`${n} of 12 twelfths`}>
      {Array.from({ length: 12 }, (_, i) => (
        <i key={i} className={i < n ? 'on' : ''} />
      ))}
    </span>
  )
}

function GradeCard({ g }: { g: GradeInfo }) {
  return (
    <article className="gcard" id={g.id}>
      <header>
        <h3>{g.name}</h3>
        {g.aka && <span className="aka">{g.aka}</span>}
      </header>
      <div className="gstats">
        {g.stats.map(([k, v]) => (
          <div className="gstat" key={k}>
            <div className="k">{k}</div>
            <div className="v">{v}</div>
          </div>
        ))}
      </div>
      <div className="gyield">
        {g.bars.map((b, i) => (
          <div className="row" key={i}>
            <YieldBar n={b.n} sound={b.sound} />
            <span className="pct">{b.label}</span>
          </div>
        ))}
      </div>
      <p>{g.body}</p>
      <p className="uses"><b>Where it goes:</b> {g.uses}</p>
    </article>
  )
}

/**
 * Static worked example: a 4/4 board, 8″ × 12′ (SM 8, 96 cutting units),
 * with a split, a knot, and edge wane. The two best clear cuttings tally
 * 42.7 + 33.6 = 76.3 units — short of the 80 FAS requires, comfortably
 * past the 64 No. 1 Common requires. Geometry below is drawn to scale
 * at 5 px per inch, with the board inset at (12, 12).
 */
function ExampleBoard() {
  return (
    <svg viewBox="0 0 744 76" aria-label="Example board with a split, a knot, and wane, showing two clear cuttings">
      <rect x="12" y="12" width="720" height="40" rx="3" fill="#dcbd90" stroke="rgba(0,0,0,0.18)" />
      <path d="M12 20 H726 M12 32 H726 M12 44 H726" stroke="rgba(122,92,62,0.18)" fill="none" />
      {/* wane along the top-right edge */}
      <polygon points="512,12 732,12 732,19 528,16" fill="#8a6a45" />
      {/* split at the left end */}
      <polygon points="12,24 82,27 12,30" fill="#6b4a2f" />
      {/* knot near mid-length */}
      <circle cx="412" cy="39" r="6.5" fill="#6b4a2f" />
      <circle cx="412" cy="39" r="3" fill="#4c3320" />
      {/* the two best clear cuttings */}
      <g fill="rgba(45,115,99,0.13)" stroke="#2D7363" strokeWidth="1.5">
        <rect x="82" y="12.8" width="320" height="38.4" rx="2" />
        <rect x="422" y="19.5" width="310" height="31.7" rx="2" />
      </g>
      <text className="excut" x="242" y="35">A · 8″ × 5′ 4″ · 42.7 units</text>
      <text className="excut" x="577" y="38">B · 6½″ × 5′ 2″ · 33.6 units</text>
      <text className="exlabel" x="30" y="66">split</text>
      <text className="exlabel" x="412" y="66">knot</text>
      <text className="exlabel" x="622" y="8">wane</text>
    </svg>
  )
}

interface Props {
  onOpenLab?: () => void
}

export function GradeReference({ onOpenLab }: Props) {
  const jump = (id: string) =>
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })

  return (
    <div className="gpage">
      <div className="gwrap">
        <header className="ghero">
          <div className="kicker">Hardwood Lab · Reference</div>
          <h1>The NHLA grades</h1>
          <p className="sub">
            The National Hardwood Lumber Association rules are the trading language of
            North American hardwood. This guide walks the standard grades from FAS down
            to No. 3B Common — what each one promises, and how a grader gets there.
          </p>
          <nav className="gtoc" aria-label="Jump to a grade">
            {[...UPPER, ...COMMON].map(g => (
              <button key={g.id} onClick={() => jump(g.id)}>{g.name}</button>
            ))}
            <button onClick={() => jump('g-table')}>Quick reference</button>
          </nav>
        </header>

        <section className="gsec">
          <h2>Yield, not beauty</h2>
          <p>
            A hardwood grade doesn’t score how a board looks. It predicts how much clear,
            usable wood a rip-and-crosscut shop can recover from it, in rectangular pieces
            called <b>cuttings</b>. A top-grade board must give up nearly all of its face in
            a few large clear cuttings; the lower grades give up less, in more and smaller
            pieces. That’s the whole system — every rule below is bookkeeping in service of
            that one idea.
          </p>
        </section>

        <section className="gsec">
          <h2>Three numbers drive everything</h2>
          <div className="mrow">
            <div className="mcard">
              <h3>Surface Measure (SM)</h3>
              <div className="formula">width (in) × length (ft) ÷ 12</div>
              <p>
                The area of the board’s face in square feet, rounded to a whole foot.
                Nearly every rule — required yield, cuttings allowed — keys off it.
              </p>
            </div>
            <div className="mcard">
              <h3>Cutting units</h3>
              <div className="formula">width (in) × length (ft)</div>
              <p>
                How clear wood is tallied. Each square foot of SM holds 12 units, so a
                grade’s yield is quoted in twelfths: FAS wants 10 of every 12.
              </p>
            </div>
            <div className="mcard">
              <h3>Board feet</h3>
              <div className="formula">SM × thickness (in)</div>
              <p>
                The tally volume, counted in whole feet from the rounded SM (the exact
                decimal rides along in parentheses). Thickness is quoted in quarters:
                4/4 = 1″, 5/4 = 1¼″, 8/4 = 2″.
              </p>
            </div>
          </div>
        </section>

        <section className="gsec">
          <h2>How a board is graded</h2>
          <ol className="gsteps">
            <li><span><b>Measure.</b> Species, thickness, width, length — and from those, the SM.</span></li>
            <li><span><b>Pick the grading face.</b> Hardwood is graded from the poorer face. FAS must hold on both faces; FAS1F and Selects are the exceptions, graded from the better face with a minimum for the back.</span></li>
            <li><span><b>Look up the grade’s requirements.</b> Minimum board size, minimum cutting size, number of cuttings allowed, and required yield — all keyed to SM.</span></li>
            <li><span><b>Place imaginary cuttings.</b> The fewest, largest defect-free rectangles the face allows, each at least the minimum cutting size.</span></li>
            <li><span><b>Tally the units.</b> Width in inches × length in feet, summed across the cuttings. Reach the grade’s share of SM × 12 and the board makes the grade; miss it and you drop a rung and try again.</span></li>
          </ol>
        </section>

        <section className="gsec">
          <h2>Two kinds of cutting</h2>
          <div className="gdefs">
            <dl className="gdef">
              <dt>Clear-face cutting</dt>
              <dd>
                Free of defects on the cutting’s face; the reverse side must be sound.
                This is the standard from FAS down through No. 3A Common.
              </dd>
            </dl>
            <dl className="gdef">
              <dt>Sound cutting</dt>
              <dd>
                Defects that don’t weaken the piece are admitted — tight knots, stain,
                mineral, worm holes — but no rot, pith, shake, or wane. This is the
                standard for No. 2B and No. 3B Common.
              </dd>
            </dl>
          </div>
        </section>

        <section className="gsec">
          <div className="kicker">The upper grades</div>
          <h2>FAS, FAS One Face, and Selects</h2>
          <p className="lede">
            Long, wide, mostly clear boards for work where the wood shows. All three lean
            on the same FAS cutting rules — they differ in board size and in what the back
            face must do.
          </p>
          <div className="gcards">
            {UPPER.map(g => <GradeCard key={g.id} g={g} />)}
          </div>
        </section>

        <section className="gsec">
          <div className="kicker">The Common grades</div>
          <h2>No. 1 through No. 3B</h2>
          <p className="lede">
            Graded from the poorer face, in smaller cuttings and more of them. Don’t read
            “Common” as an insult — these grades feed most furniture, cabinet, and flooring
            production, because shops cut everything into parts anyway.
          </p>
          <div className="gcards">
            {COMMON.map(g => <GradeCard key={g.id} g={g} />)}
          </div>
        </section>

        <section className="gsec">
          <div className="kicker">Worked example</div>
          <h2>Missing FAS by 3.7 units</h2>
          <p>
            A 4/4 board, 8″ wide × 12′ long: that’s SM 8 — a face worth 96 cutting units,
            tallying 8 board feet. It has a split at one end, a knot near the middle, and
            wane along one edge; both faces are alike. The grader takes the two largest
            clear cuttings the face allows (below), adds up their units, then checks that
            total against each grade from the top down — stopping at the first grade the
            board meets:
          </p>
          <div className="excard">
            <ExampleBoard />
            <div className="tscroll">
              <table className="gtable">
                <thead>
                  <tr>
                    <th>Grade tried</th>
                    <th>Cuttings allowed</th>
                    <th>Units required</th>
                    <th>Units found</th>
                    <th>Verdict</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>FAS</td>
                    <td>2</td>
                    <td>80 <span className="dim">(83⅓%)</span></td>
                    <td>76.3 <span className="dim">(79%)</span></td>
                    <td><span className="no">✕</span> short by 3.7</td>
                  </tr>
                  <tr>
                    <td>FAS1F · Selects</td>
                    <td colSpan={3}><span className="dim">needs one FAS-quality face — both faces here are alike</span></td>
                    <td><span className="no">✕</span> no FAS face</td>
                  </tr>
                  <tr>
                    <td>#1C</td>
                    <td>3 <span className="dim">(2 used)</span></td>
                    <td>64 <span className="dim">(66⅔%)</span></td>
                    <td>76.3 <span className="dim">(79%)</span></td>
                    <td><span className="ok">✓</span> clears 64 — grade found</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
          <p>
            So this is a No. 1 Common board: it falls short of FAS’s 80 units but clears
            No. 1 Common’s 64 with room to spare. The split, knot, and wane are never
            deducted — they only limit where clear rectangles can fit, which is what holds
            the yield to 76.3. That 3.7-unit gap is the whole difference between No. 1 Common
            and FAS money.
          </p>
        </section>

        <section className="gsec" id="g-table">
          <h2>Quick reference</h2>
          <div className="tscroll">
            <table className="gtable">
              <thead>
                <tr>
                  <th>Grade</th>
                  <th>Min board</th>
                  <th>Smallest cutting</th>
                  <th>Clear wood</th>
                  <th>Cuttings allowed</th>
                </tr>
              </thead>
              <tbody>
                {REF_ROWS.map(r => (
                  <tr key={r.name}>
                    <td>
                      {r.name}
                      {r.note && <div className="note">{r.note}</div>}
                    </td>
                    <td>{r.board}</td>
                    <td>{r.cutting}</td>
                    <td>{r.clear}</td>
                    <td>{r.cuts}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="lede">Under 25% sound, a board falls below grade.</p>
        </section>

        <section className="gsec">
          <h2>The fine print</h2>
          <p>
            The official rule book carves out exceptions this guide skips: some species are
            admitted to grades at different sizes and yields (walnut FAS, for instance,
            admits smaller boards), and there are special grades such as Sound Wormy —
            No. 1 Common rules with worm holes admitted.
          </p>
          <p>
            Everything on this page is a simplified teaching summary of NHLA-style rules,
            matching the conventions of this app’s Board Grader. The lab estimates FAS,
            FAS1F, Selects, #1C, #2AC, and #3AC; the sound-cutting grades
            (No. 2B, No. 3B) are described here for completeness. None of it is an official
            grade — real tallies follow the current NHLA <i>Rules for the Measurement &amp;
            Inspection of Hardwood &amp; Cypress</i>.
          </p>
          {onOpenLab && (
            <p className="gcta">
              Ready to try it? <button className="why-btn" onClick={onOpenLab}>Open the Board Grader and build a board →</button>
            </p>
          )}
        </section>
      </div>
    </div>
  )
}
