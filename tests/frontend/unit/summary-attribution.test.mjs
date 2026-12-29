import assert from 'node:assert/strict'
import { test } from 'node:test'
import { attributedSummary, paragraphPublishers, publisherAccent, summaryHeading, uniqueLinkedPublishers } from '../../../Frontend/src/utils/summaryAttribution.ts'

const nos = { id: '1', name: 'NOS' }
const bright = { id: '2', name: 'Bright' }
const publishers = [nos, bright]
const opening = 'Volgens NOS is dit de opening.'

function check(body, expected, sources = publishers, translated = false) {
  const [intro, spans] = attributedSummary([opening, body], sources, translated)
  assert.deepEqual(intro, [{ text: opening }])
  assert.equal(spans.map(({ text }) => text).join(''), body)
  assert.deepEqual(
    spans.filter(({ publishers }) => publishers)
      .map(({ publishers, text }) => [publishers, text.trim()]),
    expected.map(([names, text]) => [Array.isArray(names) ? names : [names], text]),
  )
}

test('marks explicit publisher sentences in order and groups consecutive contributions', () => {
  check('Een gewone zin.  Volgens Bright telt de video 2,6 miljoen weergaven. Bright meldt dat de teller openbaar is. NOS meldt dat de ranglijst Nederlands is.',
    [['Bright', 'Volgens Bright telt de video 2,6 miljoen weergaven. Bright meldt dat de teller openbaar is.'],
      ['NOS', 'NOS meldt dat de ranglijst Nederlands is.']])
})

test('preserves the qualification directly after its attributed sentence', () => {
  const claim = 'Volgens Bright telt de video 2,6 miljoen weergaven.'
  const qualification = ' Dat is het wereldwijde totaal, zonder uitsplitsing voor Nederland.'
  const body = claim + qualification
  const [, spans] = attributedSummary([opening, body], publishers, false)
  assert.deepEqual(spans, [
    { text: claim + ' ', publishers: ['Bright'], cues: [{ start: 0, end: 14 }] },
    { text: qualification.trimStart() },
  ])
  assert.equal(spans.map(({ text }) => text).join(''), body)
  assert.equal(paragraphPublishers(spans), undefined)
})

test('matches explicit writes and notes phrases and exposes only the original cue text', () => {
  const body = 'NRC schrijft dat de aanvraag loopt. NRC meldt dat er nog geen besluit is.'
  const sources = [...publishers, { id: '3', name: 'NRC' }]
  const [, spans] = attributedSummary([opening, body], sources, false)
  assert.deepEqual(paragraphPublishers(spans), ['NRC'])
  assert.equal(spans[0].text, body)
  assert.deepEqual(spans[0].cues.map(({ start, end }) => body.slice(start, end)),
    ['NRC schrijft dat', 'NRC meldt dat'])
  check('Bright merkt op dat het cijfer voorlopig is.', [['Bright', 'Bright merkt op dat het cijfer voorlopig is.']])
  check('NRC schrijft dat de aanvraag loopt.', [])
  check('Bright merkt op dat het cijfer stijgt, maar volgens NOS daalt het.', [])
  check('Hij zei: “NRC schrijft dat het klopt.”', [], sources)
  assert.equal(publisherAccent(['NOS', 'Bright']), publisherAccent(['bright', 'NOS']))
  assert.notEqual(publisherAccent(['NRC']), publisherAccent(['Bright']))
})

test('groups observation cues and preserves original case and grammatical errors', () => {
  const first = 'NOS ZIET DAT de vraag groeit.'
  const second = 'NOS zien dat de prijzen stijgen.'
  const body = first + '  ' + second
  const [, spans] = attributedSummary([opening, body], publishers, false)
  assert.deepEqual(paragraphPublishers(spans), ['NOS'])
  assert.equal(spans[0].text, body)
  const offset = first.length + 2
  assert.deepEqual(spans[0].cues, [
    { start: 0, end: 'NOS ZIET DAT'.length },
    { start: offset, end: offset + 'NOS zien dat'.length },
  ])
})

