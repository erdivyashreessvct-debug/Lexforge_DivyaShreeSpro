export interface StatutoryClause {
  id: string
  jurisdiction: 'EU' | 'IN' | 'US' | 'GLOBAL'
  statuteName: string
  sectionNumber: string
  title: string
  text: string
  isMandatoryRight: boolean
}

export interface ConflictMatrixItem {
  id: string
  conflictTitle: string
  jurisdictionA: { name: string; clauseId: string; verbatimQuote: string }
  jurisdictionB: { name: string; clauseId: string; verbatimQuote: string }
  contradictionExplanation: string
  technicalWorkaround: string
  verifiedInCorpus: boolean
}

export interface ArchitectureSpec {
  featureName: string
  summary: string
  dataFlowSteps: string[]
  conflictMatrix: ConflictMatrixItem[]
  guardrailStatus: 'PASSED' | 'STATUTORY_VIOLATION_BLOCKED'
  guardrailMessage: string
  generatedAt: string
}

// User-supplied excerpts are reference material, not an authoritative legal source.
export const CORPUS: readonly StatutoryClause[] = [
  { id: 'GDPR-ART17', jurisdiction: 'EU', statuteName: 'EU GDPR', sectionNumber: 'Article 17', title: 'Right to Erasure (“Right to Be Forgotten”)', text: 'The data subject shall have the right to obtain from the controller the erasure of personal data concerning him or her without undue delay and the controller shall have the obligation to erase personal data without undue delay where one of the following grounds applies.', isMandatoryRight: true },
  { id: 'GDPR-ART33', jurisdiction: 'EU', statuteName: 'EU GDPR', sectionNumber: 'Article 33', title: 'Notification of a Personal Data Breach to the Supervisory Authority', text: 'In the case of a personal data breach, the controller shall without undue delay and, where feasible, not later than 72 hours after having become aware of it, notify the personal data breach to the supervisory authority.', isMandatoryRight: true },
  { id: 'IN-DPDP-SEC8-7', jurisdiction: 'IN', statuteName: 'India DPDP Act 2023', sectionNumber: 'Section 8(7)', title: 'Duty of Data Fiduciary to Erase Data', text: 'A Data Fiduciary shall cease to retain personal data, or remove means by which the personal data can be associated with a individual, as soon as it is reasonable to assume that the specified purpose is no longer being served.', isMandatoryRight: true },
  { id: 'US-SEC-17A4', jurisdiction: 'US', statuteName: 'SEC Rule 17a-4 / FINRA', sectionNumber: 'Rule 17a-4(f)', title: 'Immutable Broker-Dealer Record Retention', text: 'Every member, broker and dealer shall preserve for a period of not less than six years, the first two years in an easily accessible place, all records required to be maintained pursuant to §§ 240.17a-3 and 240.17a-4.', isMandatoryRight: false },
]

export function verifyCitations(items: Omit<ConflictMatrixItem, 'verifiedInCorpus'>[]): ConflictMatrixItem[] {
  return items.map(item => {
    const matches = (citation: ConflictMatrixItem['jurisdictionA']) => {
      const clause = CORPUS.find(c => c.id === citation.clauseId)
      return !!clause && citation.verbatimQuote.trim().length > 0 && clause.text.includes(citation.verbatimQuote)
    }
    return { ...item, verifiedInCorpus: matches(item.jurisdictionA) && matches(item.jurisdictionB) }
  })
}
