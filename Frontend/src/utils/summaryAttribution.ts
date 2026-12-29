export type LinkedPublisher = { id: string; name: string }

type SummarySpan = {
  text: string
  publishers?: string[]
  cues?: { start: number; end: number }[]
}

const sentences = new Intl.Segmenter('nl', { granularity: 'sentence' })
const abbreviation =
  /(?:\b(?:ca|dr|mr|prof|bijv|etc|dhr|mevr|nr)|\b(?:\p{L}\.)+\p{L}|\b[A-Z])\.\s*$/iu
const normalize = (name: string) =>
  name.normalize('NFC').trim().toLocaleLowerCase('nl')

function balancedQuotes(text: string) {
  const singleQuotes = text.replace(/(?<=\p{L})['’](?=\p{L})/gu, '')
  return (
    (text.match(/"/g)?.length ?? 0) % 2 === 0 &&
    (singleQuotes.match(/'/g)?.length ?? 0) % 2 === 0 &&
    (singleQuotes.match(/‘/g)?.length ?? 0) ===
      (singleQuotes.match(/’/g)?.length ?? 0) &&
    (text.match(/[„“]/g)?.length ?? 0) === (text.match(/”/g)?.length ?? 0) &&
    (text.match(/«/g)?.length ?? 0) === (text.match(/»/g)?.length ?? 0)
  )
}

export function uniqueLinkedPublishers(publishers: LinkedPublisher[]) {
  const byName = new Map<string, LinkedPublisher>()
  const byId = new Map<string, string>()
  for (const publisher of publishers) {
    const name = normalize(publisher.name)
    const previous = byName.get(name)
    if (
      !publisher.id ||
      !name ||
      (previous && previous.id !== publisher.id) ||
      (byId.has(publisher.id) && byId.get(publisher.id) !== name)
    )
      return []
    byName.set(name, publisher)
    byId.set(publisher.id, name)
  }
  return [...byName.values()]
}

function explicitPublishers(
  segment: string,
  previous: string,
  publishers: LinkedPublisher[],
) {
  const sentence = segment.trim()
  if (
    !/[.!?]$/.test(sentence) ||
    abbreviation.test(sentence) ||
    abbreviation.test(previous) ||
    /…|\.{2,}/.test(sentence) ||
    !balancedQuotes(sentence) ||
    /[;,]\s*(?:maar\s+)?volgens\b/iu.test(sentence)
  )
    return undefined
  const original = sentence
  const candidate = normalize(original)
  // Offsets must index the original text, including uncommon Unicode spellings.
  if (
    candidate.length !== original.length ||
    original !== original.normalize('NFC')
  )
    return undefined
  const matches: { publishers: LinkedPublisher[]; length: number }[] = []
  for (const first of publishers) {
    const name = normalize(first.name)
    for (const verb of [
      'meldt dat',
      'meld dat',
      'schrijft dat',
      'merkt op dat',
      'ziet dat',
      'zien dat',
      'laat zien dat',
    ]) {
      const cue = name + ' ' + verb
      if (candidate.startsWith(cue + ' '))
        matches.push({ publishers: [first], length: cue.length })
    }
    const prefix = 'volgens ' + name + ' '
    if (!candidate.startsWith(prefix)) continue
    if (!candidate.slice(prefix.length).startsWith('en ')) {
      if (startsClaim(original, candidate, prefix.length))
        matches.push({ publishers: [first], length: prefix.length - 1 })
      continue
    }
    for (const second of publishers) {
      if (second.id === first.id) continue
      const joint = prefix + 'en ' + normalize(second.name) + ' '
      if (
        candidate.startsWith(joint) &&
        startsClaim(original, candidate, joint.length)
      )
        matches.push({ publishers: [first, second], length: joint.length - 1 })
    }
  }
  if (matches.length !== 1) return undefined
  const { publishers: selected, length } = matches[0]
  const otherPublisher = publishers.some(({ id, name }) => {
    if (selected.some((publisher) => publisher.id === id)) return false
    const escaped = normalize(name).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    return new RegExp(
      '(?<![\\p{L}\\p{N}])' + escaped + '(?![\\p{L}\\p{N}])',
      'u',
    ).test(candidate)
  })
  const start = segment.length - segment.trimStart().length
  return otherPublisher
    ? undefined
    : { names: selected.map(({ name }) => name), start, end: start + length }
}

function startsClaim(original: string, normalized: string, offset: number) {
  return (
    /^\p{Ll}/u.test(original.slice(offset)) &&
    !/^(?:en|of|samen met)\b/u.test(normalized.slice(offset))
  )
}

/** Decorates explicit Dutch wording. Linked metadata resolves identity, not factual support. */
export function attributedSummary(
  paragraphs: string[],
  linkedPublishers: LinkedPublisher[],
  translated: boolean,
): SummarySpan[][] {
  const publishers = translated ? [] : uniqueLinkedPublishers(linkedPublishers)
  return paragraphs.map((text, index) => {
    if (index === 0 || publishers.length < 2 || !balancedQuotes(text))
      return [{ text }]
    const spans: SummarySpan[] = []
    const segments = [...sentences.segment(text)]
    for (const [i, { segment }] of segments.entries()) {
      const attribution = explicitPublishers(
        segment,
        segments[i - 1]?.segment ?? '',
        publishers,
      )
      const names = attribution?.names
      const last = spans.at(-1)
      if (
        last &&
        last.publishers?.length === names?.length &&
        (!names || names.every((name, i) => last.publishers?.[i] === name))
      ) {
        if (attribution && last.cues) {
          last.cues.push({
            start: last.text.length + attribution.start,
            end: last.text.length + attribution.end,
          })
        }
        last.text += segment
      } else
        spans.push(
          attribution
            ? {
                text: segment,
                publishers: attribution.names,
                cues: [{ start: attribution.start, end: attribution.end }],
              }
            : { text: segment },
        )
    }
    return spans.length ? spans : [{ text }]
  })
}

export function paragraphPublishers(spans: SummarySpan[]) {
  return spans.length === 1 ? spans[0].publishers : undefined
}

export function publisherAccent(publishers: string[]) {
  const palette = [
    '#1d4ed8',
    '#047857',
    '#9333a8',
    '#a34b12',
    '#b4234a',
    '#0e7490',
  ]
  const identity = publishers.map(normalize).sort().join('|')
  const index = [...identity].reduce(
    (hash, letter) => (hash * 31 + letter.codePointAt(0)!) >>> 0,
    0,
  )
  return palette[index % palette.length]
}

export function summaryHeading(
  paragraphs: string[],
  index: number,
  translated: boolean,
) {
  if (translated || index === 0 || index === paragraphs.length - 1)
    return undefined

  const pattern = /^\*\*([^*\r\n]+)\*\*$/u
  const heading = pattern.exec(paragraphs[index].trim())?.[1].trim()

  if (
    !heading ||
    !paragraphs[index + 1].trim() ||
    paragraphs[index + 1].trim().startsWith('**')
  )
    return undefined

  return heading
}
