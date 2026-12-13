/** 친구 이름을 중복 없이 가나다순으로 모은다. 빈 이름은 뺀다. */
export function friendNames(items: ReadonlyArray<{ friend: string }>): string[] {
  const names = new Set<string>()
  for (const item of items) {
    const name = item.friend.trim()
    if (name !== '') names.add(name)
  }
  return [...names].sort((a, b) => a.localeCompare(b, 'ko'))
}
