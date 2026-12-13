import { describe, expect, it } from 'vitest'
import {
  dedupKey,
  extractPhotoWidgetLinks,
  linkIdentity,
  normalizeLink,
} from '../../src/lib/links'

const LINK = 'https://photowidget.net/open/preview/?type=theme&contentId=870'

describe('extractPhotoWidgetLinks', () => {
  it('(1) 카톡 원문 전체에서 링크 1개를 뽑는다', () => {
    const raw = [
      '[포토위젯] 하늘님이 꾸미기를 공유했어요',
      '',
      LINK,
      '',
      '포토위젯 앱에서 열어 보세요.',
    ].join('\n')
    expect(extractPhotoWidgetLinks(raw)).toEqual([LINK])
  })

  it('(2) 링크만 있는 경우', () => {
    expect(extractPhotoWidgetLinks(LINK)).toEqual([LINK])
  })

  it('(2) 문장 중간에 있는 경우', () => {
    expect(
      extractPhotoWidgetLinks(`보리야 이거 봐 ${LINK} 진짜 예쁘다`),
    ).toEqual([LINK])
  })

  it('(2) 제목 칸에만 있는 경우 (제목·내용·주소를 합쳐서 검사)', () => {
    const title = `도토리의 꾸미기 ${LINK}`
    const text = ''
    const url = ''
    expect(extractPhotoWidgetLinks([title, text, url].join('\n'))).toEqual([
      LINK,
    ])
  })

  it('(2) 주소 칸에만 있는 경우', () => {
    const joined = ['', '', LINK].join('\n')
    expect(extractPhotoWidgetLinks(joined)).toEqual([LINK])
  })

  it('(3) 링크가 여러 개면 나온 순서대로 모두 뽑는다', () => {
    const second = 'https://photowidget.net/open/preview/?type=theme&contentId=901'
    const text = `첫째 ${LINK}\n둘째 ${second}`
    expect(extractPhotoWidgetLinks(text)).toEqual([LINK, second])
  })

  it('(3) 같은 링크가 두 번 나오면 한 번만 뽑는다', () => {
    expect(extractPhotoWidgetLinks(`${LINK}\n${LINK}`)).toEqual([LINK])
  })

  it('(3) 쿼리 순서만 다른 같은 링크도 한 번만 뽑는다', () => {
    const swapped =
      'https://photowidget.net/open/preview/?contentId=870&type=theme'
    expect(extractPhotoWidgetLinks(`${LINK}\n${swapped}`)).toHaveLength(1)
  })

  it.each([
    ['마침표', `${LINK}.`],
    ['느낌표', `${LINK}!`],
    ['느낌표 여러 개', `${LINK}!!`],
    ['닫는 괄호', `(${LINK})`],
    ['닫는 괄호와 마침표', `(${LINK}).`],
    ['물음표', `이거 봤어? ${LINK}?`],
    ['쉼표', `${LINK}, 확인해 줘`],
  ])('(5) 링크 끝에 %s가 붙어도 깨끗하게 뽑는다', (_name, text) => {
    expect(extractPhotoWidgetLinks(text)).toEqual([LINK])
  })

  it('(5) 링크 바로 뒤에 한글이 붙어도 링크에 섞이지 않는다', () => {
    expect(extractPhotoWidgetLinks(`${LINK}입니다`)).toEqual([LINK])
  })

  it('(6) http 링크도 뽑는다', () => {
    const http = 'http://photowidget.net/open/preview/?type=theme&contentId=870'
    expect(extractPhotoWidgetLinks(http)).toHaveLength(1)
  })

  it('(7) 포토위젯이 아닌 링크는 무시한다', () => {
    const text = [
      'https://www.youtube.com/watch?v=abc123',
      'https://example.com/open/preview/?type=theme&contentId=870',
      'https://photowidget.net.example.com/open/preview/?type=theme&contentId=870',
      'https://notphotowidget.net/open/preview/?type=theme&contentId=870',
    ].join('\n')
    expect(extractPhotoWidgetLinks(text)).toEqual([])
  })

  it('(7) 포토위젯 주소여도 /open/preview/ 가 아니면 무시한다', () => {
    expect(
      extractPhotoWidgetLinks('https://photowidget.net/help/faq/?id=3'),
    ).toEqual([])
  })

  it('(7) 포토위젯이 아닌 링크가 섞여 있으면 포토위젯 링크만 뽑는다', () => {
    const text = `https://example.com/a ${LINK} https://example.com/b`
    expect(extractPhotoWidgetLinks(text)).toEqual([LINK])
  })

  it('(8) 링크가 없으면 빈 배열', () => {
    expect(extractPhotoWidgetLinks('오늘 저녁 뭐 먹지')).toEqual([])
  })

  it('(8) 빈 글자도 빈 배열', () => {
    expect(extractPhotoWidgetLinks('')).toEqual([])
  })
})

