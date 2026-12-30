import { useMemo, useState } from 'react'
import { validateIdentifier } from './engine/validateIdentifier'
import { markDuplicates } from './utils/markDuplicates'
import './App.css'

const SAMPLE_DATA = [
  'L17110MH2020PLC123456',
  'U74999DL2018PTC098765',
  'L17110MH2020PLC123456',
  'AAA-1234',
  'BBB-5678',
  'INVALID-CIN-123',
]

const EMPTY_MESSAGE = 'Enter one CIN or LLPIN per line to get started.'

function detectType(value) {
  const input = value.trim().toUpperCase()

  if (/^[A-Z]{3}-?\d{4}$/.test(input)) return 'LLPIN'
  return 'CIN'
}

function getSegment(result, key) {
  return result.segments?.[key]?.value ?? '—'
}

function getState(result) {
  return result.segments?.stateCode?.meaning ||
    result.segments?.stateCode?.value ||
    '—'
}

function getYear(result) {
  return getSegment(result, 'incorporationYear')
}

function getClassification(result) {
  if (result.type === 'LLPIN') return 'Limited Liability Partnership'

  const ownership = result.segments?.ownershipCode
  return ownership?.meaning || ownership?.value || 'Not interpreted'
}

function downloadCSV(results) {
  const headers = [
    'Original Input',
    'Normalized Identifier',
    'Type',
    'Format Status',
    'Duplicate',
    'Duplicate Of',
    'State',
    'Incorporation Year',
    'Classification',
    'Errors',
    'Warnings',
    'Registration Status',
  ]

  const escapeCell = (value) => {
    const text = String(value ?? '')
    return `"${text.replace(/"/g, '""')}"`
  }

  const rows = results.map((result) => [
    result.originalInput,
    result.normalizedIdentifier,
    result.type,
    result.formatStatus,
    result.duplicate?.isDuplicate ? 'Yes' : 'No',
    result.duplicate?.duplicateOf ?? '',
    getState(result),
    getYear(result),
    getClassification(result),
    result.errors?.join('; '),
    result.warnings?.join('; '),
    result.registrationStatus,
  ])

  const csv = [headers, ...rows]
    .map((row) => row.map(escapeCell).join(','))
    .join('\n')

  const blob = new Blob(['\uFEFF' + csv], {
    type: 'text/csv;charset=utf-8;',
  })

  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'filesure-cin-check-results.csv'
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

function StatusBadge({ status }) {
  const valid = status === 'VALID'

  return (
    <span className={`status-badge ${valid ? 'status-valid' : 'status-invalid'}`}>
      <span className="status-dot" />
      {valid ? 'Valid' : 'Invalid'}
    </span>
  )
}

function MetricCard({ label, value, icon, tone, helper }) {
  return (
    <article className="metric-card">
      <div className="metric-top">
        <span className="metric-label">{label}</span>
        <span className={`metric-icon ${tone}`}>{icon}</span>
      </div>
      <div className="metric-value">{value}</div>
      <div className="metric-helper">{helper}</div>
    </article>
  )
}

function App() {
  const [input, setInput] = useState('')
  const [identifierType, setIdentifierType] = useState('AUTO')
  const [results, setResults] = useState([])
  const [selectedId, setSelectedId] = useState(null)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [typeFilter, setTypeFilter] = useState('ALL')
  const [duplicateFilter, setDuplicateFilter] = useState(false)
  const [error, setError] = useState('')
  const [isValidating, setIsValidating] = useState(false)
  const [copied, setCopied] = useState(false)

  const summary = useMemo(() => ({
    total: results.length,
    valid: results.filter((item) => item.formatStatus === 'VALID').length,
    invalid: results.filter((item) => item.formatStatus === 'INVALID').length,
    duplicates: results.filter((item) => item.duplicate?.isDuplicate).length,
  }), [results])

  const filteredResults = useMemo(() => {
    const query = search.trim().toLowerCase()

    return results.filter((item) => {
      const matchesSearch =
        !query ||
        String(item.originalInput).toLowerCase().includes(query) ||
        item.normalizedIdentifier.toLowerCase().includes(query)

      const matchesStatus =
        statusFilter === 'ALL' || item.formatStatus === statusFilter

      const matchesType =
        typeFilter === 'ALL' || item.type === typeFilter

      const matchesDuplicate =
        !duplicateFilter || item.duplicate?.isDuplicate

      return matchesSearch && matchesStatus && matchesType && matchesDuplicate
    })
  }, [results, search, statusFilter, typeFilter, duplicateFilter])

  const selectedResult = results.find((item) => item.id === selectedId) ?? null

  function handleValidate() {
    setError('')

    const lines = input
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)

    if (!lines.length) {
      setError('Please enter at least one identifier before validating.')
      return
    }

    setIsValidating(true)

    try {
      const validated = lines.map((line, index) => {
        const type = identifierType === 'AUTO'
          ? detectType(line)
          : identifierType

        return {
          ...validateIdentifier(line, type),
          id: `${Date.now()}-${index}`,
        }
      })

      const withDuplicates = markDuplicates(validated)

      setResults(withDuplicates)
      setSelectedId(withDuplicates[0]?.id ?? null)
      setSearch('')
      setStatusFilter('ALL')
      setTypeFilter('ALL')
      setDuplicateFilter(false)
    } catch (validationError) {
      setError(
        validationError instanceof Error
          ? validationError.message
          : 'Something went wrong while validating the identifiers.',
      )
    } finally {
      setIsValidating(false)
    }
  }

  function handleLoadSample() {
    setInput(SAMPLE_DATA.join('\n'))
    setError('')
  }

  function handleClear() {
    setInput('')
    setResults([])
    setSelectedId(null)
    setSearch('')
    setError('')
    setStatusFilter('ALL')
    setTypeFilter('ALL')
    setDuplicateFilter(false)
    setCopied(false)
  }

  async function handleCopy() {
    if (!results.length) return

    const text = results.map((item) => [
      item.normalizedIdentifier,
      item.type,
      item.formatStatus,
      item.duplicate?.isDuplicate ? 'Duplicate' : '',
    ].filter(Boolean).join('\t')).join('\n')

    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      setError('Clipboard access was blocked by your browser.')
    }
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#" aria-label="FileSure home">
          <span className="brand-mark">
            <span />
            <span />
            <span />
          </span>
          <span className="brand-name">filesure<span>.</span></span>
        </a>

        <div className="topbar-right">
          <span className="environment-label">
            <span className="online-dot" />
            Local validation
          </span>
          <div className="avatar" title="FileSure workspace">FS</div>
        </div>
      </header>

      <main className="main-content">
        <section className="page-heading">
          <div>
            <div className="breadcrumb">Tools <span>/</span> Identifier validation</div>
            <div className="heading-line">
              <div>
                <h1>CIN Checker</h1>
                <p className="page-description">
                  Validate corporate identifiers with clarity and confidence.
                </p>
              </div>
              <span className="version-tag">BETA</span>
            </div>
          </div>
        </section>

        <section className="input-panel panel">
          <div className="panel-heading">
            <div>
              <h2>Bulk validation</h2>
              <p>Paste your corporate identifiers below, one per line.</p>
            </div>
            <span className="private-label">
              <span className="lock-symbol">◆</span>
              Processed locally
            </span>
          </div>

          <div className="input-layout">
            <div className="textarea-wrap">
              <div className="textarea-heading">
                <label htmlFor="identifier-input">Identifiers</label>
                <span>{input.split(/\r?\n/).filter((line) => line.trim()).length} lines</span>
              </div>
              <textarea
                id="identifier-input"
                value={input}
                onChange={(event) => setInput(event.target.value)}
                placeholder={'Enter identifiers here...\n\nL17110MH2020PLC123456\nAAA-1234'}
                spellCheck="false"
                autoCapitalize="characters"
              />
              <div className="textarea-footer">
                <span>Supports CIN and LLPIN formats</span>
                <button className="text-button" onClick={handleClear} type="button">
                  <span>×</span> Clear input
                </button>
              </div>
            </div>

            <aside className="input-options">
              <label className="field-label">Identifier type</label>
              <div className="type-selector">
                {[
                  { value: 'AUTO', label: 'Auto detect', description: 'Identify format automatically' },
                  { value: 'CIN', label: 'CIN', description: '21-character company ID' },
                  { value: 'LLPIN', label: 'LLPIN', description: 'LLP identification number' },
                ].map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    className={`type-option ${identifierType === option.value ? 'selected' : ''}`}
                    onClick={() => setIdentifierType(option.value)}
                  >
                    <span className="option-radio">
                      {identifierType === option.value && <span />}
                    </span>
                    <span className="option-copy">
                      <strong>{option.label}</strong>
                      <small>{option.description}</small>
                    </span>
                  </button>
                ))}
              </div>

              <div className="input-actions">
                <button
                  className="primary-button"
                  type="button"
                  onClick={handleValidate}
                  disabled={isValidating}
                >
                  {isValidating ? (
                    <>
                      <span className="spinner" /> Validating...
                    </>
                  ) : (
                    <>
                      <span className="button-check">✓</span> Validate identifiers
                    </>
                  )}
                </button>
                <button className="secondary-button" type="button" onClick={handleLoadSample}>
                  Load sample data
                </button>
              </div>
            </aside>
          </div>

          {error && (
            <div className="error-message" role="alert">
              <span>!</span> {error}
            </div>
          )}
        </section>

        <section className="metrics-grid" aria-label="Validation summary">
          <MetricCard
            label="Total checked"
            value={summary.total}
            icon="▤"
            tone="blue"
            helper="Identifiers processed"
          />
          <MetricCard
            label="Valid"
            value={summary.valid}
            icon="✓"
            tone="green"
            helper="Passed format checks"
          />
          <MetricCard
            label="Invalid"
            value={summary.invalid}
            icon="!"
            tone="red"
            helper="Need your attention"
          />
          <MetricCard
            label="Duplicates"
            value={summary.duplicates}
            icon="↗"
            tone="amber"
            helper="Repeated identifiers"
          />
        </section>

        <section className="results-panel panel">
          <div className="results-heading">
            <div>
              <h2>Validation results</h2>
              <p>
                {results.length
                  ? `${filteredResults.length} of ${results.length} records displayed`
                  : 'Your validation results will appear here.'}
              </p>
            </div>
            <div className="result-actions">
              <button
                className="secondary-button compact-button"
                type="button"
                onClick={handleCopy}
                disabled={!results.length}
              >
                {copied ? '✓ Copied' : '▣ Copy results'}
              </button>
              <button
                className="secondary-button compact-button"
                type="button"
                onClick={() => downloadCSV(filteredResults)}
                disabled={!results.length}
              >
                ↓ Export CSV
              </button>
            </div>
          </div>

          <div className="filter-bar">
            <div className="search-box">
              <span>⌕</span>
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search identifiers..."
                aria-label="Search identifiers"
              />
              {search && (
                <button type="button" onClick={() => setSearch('')} aria-label="Clear search">
                  ×
                </button>
              )}
            </div>

            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              aria-label="Filter by validation status"
            >
              <option value="ALL">All statuses</option>
              <option value="VALID">Valid only</option>
              <option value="INVALID">Invalid only</option>
            </select>

            <select
              value={typeFilter}
              onChange={(event) => setTypeFilter(event.target.value)}
              aria-label="Filter by identifier type"
            >
              <option value="ALL">All types</option>
              <option value="CIN">CIN</option>
              <option value="LLPIN">LLPIN</option>
            </select>

            <button
              className={`duplicate-filter ${duplicateFilter ? 'active' : ''}`}
              type="button"
              onClick={() => setDuplicateFilter((value) => !value)}
            >
              <span>▦</span> Duplicates
            </button>
          </div>

          {!results.length ? (
            <div className="empty-state">
              <div className="empty-icon">⌕</div>
              <h3>No validation results yet</h3>
              <p>{EMPTY_MESSAGE}</p>
              <button className="secondary-button" type="button" onClick={handleLoadSample}>
                Try sample data
              </button>
            </div>
          ) : !filteredResults.length ? (
            <div className="empty-state small-empty">
              <div className="empty-icon">⌕</div>
              <h3>No matching records</h3>
              <p>Try changing your search or filters.</p>
              <button
                className="text-button"
                type="button"
                onClick={() => {
                  setSearch('')
                  setStatusFilter('ALL')
                  setTypeFilter('ALL')
                  setDuplicateFilter(false)
                }}
              >
                Clear filters
              </button>
            </div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>IDENTIFIER</th>
                    <th>TYPE</th>
                    <th>STATUS</th>
                    <th>STATE</th>
                    <th>YEAR</th>
                    <th>CLASSIFICATION</th>
                    <th>NOTES</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {filteredResults.map((item) => (
                    <tr
                      key={item.id}
                      className={selectedId === item.id ? 'selected-row' : ''}
                      onClick={() => setSelectedId(item.id)}
                    >
                      <td>
                        <button
                          className="identifier-link"
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation()
                            setSelectedId(item.id)
                          }}
                        >
                          {item.normalizedIdentifier || '(empty)'}
                        </button>
                        {item.duplicate?.isDuplicate && (
                          <span className="duplicate-tag">Duplicate</span>
                        )}
                      </td>
                      <td><span className="type-tag">{item.type}</span></td>
                      <td><StatusBadge status={item.formatStatus} /></td>
                      <td>{getState(item)}</td>
                      <td className="year-cell">{getYear(item)}</td>
                      <td className="classification-cell">{getClassification(item)}</td>
                      <td>
                        {item.errors?.length ? (
                          <span className="note-count error-count">
                            {item.errors.length} error{item.errors.length > 1 ? 's' : ''}
                          </span>
                        ) : item.warnings?.length ? (
                          <span className="note-count warning-count">
                            {item.warnings.length} warning{item.warnings.length > 1 ? 's' : ''}
                          </span>
                        ) : (
                          <span className="no-notes">—</span>
                        )}
                      </td>
                      <td><span className="row-chevron">›</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {results.length > 0 && (
            <div className="table-footer">
              <span>Showing {filteredResults.length} records</span>
              <span>Format validation only · No MCA lookup performed</span>
            </div>
          )}
        </section>

        {selectedResult && (
          <section className="detail-panel panel">
            <div className="detail-heading">
              <div>
                <div className="breadcrumb">Result details <span>/</span> {selectedResult.type}</div>
                <h2>Identifier breakdown</h2>
                <p className="detail-identifier">{selectedResult.normalizedIdentifier || '(empty input)'}</p>
              </div>
              <button
                className="close-detail"
                type="button"
                onClick={() => setSelectedId(null)}
                aria-label="Close details"
              >
                ×
              </button>
            </div>

            <div className="detail-status-line">
              <StatusBadge status={selectedResult.formatStatus} />
              {selectedResult.duplicate?.isDuplicate && (
                <span className="duplicate-tag">
                  Duplicate of row {selectedResult.duplicate.duplicateOf}
                </span>
              )}
              <span className="registration-note">
                Registration status: Not checked
              </span>
            </div>

            <div className="segment-grid">
              {Object.entries(selectedResult.segments || {}).map(([key, segment]) => (
                <div className="segment-card" key={key}>
                  <span className="segment-label">
                    {key.replace(/([A-Z])/g, ' $1').replace(/^./, (letter) => letter.toUpperCase())}
                  </span>
                  <strong>{segment.value || '—'}</strong>
                  <span className={`segment-status ${segment.status?.toLowerCase() || ''}`}>
                    {segment.status?.replaceAll('_', ' ') || 'Not available'}
                  </span>
                  {segment.meaning && <small>{segment.meaning}</small>}
                  {segment.scheme && <small>{segment.scheme}</small>}
                </div>
              ))}
            </div>

            {selectedResult.errors?.length > 0 && (
              <div className="detail-message-group">
                <h3 className="error-heading">Validation errors</h3>
                {selectedResult.errors.map((message, index) => (
                  <div className="detail-message error-message-item" key={index}>
                    <span>!</span>{message}
                  </div>
                ))}
              </div>
            )}

            {selectedResult.warnings?.length > 0 && (
              <div className="detail-message-group">
                <h3 className="warning-heading">Warnings and limitations</h3>
                {selectedResult.warnings.map((message, index) => (
                  <div className="detail-message warning-message-item" key={index}>
                    <span>i</span>{message}
                  </div>
                ))}
              </div>
            )}

            <div className="detail-disclaimer">
              <span>ⓘ</span>
              This tool checks identifier format and available reference mappings only.
              It does not verify MCA registration, current company or LLP status, or live listing status.
            </div>
          </section>
        )}

        <footer className="app-footer">
          <span>© {new Date().getFullYear()} FileSure. Corporate data validation.</span>
          <span><span className="footer-dot" /> All validation runs locally in your browser</span>
        </footer>
      </main>
    </div>
  )
}

export default App