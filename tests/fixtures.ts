import type { NewLinkInput } from '../src/lib/types'

// 화면 테스트용 가짜 데이터. 친구 이름은 하늘/보리/도토리뿐이고 메모도 지어낸 것이다.
const DAY = 24 * 60 * 60 * 1000

const SAMPLES: Array<{ friend: string; memo: string; type: 'theme' | 'wallpaper'; contentId: number }> = [
  { friend: '하늘', memo: '봄 느낌 파스텔 꾸미기', type: 'theme', contentId: 9101 },
  { friend: '하늘', memo: '구름 배경', type: 'wallpaper', contentId: 9102 },
  { friend: '보리', memo: '검은 고양이 위젯', type: 'theme', contentId: 9103 },
  { friend: '보리', memo: '밤하늘 배경', type: 'wallpaper', contentId: 9104 },
  { friend: '도토리', memo: '가을 숲 꾸미기', type: 'theme', contentId: 9105 },
  { friend: '도토리', memo: '단풍 배경', type: 'wallpaper', contentId: 9106 },
]

/** 가짜 링크 6개. 저장 시각은 `now`부터 하루씩 거꾸로 간다. */
export function fakeLinks(now: number): NewLinkInput[] {
  return SAMPLES.map((sample, index) => ({
    url: `https://photowidget.net/open/preview/?type=${sample.type}&contentId=${sample.contentId}`,
    friend: sample.friend,
    memo: sample.memo,
    rawText: '',
    source: 'manual' as const,
    createdAt: now - index * DAY,
  }))
}