describe('type=wallpaper 링크 (실기기 확인: 공유하면 text 칸에 홍보 문장 + 링크가 한 덩어리로 온다)', () => {
  const WALLPAPER =
    'https://photowidget.net/open/preview/?type=wallpaper&contentId=535'

  it('홍보 문장 + 링크 한 덩어리에서 링크 1개를 정확히 뽑는다', () => {
    const text = [
      '하늘이 만든 예쁜 배경을 포토위젯에서 만나보세요!',
      WALLPAPER,
    ].join('\n')
    expect(extractPhotoWidgetLinks(text)).toEqual([WALLPAPER])
  })

  it('제목·주소 칸이 비어 있고 내용 칸에만 있어도 뽑는다', () => {
    const joined = ['', `보리의 배경을 확인해 보세요 ${WALLPAPER}`, ''].join('\n')
    expect(extractPhotoWidgetLinks(joined)).toEqual([WALLPAPER])
  })

  it('wallpaper도 type과 contentId로 키를 만든다', () => {
    expect(dedupKey(WALLPAPER)).toBe('wallpaper:535')
  })

  it('쿼리 순서가 달라도 같은 키', () => {
    expect(
      dedupKey('http://photowidget.net/open/preview/?contentId=535&type=wallpaper'),
    ).toBe(dedupKey(WALLPAPER))
  })

  it('contentId가 같아도 type이 다르면 다른 링크', () => {
    expect(
      dedupKey('https://photowidget.net/open/preview/?type=theme&contentId=535'),
    ).not.toBe(dedupKey(WALLPAPER))
  })
})

describe('linkIdentity (저장 항목에 type·contentId를 함께 적어 둘 때 쓴다. 의미는 해석하지 않는다)', () => {
  it('type과 contentId를 글자 그대로 돌려준다', () => {
    expect(linkIdentity(LINK)).toEqual({ type: 'theme', contentId: '870' })
    expect(
      linkIdentity('https://photowidget.net/open/preview/?type=wallpaper&contentId=535'),
    ).toEqual({ type: 'wallpaper', contentId: '535' })
  })

  it('쿼리 순서가 달라도 같다', () => {
    expect(
      linkIdentity('http://photowidget.net/open/preview/?contentId=870&type=theme'),
    ).toEqual({ type: 'theme', contentId: '870' })
  })

  it('없거나 비어 있는 값은 빼고 돌려준다', () => {
    expect(linkIdentity('https://photowidget.net/open/preview/?type=theme')).toEqual({
      type: 'theme',
    })
    expect(
      linkIdentity('https://photowidget.net/open/preview/?type=theme&contentId='),
    ).toEqual({ type: 'theme' })
    expect(linkIdentity('https://photowidget.net/open/preview/')).toEqual({})
  })

  it('포토위젯 링크가 아니면 빈 객체', () => {
    expect(linkIdentity('https://example.com/open/preview/?type=theme&contentId=1')).toEqual({})
    expect(linkIdentity('링크 아님')).toEqual({})
  })
})