test('keeps new cues inline with qualifications or a different publisher', () => {
  const claim = 'Bright meld dat de vraag groeit.'
  for (const expected of [
    { text: 'Dit geldt alleen voor Nederland.' },
    {
      text: 'NOS laat zien dat het aanbod daalt.',
      publishers: ['NOS'],
      cues: [{ start: 0, end: 'NOS laat zien dat'.length }],
    },
  ]) {
    const body = claim + ' ' + expected.text
    const [, spans] = attributedSummary([opening, body], publishers, false)
    assert.equal(paragraphPublishers(spans), undefined)
    assert.equal(spans.map(({ text }) => text).join(''), body)
    assert.deepEqual(spans, [
      { text: claim + ' ', publishers: ['Bright'], cues: [{ start: 0, end: 'Bright meld dat'.length }] },
      expected,
    ])
  }
})

test('keeps ambiguous, incomplete and unsupported reporting cues plain', () => {
  check('NRC ziet dat de vraag groeit.', [])
  check('NOS ziet de vraag groeien.', [])
  check('NOS laat zien hoe de vraag groeit.', [])
  check('NOS meld een incident.', [])
  check('NOS en Bright zien dat de vraag groeit.', [])
  check('NOS ziet dat Bright de cijfers publiceert.', [])
  check('Bright meld dat de vraag groeit, maar volgens NRC daalt die.', [])
  const body = 'NOS laat zien dat de vraag groeit.'
  assert.deepEqual(attributedSummary([body], publishers, false), [[{ text: body }]])
  check(body, [], publishers, true)
  check(body, [], [nos, { ...bright, id: '' }])
})

test('marks explicit shared attribution only when both linked publishers are unambiguous', () => {
  const shared = 'Volgens NOS en Bright is dit de populairste video.'
  const individual = 'Bright meldt dat de teller openbaar is.'
  check(`${shared} ${individual}`, [[['NOS', 'Bright'], shared], ['Bright', individual]])
  check(shared, [], [nos, { id: '3', name: 'NRC' }])
  check(shared, [], [nos, bright, { ...bright, id: 'other' }])
  check('Volgens NOS en Bright en NRC is dit nieuws.', [], [nos, bright, { id: '3', name: 'NRC' }])
  check('Volgens NOS en Bright Sport is dit nieuws.', [])
  assert.deepEqual(uniqueLinkedPublishers([nos, bright, nos]), [nos, bright])
  assert.deepEqual(uniqueLinkedPublishers([nos, { id: '', name: 'Bright' }]), [])
})

test('keeps sentences ordinary when quotes, abbreviations or competing attribution are ambiguous', () => {
  check('Een voorbeeld, bijv. Volgens Bright neemt het toe.', [])
  check('Hij zei: “Het begint. Volgens Bright neemt het toe.” Daarna ging hij weg.', [])
  check('Volgens Bright ging het goed, maar volgens NOS niet.', [])
  check('Volgens Bright en de politie ging het goed.', [])
  check('Volgens NOS Sport ging het goed. Hij won, meldt NOS.', [])
  check('Volgens de ANWB is het druk. De minister meldt dat het druk is.', [])
})

test('keeps a plain summary when metadata is missing, ambiguous or shows a single publisher', () => {
  const body = 'Volgens NOS is dit belangrijk.'
  check(body, [], [])
  check(body, [], [nos, nos])
  check(body, [], [nos, { ...nos, id: 'other' }, bright])
  check(body, [], [nos, { name: 'Bright', id: '' }])
})

test('keeps translated summaries as ordinary prose and leaves their text unchanged', () => {
  check('According to NOS, it is important.', [], publishers, true)
  check('Volgens NOS is het belangrijk.', [], publishers, true)
})

test('renders only standalone topic headings followed by prose', () => {
  const paragraphs = ['De opening.', '**Kijkcijfers**', 'Volgens Bright is dat het totaal.']
  assert.equal(summaryHeading(paragraphs, 1, false), 'Kijkcijfers')
  assert.equal(summaryHeading(paragraphs, 1, true), undefined)
  assert.equal(summaryHeading(['**Openingszin**', 'De tekst.'], 0, false), undefined)
  assert.equal(summaryHeading(['De opening.', '**Los kopje**'], 1, false), undefined)
  assert.equal(summaryHeading(['De opening.', '**Los kopje**', '**Tweede kopje**'], 1, false), undefined)
  assert.equal(summaryHeading(['De opening.', '**Nadruk** in een zin.', 'De tekst.'], 1, false), undefined)
  check(paragraphs[2], [['Bright', paragraphs[2]]])
})
