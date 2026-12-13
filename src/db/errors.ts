// 저장소에서 난 오류를 화면에 보여줄 쉬운 한국어 문구로 바꾼다. 개발 용어는 쓰지 않는다.

export function describeStorageError(error: unknown): string {
  const name =
    typeof error === 'object' && error !== null && 'name' in error
      ? String((error as { name: unknown }).name)
      : ''
  if (name === 'QuotaExceededError') {
    return '저장 공간이 가득 찼어요. 오래된 링크를 지우거나 백업해 둔 뒤 다시 시도해 주세요.'
  }
  return '링크를 저장하는 곳을 쓸 수 없어요. 브라우저에서 저장 공간이 막혀 있는지 확인한 뒤 다시 시도해 주세요.'
}
