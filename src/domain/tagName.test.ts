import { normalizeTagName, tagKey } from './tagName'

describe('normalizeTagName', () => {
  it('strips leading hashes and trims', () => {
    expect(normalizeTagName('  #가을 ')).toBe('가을')
    expect(normalizeTagName('##새벽')).toBe('새벽')
  })

  it('collapses inner whitespace', () => {
    expect(normalizeTagName('주말   아침')).toBe('주말 아침')
  })

  it('returns empty for blank or hash-only', () => {
    expect(normalizeTagName('   ')).toBe('')
    expect(normalizeTagName('#')).toBe('')
  })

  it('composes decomposed Hangul and accents', () => {
    expect(normalizeTagName('가을'.normalize('NFD'))).toBe('가을')
    expect(normalizeTagName('Cafe\u0301')).toBe('Caf\u00e9')
  })

  it('removes invisible characters wherever they are', () => {
    expect(normalizeTagName('\u200b#가\u200b을\ufeff')).toBe('가을')
    expect(normalizeTagName('\u202a가\u00ad을\u202c\u2069')).toBe('가을')
    expect(normalizeTagName('가을\u0008')).toBe('가을')
    expect(normalizeTagName('가\u200d을\ufe0f')).toBe('가을')
  })

  it('returns empty when only invisible characters remain', () => {
    expect(normalizeTagName('\u200b\u3164\ufe0f')).toBe('')
    expect(normalizeTagName('#\u200b')).toBe('')
  })

  it('treats tabs and line breaks as spaces', () => {
    expect(normalizeTagName('주말\t\n아침')).toBe('주말 아침')
  })

  it.each([
    ['가족', '\u{1f468}\u200d\u{1f469}\u200d\u{1f467}'],
    ['피부색', '\u{1f469}\u{1f3fd}\u200d\u{1f4bb}'],
    ['하트', '\u2764\ufe0f'],
    ['무지개 깃발', '\u{1f3f3}\ufe0f\u200d\u{1f308}'],
    ['잉글랜드 깃발', '\u{1f3f4}\u{e0067}\u{e0062}\u{e0065}\u{e006e}\u{e0067}\u{e007f}'],
    ['키캡', '1\ufe0f\u20e3'],
  ])('keeps emoji sequences intact: %s', (_, emoji) => {
    expect(normalizeTagName(`${emoji} 노래`)).toBe(`${emoji} 노래`)
  })

  it('keeps case', () => {
    expect(normalizeTagName('EDM')).toBe('EDM')
  })
})

describe('tagKey', () => {
  it('is case-insensitive', () => {
    expect(tagKey('#Jazz')).toBe(tagKey('jazz'))
  })

  it('matches names that look the same', () => {
    expect(tagKey('가\u200b을'.normalize('NFD'))).toBe(tagKey('가을'))
  })
})
