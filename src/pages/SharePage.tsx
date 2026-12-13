import { Link, useSearchParams } from 'react-router'
import { extractPhotoWidgetLinks } from '../lib/links'

function ReceivedValue({ label, value }: { label: string; value: string }) {
  return (
    <section className="rounded-lg border border-gray-200 p-3">
      <h2 className="text-sm font-semibold text-gray-600">{label}</h2>
      {value === '' ? (
        <p className="mt-1 text-gray-400">비어 있어요</p>
      ) : (
        <p className="mt-1 whitespace-pre-wrap break-all">{value}</p>
      )}
    </section>
  )
}

// 임시 화면: 공유로 받은 제목·내용·주소와, 그 안에서 찾은 링크를 그대로 보여준다.
export default function SharePage() {
  const [params] = useSearchParams()
  const title = params.get('title') ?? ''
  const text = params.get('text') ?? ''
  const url = params.get('url') ?? ''

  const nothingReceived =
    title.trim() === '' && text.trim() === '' && url.trim() === ''

  // 제목·내용·주소를 한 글로 합쳐서 세 곳을 모두 검사한다.
  const links = extractPhotoWidgetLinks(
    [title, text, url].filter((value) => value !== '').join('\n'),
  )

  return (
    <main className="mx-auto min-h-screen max-w-md p-4">
      <h1 className="text-xl font-bold">저장</h1>
      <p className="mt-1 text-sm text-gray-500">
        지금은 받은 내용을 확인하는 임시 화면이에요.
      </p>

      {nothingReceived ? (
        <p className="mt-6 rounded-lg bg-gray-50 p-4 text-gray-700">
          공유로 열면 여기에 받은 값이 보입니다
        </p>
      ) : (
        <div className="mt-4 space-y-3">
          <ReceivedValue label="받은 제목" value={title} />
          <ReceivedValue label="받은 내용" value={text} />
          <ReceivedValue label="받은 주소" value={url} />

          <section
            aria-label="찾은 링크"
            className="rounded-lg border border-indigo-200 bg-indigo-50 p-3"
          >
            <h2 className="text-sm font-semibold text-indigo-700">
              찾은 링크 {links.length}개
            </h2>
            {links.length === 0 ? (
              <p className="mt-1 text-gray-700">
                포토위젯 링크를 찾지 못했어요. 위에 받은 내용을 확인해 주세요.
              </p>
            ) : (
              <ul className="mt-1 space-y-2">
                {links.map((link) => (
                  <li key={link} className="break-all">
                    {link}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}

      <Link
        to="/"
        className="mt-6 inline-flex min-h-11 items-center rounded-lg px-4 text-indigo-700 underline"
      >
        처음 화면으로
      </Link>
    </main>
  )
}
