// 파일 저장(내려받기)과 파일 읽기. 화면에서 쓰는 브라우저 기능을 한곳에 모았다.

/** 읽을 수 있는 백업 파일의 최대 크기(5MB). 이보다 크면 링크박스 백업이 아니라고 본다. */
export const MAX_BACKUP_BYTES = 5 * 1024 * 1024

export function downloadTextFile(fileName: string, content: string): void {
  const blob = new Blob([content], { type: 'application/json' })
  const objectUrl = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = objectUrl
  anchor.download = fileName
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  setTimeout(() => URL.revokeObjectURL(objectUrl), 1000)
}

/** 파일 안의 글자를 읽는다. 읽다가 실패하면 null. */
export function readFileText(file: File): Promise<string | null> {
  return new Promise((resolve) => {
    try {
      const reader = new FileReader()
      reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : null)
      reader.onerror = () => resolve(null)
      reader.readAsText(file)
    } catch {
      resolve(null)
    }
  })
}
