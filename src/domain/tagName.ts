// 이모지는 보이지 않는 문자로 이어져 있을 수 있어 통째로 잡아 두고, 나머지에서만 지운다.
const EMOJI_PART = String.raw`\p{Extended_Pictographic}[\uFE0E\uFE0F\p{Emoji_Modifier}\u{E0020}-\u{E007F}]*`
const EMOJI = String.raw`${EMOJI_PART}(?:\u200D${EMOJI_PART})*|[0-9*]\uFE0F\u20E3`
const EMOJI_OR_INVISIBLE = new RegExp(String.raw`(${EMOJI})|\p{Default_Ignorable_Code_Point}|(?!\s)\p{Cc}`, 'gu')

/** 보이지 않는 문자, 앞의 `#`, 앞뒤 공백을 빼고 NFC와 공백 하나로 맞춘다. 남는 게 없으면 '' */
export function normalizeTagName(raw: string): string {
  return raw
    .replace(EMOJI_OR_INVISIBLE, (_, emoji?: string) => emoji ?? '')
    .normalize('NFC')
    .trim()
    .replace(/^#+/, '')
    .trim()
    .replace(/\s+/g, ' ')
}

/** 같은 태그인지 비교할 때 쓰는 키. 영문 대소문자를 구분하지 않는다 */
export function tagKey(name: string): string {
  return normalizeTagName(name).toLowerCase()
}
