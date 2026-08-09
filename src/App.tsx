import { useEffect, useState } from 'react'

type Tab = 'record' | 'game' | 'my'

type DrinkingRecord = {
  id: number
  date: string
  people: string
  headCount: number
  soju: number
  beer: number
  place: string
}

const SOJU_VOLUME = 360
const SOJU_ABV = 0.16

const BEER_VOLUME = 500
const BEER_ABV = 0.045

function calculateSojuEquivalent(
  soju: number,
  beer: number,
  headCount: number,
) {
  if (headCount <= 0) return 0

  const sojuAlcohol = SOJU_VOLUME * SOJU_ABV
  const beerAlcohol = BEER_VOLUME * BEER_ABV

  const totalAlcohol =
    soju * sojuAlcohol +
    beer * beerAlcohol

  const alcoholPerPerson = totalAlcohol / headCount

  return alcoholPerPerson / sojuAlcohol
}

const DRINKING_LEVELS = [
  '간 평화구역',
  '술냄새 시작',
  '슬슬 위험함',
  '건강 적신호',
  '술괴물화',
  '좀비 모드',
  '간 비상사태',
]
const DRINKING_LEVEL_STYLES = [
  {
    card: 'bg-[#16A34A]',
    shadow: 'shadow-[0_12px_32px_rgba(22,163,74,0.22)]',
  },
  {
    card: 'bg-[#65A30D]',
    shadow: 'shadow-[0_12px_32px_rgba(101,163,13,0.22)]',
  },
  {
    card: 'bg-[#D89A00]',
    shadow: 'shadow-[0_12px_32px_rgba(216,154,0,0.22)]',
  },
  {
    card: 'bg-[#EA580C]',
    shadow: 'shadow-[0_12px_32px_rgba(234,88,12,0.24)]',
  },
  {
    card: 'bg-[#C2410C]',
    shadow: 'shadow-[0_12px_32px_rgba(194,65,12,0.25)]',
  },
  {
    card: 'bg-[#DC2626]',
    shadow: 'shadow-[0_12px_32px_rgba(220,38,38,0.25)]',
  },
  {
    card: 'bg-[#991B1B]',
    shadow: 'shadow-[0_12px_32px_rgba(153,27,27,0.28)]',
  },
]

function getLocalDateKey(date = new Date()) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

function parseLocalDate(dateString: string) {
  const [year, month, day] = dateString
    .split('-')
    .map(Number)

  return new Date(year, month - 1, day)
}

function calculateDrinkingStatus(
  records: DrinkingRecord[],
) {
  const today = new Date()
  today.setHours(23, 59, 59, 999)

  const startDate = new Date(today)
  startDate.setDate(today.getDate() - 29)
  startDate.setHours(0, 0, 0, 0)

  const recentRecords = records.filter((record) => {
    const date = parseLocalDate(record.date)

    return date >= startDate && date <= today
  })

  if (recentRecords.length === 0) {
  return {
    level: 0,
    name: DRINKING_LEVELS[0],
    totalAmount: 0,
    drinkingDays: 0,
    bingeCount: 0,
    maxSingleAmount: 0,
    recentRecordCount: 0,
  }
}

  const amounts = recentRecords.map((record) =>
    calculateSojuEquivalent(
      record.soju,
      record.beer,
      record.headCount,
    ),
  )

  const totalAmount = amounts.reduce(
    (sum, amount) => sum + amount,
    0,
  )

  const drinkingDays = new Set(
    recentRecords.map((record) => record.date),
  ).size

  const bingeCount = amounts.filter(
    (amount) => amount >= 1.3,
  ).length

  const maxSingleAmount = Math.max(...amounts)

  let level = 0

  if (totalAmount > 0 && totalAmount <= 2) {
    level = 1
  } else if (totalAmount <= 4) {
    level = 2
  } else if (totalAmount <= 6) {
    level = 3
  } else if (totalAmount <= 9) {
    level = 4
  } else if (totalAmount <= 12) {
    level = 5
  } else {
    level = 6
  }

  let frequencyBonus = 0

  if (drinkingDays >= 17) {
    frequencyBonus = 3
  } else if (drinkingDays >= 9) {
    frequencyBonus = 2
  } else if (drinkingDays >= 5) {
    frequencyBonus = 1
  }

  level = Math.min(6, level + frequencyBonus)

  let bingeMinimumLevel = 0

  if (bingeCount >= 8) {
    bingeMinimumLevel = 6
  } else if (bingeCount >= 6) {
    bingeMinimumLevel = 5
  } else if (bingeCount >= 4) {
    bingeMinimumLevel = 4
  } else if (bingeCount >= 2) {
    bingeMinimumLevel = 3
  } else if (bingeCount >= 1) {
    bingeMinimumLevel = 2
  }

  level = Math.max(level, bingeMinimumLevel)

  if (maxSingleAmount >= 3) {
    level = Math.max(level, 5)
  } else if (maxSingleAmount >= 2) {
    level = Math.max(level, 4)
  }

  level = Math.min(level, 6)

  return {
  level,
  name: DRINKING_LEVELS[level],
  totalAmount,
  drinkingDays,
  bingeCount,
  maxSingleAmount,
  recentRecordCount: recentRecords.length,
}
}

