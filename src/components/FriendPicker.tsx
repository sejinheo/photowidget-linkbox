import { chipOff, chipOn, inputClass, labelClass } from './ui'

interface Props {
  /** 입력칸 id (한 화면에 여러 개 있어도 겹치지 않게) */
  id: string
  value: string
  friends: readonly string[]
  onChange: (name: string) => void
}

/** 이미 저장한 친구는 눌러서 고르고, 새 친구는 직접 적는다. */
export default function FriendPicker({ id, value, friends, onChange }: Props) {
  const current = value.trim()
  return (
    <div>
      <label htmlFor={id} className={labelClass}>
        친구 이름
      </label>
      <input
        id={id}
        type="text"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="예: 하늘"
        autoComplete="off"
        className={inputClass}
      />
      {friends.length > 0 && (
        <div role="group" aria-label="저장한 친구" className="mt-2 flex flex-wrap gap-2">
          {friends.map((name) => (
            <button
              key={name}
              type="button"
              aria-pressed={current === name}
              onClick={() => onChange(name)}
              className={current === name ? chipOn : chipOff}
            >
              {name}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
