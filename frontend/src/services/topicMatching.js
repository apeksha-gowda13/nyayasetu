const SAFETY_PATTERNS = {
  selfHarm: /\b(?:suicide|self[- ]harm|self[- ]injur(?:y|e|ing)|kill myself|hurt myself)\b/i,
  child: /\b(?:child abuse|child being hurt|child is being hurt|child.{0,40}(?:beat(?:en|ing)?|hit|abuse|violence|molest|traffick)|being hurt at home)\b/i,
  sexual: /\b(?:rape|molest(?:ed|ation)?|touched me|sexual assault|sexual harassment|harass(?:ed|ment)? at work|sexually assaulted)\b/i,
  marital: /\b(?:husband|wife|in[- ]laws?|dowry|domestic)\b/i,
  violence: /\b(?:abuse|abusing|abused|beat|beats|beaten|hit|hits|violence|threat|threatening|kill|assault|harass|stalk|trafficking|afraid for my life|kidnap|arrested|custody)\b/i,
}

export function detectSafety(text = '') {
  const value = String(text).trim()
  if (!value) return null
  const selfHarm = SAFETY_PATTERNS.selfHarm.test(value)
  const childRelated = SAFETY_PATTERNS.child.test(value)
  const sexual = SAFETY_PATTERNS.sexual.test(value)
  const maritalContext = SAFETY_PATTERNS.marital.test(value)
  const safetySignal = selfHarm || childRelated || sexual || SAFETY_PATTERNS.violence.test(value)
  if (!safetySignal) return null

  let topicId = 'women-safety'
  if (selfHarm) topicId = 'self-harm-support'
  else if (childRelated) topicId = 'children-rights'
  else if (sexual) topicId = 'women-sexual-offences'
  else if (maritalContext && /\b(?:abuse|abusing|abused|beat|beaten|hit|violence|threat|threatening|assault|afraid)\b/i.test(value)) topicId = 'women-marital-rights'
  else if (/\b(?:arrested|custody)\b/i.test(value)) topicId = 'legal-aid'

  return {
    topicId,
    selfHarm,
    childRelated,
    womenRelated: !selfHarm && (topicId === 'women-marital-rights' || topicId === 'women-sexual-offences' || /\b(?:woman|women|wife|husband|in[- ]laws?|dowry|domestic)\b/i.test(value)),
    emergency: true,
  }
}

const LANDLORD_PATTERN = /\b(?:landlord|rent|rental|deposit|tenancy|tenant)\b/i
const LEGACY_PATTERNS = {
  salary: /\b(?:salary|wages?|not paid|unpaid|employer|terminated|paycheck)\b/i,
  product: /\b(?:refund|defective|warranty|product|purchase|seller|bought|broken|damaged)\b/i,
  aid: /\b(?:legal aid|free lawyer|free legal help|legal notice|notice)\b/i,
}

export function matchTopicText(text = '', topics = []) {
  const value = String(text).trim()
  if (!value) return { kind: 'empty' }
  const safety = detectSafety(value)
  if (safety) return { kind: 'safety', ...safety }
  if (LANDLORD_PATTERN.test(value)) return { kind: 'other-disputes', topicId: 'other-disputes' }

  // Specific topics win before the broad legacy cards and are matched locally in the browser.
  const normalized = value.toLowerCase()
  if (/\b(?:government employee|government job|public servant|suspension|transfer|pension)\b/i.test(value)) return { kind: 'topic', topicId: 'employment-government' }
  if (/\b(?:school admission|school refusing admission|education|college|student|teacher)\b/i.test(value) && /\b(?:school|admission|education|college|student|teacher)\b/i.test(value)) return { kind: 'topic', topicId: 'education-rights' }
  if (/\b(?:divorce|separation)\b/i.test(value)) return { kind: 'topic', topicId: 'women-divorce' }
  if (/\b(?:husband|in[- ]laws?|dowry|domestic)\b/i.test(value)) return { kind: 'topic', topicId: 'women-marital-rights' }
  if (/\b(?:harassment at work|molested|touched me|rape|sexual harassment)\b/i.test(value)) return { kind: 'topic', topicId: 'women-sexual-offences' }
  if (/\b(?:can't afford a lawyer|cannot afford a lawyer|legal aid|free lawyer)\b/i.test(value)) return { kind: 'topic', topicId: 'legal-aid' }
  if (/\b(?:salary|wages?|terminated|employer|private sector)\b/i.test(value)) return { kind: 'topic', topicId: 'employment-private' }
  if (/\b(?:women's education|girls? education|education for women)\b/i.test(value)) return { kind: 'topic', topicId: 'women-education' }

  const scores = topics.map(topic => ({
    id: topic.id,
    score: (topic.keywords || []).reduce((total, keyword) => total + (normalized.includes(String(keyword).toLowerCase()) ? 1 : 0), 0),
  })).sort((a, b) => b.score - a.score)
  if (scores[0]?.score > 0 && scores[0].score !== scores[1]?.score) return { kind: 'topic', topicId: scores[0].id }
  for (const [id, pattern] of Object.entries(LEGACY_PATTERNS)) {
    if (pattern.test(value)) return { kind: 'legacy', topicId: id }
  }
  return { kind: 'unmatched' }
}