function App() {
  const [activeTab, setActiveTab] = useState<Tab>('record')

  const [slideDirection, setSlideDirection] =
    useState<'left' | 'right'>('left')

  const tabOrder: Tab[] = ['record', 'game', 'my']

  const changeTab = (nextTab: Tab) => {
    if (nextTab === activeTab) return

    const currentIndex = tabOrder.indexOf(activeTab)
    const nextIndex = tabOrder.indexOf(nextTab)

    // 오른쪽 탭으로 이동
    if (nextIndex > currentIndex) {
      setSlideDirection('left')
    } else {
      // 왼쪽 탭으로 이동
      setSlideDirection('right')
    }

    setActiveTab(nextTab)
  }

  return (
    <div className="min-h-screen bg-[#EDF3EE]">
  <main className="mx-auto min-h-screen max-w-md overflow-x-hidden bg-[#F8FAF8] pb-28">

        {/* 페이지 */}
        <div
          key={activeTab}
          className={
            slideDirection === 'left'
              ? 'animate-[pageFromRight_0.32s_cubic-bezier(0.22,1,0.36,1)]'
              : 'animate-[pageFromLeft_0.32s_cubic-bezier(0.22,1,0.36,1)]'
          }
        >
          {activeTab === 'record' && <RecordPage />}
          {activeTab === 'game' && <GamePage />}
          {activeTab === 'my' && <MyPage />}
        </div>

        {/* 하단 Liquid Glass 탭 */}
        <div
          className="fixed bottom-0 left-1/2 z-50 w-full max-w-md -translate-x-1/2 px-4 pt-2"
          style={{
            paddingBottom:
              'max(12px, env(safe-area-inset-bottom))',
          }}
        >
          <nav
            className="
              relative flex overflow-hidden
              rounded-3xl
              border border-white/70
              bg-white/55
              p-1.5
              shadow-[0_-2px_30px_rgba(0,0,0,0.10),inset_0_1px_0_rgba(255,255,255,0.9)]
              backdrop-blur-2xl
              backdrop-saturate-150
            "
          >
            {/* 움직이는 활성 탭 */}
            <div
              className="
                absolute bottom-1.5 top-1.5
                rounded-[1.25rem]
                bg-neutral-950/85
                shadow-[0_4px_16px_rgba(0,0,0,0.18),inset_0_1px_0_rgba(255,255,255,0.18)]
                backdrop-blur-xl
                transition-transform
                duration-300
                ease-[cubic-bezier(0.22,1,0.36,1)]
              "
              style={{
                width: 'calc((100% - 12px) / 3)',
                transform: `translateX(${
                  activeTab === 'record'
                    ? '0%'
                    : activeTab === 'game'
                      ? '100%'
                      : '200%'
                })`,
              }}
            />

            <TabButton
              label="기록"
              active={activeTab === 'record'}
              onClick={() => changeTab('record')}
            />

            <TabButton
              label="게임"
              active={activeTab === 'game'}
              onClick={() => changeTab('game')}
            />

            <TabButton
              label="MY"
              active={activeTab === 'my'}
              onClick={() => changeTab('my')}
            />
          </nav>
        </div>
      </main>
    </div>
  )
}

