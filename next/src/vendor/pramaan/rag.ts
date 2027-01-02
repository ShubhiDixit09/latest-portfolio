// From github.com/ShubhiDixit09/PramaanBot, frontend/src/rag.ts. Retrieval is unchanged.
import hinglishMap from './hinglish_map.json'
export type Citation = Pick<CorpusEntry, 'id' | 'act' | 'section' | 'title' | 'text' | 'jurisdiction' | 'source_url' | 'support_level' | 'text_type' | 'last_reviewed'> & { verified_by_lawyer: boolean; relevance: number }

export type CorpusEntry = {
  id: string
  act: string
  section: string
  title: string
  text: string
  keywords: string
  domains: string[]
  issues: string[]
  jurisdiction: string
  source_url?: string
  support_level?: 'direct' | 'contextual'
  text_type?: 'summary' | 'verbatim'
  verified_by_lawyer?: boolean
  last_reviewed?: string
  version?: string
  effective_date?: string
  content_sha256?: string
}

const HINGLISH: Record<string, string[]> = hinglishMap
const TOKEN_RE = /[\p{L}\p{N}\u0900-\u097F]+/gu

export function normalizeHinglishText(text: string): string {
  const rawTokens = (text.toLowerCase().match(TOKEN_RE) || [])
  const extras: string[] = []
  for (const token of rawTokens) {
    if (HINGLISH[token]) extras.push(...HINGLISH[token])
  }
  return extras.length > 0 ? `${text} ${extras.join(' ')}` : text
}

export function tokenize(text: string): string[] {
  const matches = text.match(TOKEN_RE) || []
  const expanded: string[] = []
  for (const raw of matches) {
    const token = raw.toLowerCase()
    if (token.length <= 1) continue
    expanded.push(token)
    if (HINGLISH[token]) expanded.push(...HINGLISH[token])
  }
  return expanded
}

function countTokens(tokens: string[]): Map<string, number> {
  const map = new Map<string, number>()
  for (const t of tokens) map.set(t, (map.get(t) || 0) + 1)
  return map
}

function searchText(doc: CorpusEntry): string {
  return [doc.act, doc.section, doc.title, doc.text, doc.keywords, doc.jurisdiction].join(' ')
}

export type SearchOptions = {
  limit?: number
  domain?: string | null
  issue?: string | null
  jurisdiction?: string | null
}

/**
 * Hierarchical TF-IDF retrieval mirroring backend/app/services/rag.py:
 * 1) Filters by optional domain, issue, and jurisdiction (never mixes state-specific Acts).
 * 2) Ranks matching Acts first, then scores individual provisions inside those Acts.
 */
export class LegalCorpusIndex {
  readonly documents: ReadonlyArray<CorpusEntry>
  private readonly docTokens: string[][]
  private readonly idf: Map<string, number>

  constructor(documents: ReadonlyArray<CorpusEntry>) {
    this.documents = documents
    this.docTokens = documents.map((doc) => tokenize(searchText(doc)))
    const df = new Map<string, number>()
    for (const tokens of this.docTokens) {
      for (const unique of new Set(tokens)) {
        df.set(unique, (df.get(unique) || 0) + 1)
      }
    }
    const count = documents.length
    this.idf = new Map<string, number>()
    for (const [token, freq] of df.entries()) {
      this.idf.set(token, Math.log((count + 1) / (freq + 1)) + 1)
    }
  }

  search(query: string, options: SearchOptions = {}): Citation[] {
    const limit = options.limit ?? 5
    const domain = options.domain || null
    const issue = options.issue || null
    const jurisdiction = options.jurisdiction || null

    const queryCounts = countTokens(tokenize(query))
    if (queryCounts.size === 0) return []

    const passesFilter = (doc: CorpusEntry): boolean => {
      if (domain && !doc.domains.includes(domain)) return false
      if (issue && !doc.issues.includes(issue)) return false
      if (jurisdiction && doc.jurisdiction !== 'India' && doc.jurisdiction !== jurisdiction) return false
      return true
    }

    // Pass 1: score Acts hierarchically
    const actScores = new Map<string, number>()
    for (let i = 0; i < this.documents.length; i++) {
      const doc = this.documents[i]
      if (!passesFilter(doc)) continue
      const uniqueTokens = new Set(this.docTokens[i])
      let overlap = 0
      for (const token of uniqueTokens) {
        const qCount = queryCounts.get(token)
        if (qCount) overlap += qCount * (this.idf.get(token) || 0)
      }
      if (overlap > 0) {
        actScores.set(doc.act, (actScores.get(doc.act) || 0) + overlap)
      }
    }
    const preferredActs = new Set(
      [...actScores.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([act]) => act),
    )

    // Pass 2: TF-IDF cosine-normalized ranking per section with Act boost
    const ranked: Array<{ doc: CorpusEntry; score: number }> = []
    for (let i = 0; i < this.documents.length; i++) {
      const doc = this.documents[i]
      if (!passesFilter(doc)) continue
      const tokenCounts = countTokens(this.docTokens[i])
      let numerator = 0
      for (const [token, qCount] of queryCounts.entries()) {
        const dCount = tokenCounts.get(token) || 0
        if (dCount > 0) {
          const idf = this.idf.get(token) || 0
          numerator += qCount * dCount * idf * idf
        }
      }
      if (numerator === 0) continue

      let qNormSq = 0
      for (const [token, qCount] of queryCounts.entries()) {
        const val = qCount * (this.idf.get(token) || 0)
        qNormSq += val * val
      }
      let dNormSq = 0
      for (const [token, dCount] of tokenCounts.entries()) {
        const val = dCount * (this.idf.get(token) || 0)
        dNormSq += val * val
      }
      let score = numerator / Math.max(Math.sqrt(qNormSq) * Math.sqrt(dNormSq), 1e-9)
      if (preferredActs.has(doc.act)) score *= 1.12
      ranked.push({ doc, score })
    }

    ranked.sort((a, b) => b.score - a.score)
    const top = ranked.slice(0, limit)
    if (top.length === 0) return []

    return top.map(({ doc, score }) => ({
      id: doc.id,
      act: doc.act,
      section: doc.section,
      title: doc.title,
      text: doc.text,
      jurisdiction: doc.jurisdiction,
      source_url: doc.source_url,
      support_level: doc.support_level ?? 'contextual',
      text_type: doc.text_type ?? 'summary',
      verified_by_lawyer: Boolean(doc.verified_by_lawyer),
      last_reviewed: doc.last_reviewed,
      relevance: Math.round(Math.min(score, 1) * 1000) / 10,
    }))
  }
}
