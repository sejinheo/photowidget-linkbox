// 포토위젯 공유 링크를 찾고, 같은 링크인지 판별하는 순수 함수 모음.
// 대상: photowidget.net 의 /open/preview/ 링크만.
// `type`, `contentId`는 "같은 링크인지" 비교하는 키로만 쓰고 의미는 해석하지 않는다.

const HOSTS = new Set(['photowidget.net', 'www.photowidget.net'])
const PREVIEW_PATH = '/open/preview'
const CANONICAL_BASE = 'https://photowidget.net/open/preview/'

// 주소에 쓰는 보이는 ASCII 글자만 이어 붙인다. 링크 바로 뒤에 붙은 한글은 링크에 섞이지 않는다.
const URL_CANDIDATE = /https?:\/\/[\x21-\x7e]+/gi

// 문장 부호는 링크 끝에 붙어 있어도 링크의 일부로 보지 않는다.
const TRAILING_PUNCTUATION = /[.,;:!?)\]}>'"~]+$/

function parsePreviewUrl(input: string): URL | null {
  let url: URL
  try {
    url = new URL(input.trim())
  } catch {
    return null
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return null
  if (!HOSTS.has(url.hostname)) return null
  if (url.port !== '') return null
  if (url.pathname.replace(/\/+$/, '') !== PREVIEW_PATH) return null
  return url
}

/**
 * 포토위젯 미리보기 링크를 한 가지 모양으로 맞춘다.
 * - http/https, www 유무, 대문자, 끝 슬래시, `#` 뒷부분, 쿼리 순서 차이를 없앤다.
 * - 포토위젯 /open/preview/ 링크가 아니면 null.
 */
export function normalizeLink(url: string): string | null {
  const parsed = parsePreviewUrl(url)
  if (!parsed) return null
  const params = new URLSearchParams(parsed.search)
  params.sort()
  const query = params.toString()
  return query ? `${CANONICAL_BASE}?${query}` : CANONICAL_BASE
}

/**
 * "같은 링크인지" 비교하는 키.
 * - `type`과 `contentId`가 둘 다 있으면 그 둘로 만든다.
 * - 하나라도 없으면 정규화한 전체 주소가 키.
 * - 포토위젯 링크가 아니면 받은 글자를 그대로 돌려준다(에러를 내지 않는다).
 */
export function dedupKey(link: string): string {
  const parsed = parsePreviewUrl(link)
  if (!parsed) return link.trim()
  const type = parsed.searchParams.get('type')
  const contentId = parsed.searchParams.get('contentId')
  if (type && contentId) return `${type}:${contentId}`
  return normalizeLink(link) ?? link.trim()
}

/**
 * 링크에 적힌 `type`, `contentId` 글자를 그대로 돌려준다(저장 항목에 함께 적어 둘 때 쓴다. 의미는 해석하지 않는다).
 * - 없거나 비어 있는 값은 결과에서 빠진다.
 * - 포토위젯 링크가 아니면 빈 객체.
 */
export function linkIdentity(link: string): { type?: string; contentId?: string } {
  const parsed = parsePreviewUrl(link)
  if (!parsed) return {}
  const identity: { type?: string; contentId?: string } = {}
  const type = parsed.searchParams.get('type')
  const contentId = parsed.searchParams.get('contentId')
  if (type) identity.type = type
  if (contentId) identity.contentId = contentId
  return identity
}

/**
 * 글 안에서 포토위젯 미리보기 링크를 나온 순서대로 뽑는다.
 * - 링크 끝에 붙은 마침표, 괄호, 느낌표 같은 문장 부호는 뗀다.
 * - 같은 링크(같은 키)는 처음 한 번만 담는다. 돌려주는 값은 받은 링크 그대로(부호만 뗀 것)다.
 * - 제목·내용·주소를 한 글로 합쳐서 넘기면 세 곳을 모두 검사한다.
 */
export function extractPhotoWidgetLinks(text: string): string[] {
  const found: string[] = []
  const seen = new Set<string>()
  for (const match of text.matchAll(URL_CANDIDATE)) {
    const candidate = match[0].replace(TRAILING_PUNCTUATION, '')
    if (normalizeLink(candidate) === null) continue
    const key = dedupKey(candidate)
    if (seen.has(key)) continue
    seen.add(key)
    found.push(candidate)
  }
  return found
}