function RecordPage() {
  const [records, setRecords] = useState<DrinkingRecord[]>([])
  const [isWriting, setIsWriting] = useState(false)

  const [editingRecord, setEditingRecord] =
    useState<DrinkingRecord | null>(null)

  const [selectedRecord, setSelectedRecord] =
    useState<DrinkingRecord | null>(null)

  const today = new Date()

  const [calendarDate, setCalendarDate] = useState(
    new Date(today.getFullYear(), today.getMonth(), 1),
  )

  const [selectedDate, setSelectedDate] =
    useState<string | null>(null)

  useEffect(() => {
    const saved = localStorage.getItem('drinkingRecords')

    if (saved) {
      setRecords(JSON.parse(saved))
    }
  }, [])

  const saveRecords = (updated: DrinkingRecord[]) => {
  const sorted = [...updated].sort((a, b) =>
    b.date.localeCompare(a.date),
  )

  setRecords(sorted)

  localStorage.setItem(
    'drinkingRecords',
    JSON.stringify(sorted),
  )
}

  const saveRecord = (record: DrinkingRecord) => {
    const exists = records.some(
      (item) => item.id === record.id,
    )

    const updated = exists
      ? records.map((item) =>
          item.id === record.id ? record : item,
        )
      : [record, ...records]

    saveRecords(updated)

    setIsWriting(false)
    setEditingRecord(null)
    setSelectedRecord(null)

    const [year, month] = record.date
      .split('-')
      .map(Number)

    setCalendarDate(
      new Date(year, month - 1, 1),
    )

    setSelectedDate(record.date)
  }

  const deleteRecord = (recordId: number) => {
    const confirmed = window.confirm(
      '이 술자리 기록을 삭제할까요?',
    )

    if (!confirmed) return

    const updated = records.filter(
      (record) => record.id !== recordId,
    )

    saveRecords(updated)

    setSelectedRecord(null)
  }

  if (isWriting) {
    return (
      <RecordForm
        initialRecord={editingRecord}
        onCancel={() => {
          setIsWriting(false)
          setEditingRecord(null)
        }}
        onSave={saveRecord}
      />
    )
  }

  if (selectedRecord) {
    return (
      <RecordDetail
        record={selectedRecord}
        onBack={() => setSelectedRecord(null)}
        onEdit={() => {
          setEditingRecord(selectedRecord)
          setIsWriting(true)
        }}
        onDelete={() =>
          deleteRecord(selectedRecord.id)
        }
      />
    )
  }

  const visibleRecords = selectedDate
    ? records.filter(
        (record) => record.date === selectedDate,
      )
    : records

  return (
    <section className="px-5 pt-8">
      <div className="inline-flex items-center gap-2 rounded-full border border-[#DDEFE2] bg-white/70 px-3 py-1.5 shadow-sm backdrop-blur-xl">
  <span className="h-2 w-2 rounded-full bg-[#20B85A] shadow-[0_0_10px_rgba(32,184,90,0.45)]" />

  <span className="text-xs font-bold tracking-tight text-[#166534]">
    먹고죽자
  </span>
</div>

<div className="mt-5">
  <h1 className="text-[32px] font-extrabold leading-tight tracking-[-0.04em] text-neutral-950">
    술자리 기록
  </h1>

  <p className="mt-2 text-[15px] leading-6 text-neutral-500">
    마신 날은 잊어도, 기록은 남겨두세요.
  </p>
</div>

      <button
        onClick={() => {
          setEditingRecord(null)
          setIsWriting(true)
        }}
        className="
  mt-7 w-full rounded-2xl
  bg-[#20B85A]
  px-5 py-4
  text-base font-semibold text-white
  shadow-[0_10px_28px_rgba(32,184,90,0.22)]
  transition
  active:scale-[0.98]
  active:bg-[#199E4C]
"
      >
        기록 추가
      </button>

      <div className="mt-10">
        <Calendar
          records={records}
          calendarDate={calendarDate}
          selectedDate={selectedDate}
          onSelectDate={setSelectedDate}
          onChangeMonth={setCalendarDate}
        />
      </div>

      <div className="mt-10 pb-8">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="text-xl font-bold text-neutral-950">
              {selectedDate
                ? '선택한 날짜의 기록'
                : '내 기록'}
            </h2>

            {selectedDate && (
              <button
                onClick={() => setSelectedDate(null)}
                className="mt-1 text-sm text-neutral-400"
              >
                전체 기록 보기
              </button>
            )}
          </div>

          <span className="text-sm text-neutral-400">
            {visibleRecords.length}회
          </span>
        </div>

        {visibleRecords.length === 0 ? (
  <div className="mt-4 rounded-3xl bg-neutral-100/80 px-6 py-10 text-center">
    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-white shadow-sm">
      <span className="h-2.5 w-2.5 rounded-full bg-[#20B85A]" />
    </div>

    <p className="mt-4 text-base font-bold text-neutral-700">
      아직 기록이 없어요
    </p>

    <p className="mt-1.5 text-sm leading-5 text-neutral-400">
      {selectedDate
        ? '이날 마셨던 술자리를 기록해보세요.'
        : '첫 술자리 기록을 남겨보세요.'}
    </p>
  </div>
) : (
          <div className="mt-4 space-y-3">
            {visibleRecords.map((record) => (
              <RecordCard
                key={record.id}
                record={record}
                onClick={() =>
                  setSelectedRecord(record)
                }
              />
            ))}
          </div>
        )}
      </div>
    </section>
  )
}

function RecordDetail({
  record,
  onBack,
  onEdit,
  onDelete,
}: {
  record: DrinkingRecord
  onBack: () => void
  onEdit: () => void
  onDelete: () => void
}) {
  const sojuEquivalent = calculateSojuEquivalent(
    record.soju,
    record.beer,
    record.headCount,
  )

  return (
    <section className="px-5 pb-10 pt-8">
      <button
        onClick={onBack}
        className="text-sm font-medium text-neutral-500"
      >
        돌아가기
      </button>

      <div className="mt-6">
        <p className="text-sm font-medium text-neutral-400">
          {record.date}
        </p>

        <h1 className="mt-2 text-3xl font-bold tracking-tight text-neutral-950">
          {record.place || '술자리 기록'}
        </h1>
      </div>

      <div className="mt-8 space-y-3">
        <DetailRow
          label="함께 마신 사람"
          value={record.people || '입력하지 않음'}
        />

        <DetailRow
          label="참가 인원"
          value={`${record.headCount}명`}
        />

        <DetailRow
          label="소주"
          value={`${record.soju}병`}
        />

        <DetailRow
          label="맥주"
          value={`${record.beer}병`}
        />
      </div>

      <div className="mt-6 rounded-3xl bg-neutral-100 p-6">
  <p className="text-sm font-medium text-neutral-500">
    1인 평균 음주량
  </p>

  <p className="mt-2 text-3xl font-bold text-neutral-800">
    {sojuEquivalent.toFixed(2)}
    <span className="ml-1 text-base font-medium text-neutral-500">
      병
    </span>
  </p>

  <p className="mt-1 text-sm text-neutral-400">
    소주 환산
  </p>
</div>

      <div className="mt-8 flex gap-3">
        <button
  onClick={onEdit}
  className="
    flex-1 rounded-2xl
    bg-[#20B85A]
    py-4
    font-semibold text-white
    transition
    active:scale-[0.98]
    active:bg-[#199E4C]
  "
>
  수정
</button>

        <button
          onClick={onDelete}
          className="flex-1 rounded-2xl bg-neutral-100 py-4 font-semibold text-neutral-700"
        >
          삭제
        </button>
      </div>
    </section>
  )
}

function DetailRow({
  label,
  value,
}: {
  label: string
  value: string
}) {
  return (
    <div className="flex items-center justify-between rounded-2xl bg-neutral-100 px-5 py-4">
      <span className="text-sm text-neutral-500">
        {label}
      </span>

      <span className="font-semibold text-neutral-950">
        {value}
      </span>
    </div>
  )
}

function Calendar({
  records,
  calendarDate,
  selectedDate,
  onSelectDate,
  onChangeMonth,
}: {
  records: DrinkingRecord[]
  calendarDate: Date
  selectedDate: string | null
  onSelectDate: (date: string) => void
  onChangeMonth: (date: Date) => void
}) {
  const year = calendarDate.getFullYear()
  const month = calendarDate.getMonth()

  const firstDay = new Date(year, month, 1).getDay()
  const lastDate = new Date(year, month + 1, 0).getDate()

  const weekdays = ['일', '월', '화', '수', '목', '금', '토']

  const previousMonth = () => {
    onChangeMonth(new Date(year, month - 1, 1))
  }

  const nextMonth = () => {
    onChangeMonth(new Date(year, month + 1, 1))
  }

  const makeDateKey = (day: number) => {
    const monthText = String(month + 1).padStart(2, '0')
    const dayText = String(day).padStart(2, '0')

    return `${year}-${monthText}-${dayText}`
  }

  const hasRecord = (day: number) => {
    const dateKey = makeDateKey(day)

    return records.some((record) => record.date === dateKey)
  }

  const cells: (number | null)[] = []

  for (let i = 0; i < firstDay; i++) {
    cells.push(null)
  }

  for (let day = 1; day <= lastDate; day++) {
    cells.push(day)
  }

  return (
    <div className="rounded-3xl border border-neutral-200 p-5">
      <div className="flex items-center justify-between">
        <button
          onClick={previousMonth}
          className="flex h-10 w-10 items-center justify-center rounded-full text-xl text-neutral-500 active:bg-neutral-100"
        >
          ‹
        </button>

        <h2 className="text-lg font-bold text-neutral-950">
          {year}년 {month + 1}월
        </h2>

        <button
          onClick={nextMonth}
          className="flex h-10 w-10 items-center justify-center rounded-full text-xl text-neutral-500 active:bg-neutral-100"
        >
          ›
        </button>
      </div>

      <div className="mt-5 grid grid-cols-7">
        {weekdays.map((weekday) => (
          <div
            key={weekday}
            className="py-2 text-center text-xs font-medium text-neutral-400"
          >
            {weekday}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-y-1">
        {cells.map((day, index) => {
          if (day === null) {
            return <div key={`empty-${index}`} className="h-12" />
          }

          const dateKey = makeDateKey(day)
          const recorded = hasRecord(day)
          const selected = selectedDate === dateKey

          return (
            <button
              key={dateKey}
              onClick={() => onSelectDate(dateKey)}
              className="flex h-12 flex-col items-center justify-center"
            >
              <div
                className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-medium transition ${
                  selected
  ? 'bg-[#166534] text-white shadow-sm'
  : 'text-neutral-700 active:bg-[#EAF7EE]'
                }`}
              >
                {day}
              </div>

              <div className="mt-0.5 h-1">
                {recorded && (
                  <div
                    className={`h-1.5 w-1.5 rounded-full ${
  selected
    ? 'bg-white'
    : 'bg-[#20B85A]'
}`}
                  />
                )}
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}

function RecordForm({
  initialRecord,
  onCancel,
  onSave,
}: {
  initialRecord: DrinkingRecord | null
  onCancel: () => void
  onSave: (record: DrinkingRecord) => void
}) {
  const today = getLocalDateKey()

  const [date, setDate] = useState(
    initialRecord?.date ?? today,
  )

  const initialPeople = initialRecord?.people
  ? initialRecord.people
      .split(',')
      .map((name) => name.trim())
  : []

const [peopleNames, setPeopleNames] = useState<string[]>(
  Array.from(
    { length: initialRecord?.headCount ?? 1 },  
    (_, index) => initialPeople[index] ?? '',
  ),
)

  const [headCount, setHeadCount] = useState(
    initialRecord?.headCount ?? 1,
  )

  const [soju, setSoju] = useState(
    initialRecord?.soju ?? 0,
  )

  const [beer, setBeer] = useState(
    initialRecord?.beer ?? 0,
  )

  const [place, setPlace] = useState(
    initialRecord?.place ?? '',
  )

  const sojuEquivalent =
    calculateSojuEquivalent(
      soju,
      beer,
      headCount,
    )

  const changeHeadCount = (nextCount: number) => {
  const safeCount = Math.max(1, nextCount)

  setHeadCount(safeCount)

  setPeopleNames((current) =>
    Array.from(
      { length: safeCount },
      (_, index) => current[index] ?? '',
    ),
  )
}

const changePersonName = (
  index: number,
  name: string,
) => {
  setPeopleNames((current) =>
    current.map((person, personIndex) =>
      personIndex === index ? name : person,
    ),
  )
}

  const handleSave = () => {
    const trimmedPeople = peopleNames.map(
  (name) => name.trim(),
)

if (trimmedPeople.some((name) => !name)) {
  alert('함께 마신 사람의 이름을 모두 입력해주세요.')
  return
}
    if (soju === 0 && beer === 0) {
      alert('마신 술을 입력해주세요.')
      return
    }

    const record: DrinkingRecord = {
      id: initialRecord?.id ?? Date.now(),
      date,
      people: trimmedPeople.join(', '),
      headCount,
      soju,
      beer,
      place,
    }

    onSave(record)
  }

  return (
    <section className="px-5 pb-10 pt-8">
      <button
        onClick={onCancel}
        className="text-sm font-medium text-neutral-500"
      >
        취소
      </button>

      <h1 className="mt-5 text-3xl font-bold tracking-tight text-neutral-950">
        {initialRecord
          ? '기록 수정'
          : '술자리 기록'}
      </h1>

      <div className="mt-8 space-y-7">
        <InputGroup label="날짜">
          <input
            type="date"
            value={date}
            onChange={(e) =>
              setDate(e.target.value)
            }
            className="input"
          />
        </InputGroup>

        <InputGroup label="총 인원">
  <Counter
    value={headCount}
    onMinus={() =>
      changeHeadCount(headCount - 1)
    }
    onPlus={() =>
      changeHeadCount(headCount + 1)
    }
    unit="명"
  />
</InputGroup>

<InputGroup label="함께 마신 사람">
  <div className="space-y-2">
    {peopleNames.map((name, index) => (
      <div
        key={index}
        className="flex items-center gap-3"
      >
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-neutral-100 text-sm font-bold text-neutral-400">
          {index + 1}
        </div>

        <input
          type="text"
          value={name}
          onChange={(e) =>
            changePersonName(
              index,
              e.target.value,
            )
          }
          placeholder={
            index === 0
              ? '내 이름'
              : `${index + 1}번째 사람`
          }
          className="input"
        />
      </div>
    ))}
  </div>
</InputGroup>

        <InputGroup label="마신 술">
          <div className="space-y-3">
            <AlcoholCounter
              name="소주"
              value={soju}
              onMinus={() =>
                setSoju((value) =>
                  Math.max(0, value - 0.5),
                )
              }
              onPlus={() =>
                setSoju((value) => value + 0.5)
              }
            />

            <AlcoholCounter
              name="맥주 500ml"
              value={beer}
              onMinus={() =>
                setBeer((value) =>
                  Math.max(0, value - 0.5),
                )
              }
              onPlus={() =>
                setBeer((value) => value + 0.5)
              }
            />
          </div>
        </InputGroup>

        <div className="rounded-3xl bg-neutral-100 p-5">
  <p className="text-sm font-medium text-neutral-500">
    {headCount}명 기준 1인 평균
  </p>

  <p className="mt-2 text-3xl font-bold tracking-tight text-neutral-800">
    {sojuEquivalent.toFixed(2)}
    <span className="ml-1 text-base font-medium text-neutral-500">
      병
    </span>
  </p>

  <p className="mt-1 text-sm text-neutral-400">
    소주 환산 음주량
  </p>
</div>

        <InputGroup label="장소">
          <input
            type="text"
            value={place}
            onChange={(e) =>
              setPlace(e.target.value)
            }
            placeholder="서면"
            className="input"
          />
        </InputGroup>
      </div>

      <button
        onClick={handleSave}
        className="
  mt-10 w-full rounded-2xl
  bg-[#20B85A]
  py-4
  text-base font-semibold text-white
  shadow-[0_10px_28px_rgba(32,184,90,0.20)]
  transition
  active:scale-[0.98]
  active:bg-[#199E4C]
"
      >
        {initialRecord
          ? '수정 완료'
          : '기록 저장'}
      </button>
    </section>
  )
}

function RecordCard({
  record,
  onClick,
}: {
  record: DrinkingRecord
  onClick: () => void
}) {
  const sojuEquivalent =
    calculateSojuEquivalent(
      record.soju,
      record.beer,
      record.headCount,
    )

  return (
    <button
      onClick={onClick}
      className="
        w-full overflow-hidden rounded-3xl
        border border-neutral-200/80
        bg-neutral-50/90
        p-5 text-left
        shadow-[0_5px_18px_rgba(0,0,0,0.035)]
        backdrop-blur-xl
        transition-all duration-200
        active:scale-[0.985]
        active:bg-white
      "
    >
      {/* 상단 */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-neutral-400">
            {record.date}
          </p>

          <h3 className="mt-1.5 truncate text-xl font-bold tracking-tight text-neutral-800">
            {record.place || '장소 미입력'}
          </h3>
        </div>

        <span className="shrink-0 rounded-full bg-[#EEF8F1] px-3 py-1.5 text-xs font-bold text-[#15803D]">
          {record.headCount}명
        </span>
      </div>

      {/* 함께 마신 사람 */}
      {record.people && (
        <p className="mt-3 truncate text-sm text-neutral-500">
          {record.people}
        </p>
      )}

      {/* 술 */}
      <div className="mt-4 flex flex-wrap gap-2">
        {record.soju > 0 && (
          <span className="rounded-xl bg-neutral-100 px-3 py-2 text-xs font-semibold text-neutral-700">
            소주 {record.soju}병
          </span>
        )}

        {record.beer > 0 && (
          <span className="rounded-xl bg-neutral-100 px-3 py-2 text-xs font-semibold text-neutral-700">
            맥주 {record.beer} 병
          </span>
        )}
      </div>

      {/* 하단 핵심 정보 */}
      <div className="mt-5 flex items-end justify-between border-t border-neutral-100 pt-4">
        <div>
          <p className="text-xs font-medium text-neutral-400">
            1인 평균 · 소주 환산
          </p>

          <p className="mt-1 text-2xl font-bold tracking-[-0.03em] text-neutral-700">
            {sojuEquivalent.toFixed(2)}
            <span className="ml-1 text-sm font-semibold text-neutral-500">
              병
            </span>
          </p>
        </div>

        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#EEF8F1] text-lg font-medium text-[#15803D]">
          ›
        </div>
      </div>
    </button>
  )
}

function InputGroup({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div>
      <label className="mb-3 block text-sm font-semibold text-neutral-900">
        {label}
      </label>

      {children}
    </div>
  )
}

function Counter({
  value,
  onMinus,
  onPlus,
  unit,
}: {
  value: number
  onMinus: () => void
  onPlus: () => void
  unit: string
}) {
  return (
    <div className="flex items-center justify-between rounded-2xl bg-neutral-100 p-2">
      <button
        type="button"
        onClick={onMinus}
        className="
          flex h-12 w-12 items-center justify-center
          rounded-xl bg-white
          text-xl font-medium text-neutral-500
          shadow-sm
          transition
          active:scale-90
          active:bg-neutral-200
        "
      >
        −
      </button>

      <div className="text-center">
        <span className="text-xl font-bold text-neutral-800">
          {value}
        </span>

        <span className="ml-1 text-sm font-semibold text-neutral-400">
          {unit}
        </span>
      </div>

      <button
        type="button"
        onClick={onPlus}
        className="
          flex h-12 w-12 items-center justify-center
          rounded-xl bg-white
          text-xl font-medium text-neutral-700
          shadow-sm
          transition
          active:scale-90
          active:bg-neutral-200
        "
      >
        +
      </button>
    </div>
  )
}

function AlcoholCounter({
  name,
  value,
  onMinus,
  onPlus,
}: {
  name: string
  value: number
  onMinus: () => void
  onPlus: () => void
}) {
  return (
    <div className="rounded-2xl bg-neutral-100 p-3">
      <div className="flex items-center">
        <span className="flex-1 font-semibold text-neutral-700">
          {name}
        </span>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onMinus}
            className="
              flex h-10 w-10 items-center justify-center
              rounded-xl bg-white
              text-lg font-medium text-neutral-500
              shadow-sm
              transition
              active:scale-90
              active:bg-neutral-200
            "
          >
            −
          </button>

          <div className="w-[72px] text-center">
            <span className="text-lg font-bold text-neutral-800">
              {value}
            </span>

            <span className="ml-1 text-xs font-semibold text-neutral-400">
              병
            </span>
          </div>

          <button
            type="button"
            onClick={onPlus}
            className="
              flex h-10 w-10 items-center justify-center
              rounded-xl bg-white
              text-lg font-medium text-neutral-700
              shadow-sm
              transition
              active:scale-90
              active:bg-neutral-200
            "
          >
            +
          </button>
        </div>
      </div>
    </div>
  )
}

function GamePage() {
  return (
    <section className="px-5 pt-8">
      <p className="text-sm font-medium text-neutral-400">먹고죽자</p>
      <h1 className="mt-2 text-3xl font-bold text-neutral-950">게임</h1>

      <div className="mt-8 grid grid-cols-2 gap-3">
        <GameCard title="초 맞추기" type="멀티플레이" />
        <GameCard title="반응속도" type="멀티플레이" />
        <GameCard title="복불복" type="간단 게임" />
        <GameCard title="랜덤 지목" type="간단 게임" />
      </div>
    </section>
  )
}

function MyPage() {
  const [records, setRecords] = useState<DrinkingRecord[]>([])
  const [myTolerance, setMyTolerance] = useState<number | null>(null)
  const [isEditingTolerance, setIsEditingTolerance] = useState(false)
  const [toleranceInput, setToleranceInput] = useState('')

  useEffect(() => {
    const savedRecords = localStorage.getItem('drinkingRecords')

    if (savedRecords) {
      setRecords(JSON.parse(savedRecords))
    }

    const savedTolerance = localStorage.getItem('myTolerance')

    if (savedTolerance) {
      const value = Number(savedTolerance)

      setMyTolerance(value)
      setToleranceInput(String(value))
    }
  }, [])

  const today = new Date()
  const currentYear = today.getFullYear()
  const currentMonth = String(today.getMonth() + 1).padStart(2, '0')
  const currentMonthKey = `${currentYear}-${currentMonth}`

  const monthlyRecords = records.filter((record) =>
    record.date.startsWith(currentMonthKey),
  )

  const monthlyAmounts = monthlyRecords.map((record) =>
    calculateSojuEquivalent(
      record.soju,
      record.beer,
      record.headCount,
    ),
  )

  const totalAmount = monthlyAmounts.reduce(
    (sum, amount) => sum + amount,
    0,
  )

  const averageAmount =
    monthlyAmounts.length > 0
      ? totalAmount / monthlyAmounts.length
      : 0

  const maxAmount =
    monthlyAmounts.length > 0
      ? Math.max(...monthlyAmounts)
      : 0
  const drinkingStatus =
  calculateDrinkingStatus(records)
  
  const drinkingStyle =
  DRINKING_LEVEL_STYLES[drinkingStatus.level]

  const saveTolerance = () => {
    const value = Number(toleranceInput)

    if (!Number.isFinite(value) || value <= 0) {
      alert('주량을 올바르게 입력해주세요.')
      return
    }

    setMyTolerance(value)
    localStorage.setItem('myTolerance', String(value))
    setIsEditingTolerance(false)
  }

  return (
    <section className="px-5 pb-10 pt-8">
      <div className="inline-flex items-center gap-2 rounded-full border border-[#DDEFE2] bg-white/70 px-3 py-1.5 shadow-sm backdrop-blur-xl">
  <span className="h-2 w-2 rounded-full bg-[#20B85A] shadow-[0_0_10px_rgba(32,184,90,0.45)]" />

  <span className="text-xs font-bold tracking-tight text-[#166534]">
    먹고죽자
  </span>
</div>

<div className="mt-5">
  <h1 className="text-[32px] font-extrabold leading-tight tracking-[-0.04em] text-neutral-950">
    MY
  </h1>

  <p className="mt-2 text-[15px] leading-6 text-neutral-500">
    이번 달, 얼마나 마셨는지 확인해보세요.
  </p>
</div>
      <div className="mt-8">
        <p className="text-sm font-medium text-neutral-400">
          {currentYear}년 {Number(currentMonth)}월
        </p>

        <h2 className="mt-1 text-2xl font-bold text-neutral-950">
          이번 달 기록
        </h2>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3">
        <StatCard
          title="술자리"
          value={`${monthlyRecords.length}회`}
        />

        <StatCard
          title="총 음주량"
          value={
            monthlyRecords.length > 0
              ? `${totalAmount.toFixed(2)}병`
              : '-'
          }
        />

        <StatCard
          title="1회 평균"
          value={
            monthlyRecords.length > 0
              ? `${averageAmount.toFixed(2)}병`
              : '-'
          }
        />

        <StatCard
          title="최대 음주량"
          value={
            monthlyRecords.length > 0
              ? `${maxAmount.toFixed(2)}병`
              : '-'
          }
        />
      </div>

      <div className="mt-10">
  <div className="flex items-center justify-between">
    <div>
      <p className="text-sm font-medium text-neutral-400">
        주량
      </p>

      <h2 className="mt-1 text-2xl font-bold text-neutral-950">
        내 주량
      </h2>
    </div>

    {myTolerance !== null && !isEditingTolerance && (
      <button
        onClick={() => setIsEditingTolerance(true)}
        className="text-sm font-semibold text-[#15803D]"
      >
        수정
      </button>
    )}
  </div>

  {isEditingTolerance || myTolerance === null ? (
    <div className="mt-4 rounded-2xl bg-neutral-100 p-4">
      <div className="flex items-center gap-3">
        <input
          type="number"
          inputMode="decimal"
          min="0.1"
          step="0.1"
          value={toleranceInput}
          onChange={(e) =>
            setToleranceInput(e.target.value)
          }
          placeholder="1.5"
          className="min-w-0 flex-1 rounded-xl bg-white px-4 py-3 text-lg font-bold outline-none"
        />

        <span className="font-semibold text-neutral-600">
          병
        </span>

        <button
          onClick={saveTolerance}
          className="rounded-xl bg-[#20B85A] px-5 py-3 font-semibold text-white active:bg-[#199E4C]"
        >
          저장
        </button>
      </div>

      {myTolerance !== null && (
        <button
          onClick={() => {
            setToleranceInput(String(myTolerance))
            setIsEditingTolerance(false)
          }}
          className="mt-3 text-sm font-medium text-neutral-400"
        >
          취소
        </button>
      )}
    </div>
  ) : (
    <div className="mt-4 flex items-center justify-between rounded-2xl bg-neutral-100 px-5 py-4">
      <div>
        <p className="text-sm text-neutral-500">
          소주 기준
        </p>

        <p className="mt-0.5 text-xs text-neutral-400">
          내가 생각하는 주량
        </p>
      </div>

      <p className="text-2xl font-bold tracking-tight text-neutral-950">
        {myTolerance.toFixed(1)}
        <span className="ml-1 text-base font-semibold text-neutral-500">
          병
        </span>
      </p>
    </div>
  )}
</div>      <div className="mt-10 pb-4">
  <div className="flex items-end justify-between">
    <h2 className="text-xl font-bold text-neutral-950">
      음주 상태
    </h2>

    <span className="text-xs text-neutral-400">
      최근 30일
    </span>
  </div>

  {records.length === 0 ? (
    <div className="mt-4 rounded-3xl bg-neutral-100 p-6">
      <p className="text-lg font-bold text-neutral-950">
        아직 기록이 부족해요
      </p>

      <p className="mt-2 text-sm text-neutral-500">
        첫 술자리 기록을 추가해보세요.
      </p>
    </div>
  ) : (
    <>
      <div
        className={`
          relative mt-4 overflow-hidden rounded-3xl
          p-6 text-white
          transition-all duration-500
          ${drinkingStyle.card}
          ${drinkingStyle.shadow}
        `}
      >
        {/* 유리 빛 효과 */}
        <div className="pointer-events-none absolute -right-10 -top-16 h-40 w-40 rounded-full bg-white/15 blur-3xl" />

        <div className="pointer-events-none absolute -bottom-20 -left-12 h-40 w-40 rounded-full bg-black/10 blur-3xl" />

        <div className="relative">
          <div className="flex items-center justify-between">
            <span className="rounded-full border border-white/15 bg-black/10 px-3 py-1 text-xs font-bold backdrop-blur-md">
              Lv.{drinkingStatus.level}
            </span>

            <span className="text-xs font-medium text-white/70">
              최근 30일
            </span>
          </div>

          <p className="mt-4 text-3xl font-bold tracking-tight">
            {drinkingStatus.name}
          </p>

          {drinkingStatus.recentRecordCount === 0 ? (
            <p className="mt-3 text-sm leading-6 text-white/75">
              최근 30일 동안 기록된 음주가 없습니다.
            </p>
          ) : (
            <>
              <div className="mt-6 grid grid-cols-7 gap-1.5">
                {DRINKING_LEVELS.map((_, index) => (
                  <div
                    key={index}
                    className={`h-1.5 rounded-full transition-all duration-500 ${
                      index <= drinkingStatus.level
                        ? 'bg-white'
                        : 'bg-black/20'
                    }`}
                  />
                ))}
              </div>

              <div className="mt-6 grid grid-cols-3 gap-2">
                <div className="rounded-2xl border border-white/10 bg-black/10 px-3 py-3 backdrop-blur-md">
                  <p className="text-[11px] text-white/65">
                    총 음주량
                  </p>

                  <p className="mt-1 font-bold">
                    {drinkingStatus.totalAmount.toFixed(2)}병
                  </p>
                </div>

                <div className="rounded-2xl border border-white/10 bg-black/10 px-3 py-3 backdrop-blur-md">
                  <p className="text-[11px] text-white/65">
                    음주일
                  </p>

                  <p className="mt-1 font-bold">
                    {drinkingStatus.drinkingDays}일
                  </p>
                </div>

                <div className="rounded-2xl border border-white/10 bg-black/10 px-3 py-3 backdrop-blur-md">
                  <p className="text-[11px] text-white/65">
                    1.3병 이상
                  </p>

                  <p className="mt-1 font-bold">
                    {drinkingStatus.bingeCount}회
                  </p>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      <p className="mt-3 text-xs leading-5 text-neutral-400">
        최근 30일 음주량과 빈도를 기반으로 한 자체 지표입니다.
      </p>
    </>
  )}
</div>
</section>
  )
}

function TabButton({
  label,
  active,
  onClick,
}: {
  label: string
  active: boolean
  onClick: () => void
}) {
  return (
    <button
      onClick={onClick}
      className={`relative z-10 flex-1 rounded-[1.25rem] py-3.5 text-sm font-semibold transition-colors duration-300 ${
        active
          ? 'text-white'
          : 'text-neutral-500'
      }`}
    >
      {label}
    </button>
  )
}

function GameCard({
  title,
  type,
}: {
  title: string
  type: string
}) {
  return (
    <button className="rounded-2xl border border-neutral-200 p-5 text-left">
      <p className="text-xs text-neutral-400">{type}</p>
      <p className="mt-2 text-lg font-bold">{title}</p>
    </button>
  )
}

function StatCard({
  title,
  value,
}: {
  title: string
  value: string
}) {
  return (
    <div className="rounded-2xl bg-neutral-100 p-5">
      <p className="text-sm text-neutral-500">{title}</p>
      <p className="mt-2 text-2xl font-bold">{value}</p>
    </div>
  )
}


export default App