describe('normalizeLink', () => {
  it('(4) 쿼리 순서가 달라도 같은 결과를 준다', () => {
    expect(
      normalizeLink('https://photowidget.net/open/preview/?contentId=870&type=theme'),
    ).toBe(normalizeLink(LINK))
  })

  it('(6) http는 https로 맞춘다', () => {
    expect(
      normalizeLink('http://photowidget.net/open/preview/?type=theme&contentId=870'),
    ).toBe(normalizeLink(LINK))
  })

  it('주소의 대소문자·끝 슬래시·# 뒷부분 차이를 없앤다', () => {
    const variant =
      'https://PhotoWidget.net/open/preview?type=theme&contentId=870#top'
    expect(normalizeLink(variant)).toBe(normalizeLink(LINK))
  })

  it('(7) 포토위젯 /open/preview/ 링크가 아니면 null', () => {
    expect(normalizeLink('https://example.com/open/preview/?type=theme')).toBeNull()
    expect(normalizeLink('https://photowidget.net/help/')).toBeNull()
    expect(normalizeLink('링크 아님')).toBeNull()
    expect(normalizeLink('')).toBeNull()
  })
})

describe('dedupKey', () => {
  it('(4) 쿼리 순서가 달라도 같은 키', () => {
    expect(
      dedupKey('https://photowidget.net/open/preview/?contentId=870&type=theme'),
    ).toBe(dedupKey(LINK))
  })

  it('(6) http와 https는 같은 키', () => {
    expect(
      dedupKey('http://photowidget.net/open/preview/?type=theme&contentId=870'),
    ).toBe(dedupKey(LINK))
  })

  it('type 또는 contentId가 다르면 다른 키', () => {
    expect(
      dedupKey('https://photowidget.net/open/preview/?type=theme&contentId=871'),
    ).not.toBe(dedupKey(LINK))
    expect(
      dedupKey('https://photowidget.net/open/preview/?type=widget&contentId=870'),
    ).not.toBe(dedupKey(LINK))
  })

  it('type과 contentId가 둘 다 있으면 그 밖의 쿼리는 키에 영향이 없다', () => {
    expect(
      dedupKey(`${LINK}&utm_source=kakao`),
    ).toBe(dedupKey(LINK))
  })

  it('type과 contentId가 둘 다 있으면 주소 모양이 달라도 그 둘로만 키를 만든다', () => {
    const key = dedupKey(LINK)
    expect(key).toContain('theme')
    expect(key).toContain('870')
    expect(key).not.toContain('photowidget.net')
  })

  it('contentId가 없으면 정규화한 전체 주소가 키', () => {
    const noId = 'http://photowidget.net/open/preview?type=theme'
    expect(dedupKey(noId)).toBe(normalizeLink(noId))
    expect(dedupKey(noId)).toBe('https://photowidget.net/open/preview/?type=theme')
  })

  it('type이 없으면 정규화한 전체 주소가 키', () => {
    const noType = 'https://photowidget.net/open/preview/?contentId=870'
    expect(dedupKey(noType)).toBe(normalizeLink(noType))
  })

  it('contentId가 비어 있으면 없는 것으로 본다', () => {
    const empty = 'https://photowidget.net/open/preview/?type=theme&contentId='
    expect(dedupKey(empty)).toBe(normalizeLink(empty))
  })

  it('쿼리가 없는 링크는 type·contentId 없이 정규화한 주소가 키', () => {
    expect(dedupKey('https://photowidget.net/open/preview/')).toBe(
      'https://photowidget.net/open/preview/',
    )
  })

  it('포토위젯 링크가 아니어도 에러 없이 글자 그대로 돌려준다', () => {
    expect(dedupKey('https://example.com/x')).toBe('https://example.com/x')
  })
})
