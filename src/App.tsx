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
  }
}

function App() {
  const [activeTab, setActiveTab] = useState<Tab>('record')

  return (
    <div className="min-h-screen bg-neutral-100">
      <main className="mx-auto min-h-screen max-w-md bg-white pb-24">
        {activeTab === 'record' && <RecordPage />}
        {activeTab === 'game' && <GamePage />}
        {activeTab === 'my' && <MyPage />}

        <nav className="fixed bottom-0 left-1/2 z-50 flex w-full max-w-md -translate-x-1/2 border-t border-neutral-200 bg-white">
          <TabButton
            label="술자리 기록"
            active={activeTab === 'record'}
            onClick={() => setActiveTab('record')}
          />

          <TabButton
            label="게임"
            active={activeTab === 'game'}
            onClick={() => setActiveTab('game')}
          />

          <TabButton
            label="MY"
            active={activeTab === 'my'}
            onClick={() => setActiveTab('my')}
          />
        </nav>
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
    setRecords(updated)
    localStorage.setItem(
      'drinkingRecords',
      JSON.stringify(updated),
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
      <p className="text-sm font-medium text-neutral-400">
        먹고죽자
      </p>

      <h1 className="mt-2 text-3xl font-bold tracking-tight text-neutral-950">
        술자리 기록
      </h1>

      <p className="mt-2 text-sm text-neutral-500">
        마셨던 날을 가볍게 남겨보세요.
      </p>

      <button
        onClick={() => {
          setEditingRecord(null)
          setIsWriting(true)
        }}
        className="mt-8 w-full rounded-2xl bg-neutral-950 px-5 py-4 text-base font-semibold text-white active:scale-[0.99]"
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
          <div className="mt-4 rounded-2xl border border-neutral-200 p-6 text-center">
            <p className="text-sm text-neutral-400">
              이 날짜에는 기록이 없습니다.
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

      <div className="mt-6 rounded-3xl bg-neutral-950 p-6 text-white">
        <p className="text-sm text-neutral-400">
          1인 평균 음주량
        </p>

        <p className="mt-2 text-3xl font-bold">
          {sojuEquivalent.toFixed(2)}
          <span className="ml-1 text-base font-medium text-neutral-400">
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
          className="flex-1 rounded-2xl bg-neutral-950 py-4 font-semibold text-white"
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
                    ? 'bg-neutral-950 text-white'
                    : 'text-neutral-700 active:bg-neutral-100'
                }`}
              >
                {day}
              </div>

              <div className="mt-0.5 h-1">
                {recorded && (
                  <div
                    className={`h-1 w-1 rounded-full ${
                      selected
                        ? 'bg-neutral-950'
                        : 'bg-neutral-500'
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
  const today = new Date()
    .toISOString()
    .split('T')[0]

  const [date, setDate] = useState(
    initialRecord?.date ?? today,
  )

  const [people, setPeople] = useState(
    initialRecord?.people ?? '',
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

  const handleSave = () => {
    if (soju === 0 && beer === 0) {
      alert('마신 술을 입력해주세요.')
      return
    }

    const record: DrinkingRecord = {
      id: initialRecord?.id ?? Date.now(),
      date,
      people,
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

        <InputGroup label="함께 마신 사람">
          <input
            type="text"
            value={people}
            onChange={(e) =>
              setPeople(e.target.value)
            }
            placeholder="철수, 민수, 영희"
            className="input"
          />
        </InputGroup>

        <InputGroup label="총 인원">
          <Counter
            value={headCount}
            onMinus={() =>
              setHeadCount((value) =>
                Math.max(1, value - 1),
              )
            }
            onPlus={() =>
              setHeadCount((value) => value + 1)
            }
            unit="명"
          />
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
              name="맥주"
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

        <div className="rounded-2xl bg-neutral-950 p-5 text-white">
          <p className="text-sm text-neutral-400">
            {headCount}명 기준 1인 평균
          </p>

          <p className="mt-2 text-3xl font-bold tracking-tight">
            {sojuEquivalent.toFixed(2)}
            <span className="ml-1 text-base font-medium text-neutral-400">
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
        className="mt-10 w-full rounded-2xl bg-neutral-950 py-4 text-base font-semibold text-white active:scale-[0.99]"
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
      className="w-full rounded-2xl border border-neutral-200 p-5 text-left transition active:scale-[0.99] active:bg-neutral-50"
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-neutral-400">
            {record.date}
          </p>

          <p className="mt-1 text-lg font-bold text-neutral-950">
            {record.place || '장소 미입력'}
          </p>
        </div>

        <span className="text-sm text-neutral-500">
          {record.headCount}명
        </span>
      </div>

      {record.people && (
        <p className="mt-4 text-sm text-neutral-500">
          {record.people}
        </p>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        {record.soju > 0 && (
          <span className="rounded-full bg-neutral-100 px-3 py-1.5 text-sm">
            소주 {record.soju}병
          </span>
        )}

        {record.beer > 0 && (
          <span className="rounded-full bg-neutral-100 px-3 py-1.5 text-sm">
            맥주 {record.beer}병
          </span>
        )}
      </div>

      <div className="mt-5 border-t border-neutral-100 pt-4">
        <p className="text-xs font-medium text-neutral-400">
          1인 평균 음주량
        </p>

        <p className="mt-1 text-xl font-bold text-neutral-950">
          소주 환산 {sojuEquivalent.toFixed(2)}병
        </p>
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
        onClick={onMinus}
        className="h-11 w-11 rounded-xl bg-white text-xl"
      >
        −
      </button>

      <span className="text-lg font-semibold">
        {value}{unit}
      </span>

      <button
        onClick={onPlus}
        className="h-11 w-11 rounded-xl bg-white text-xl"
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
    <div className="flex items-center rounded-2xl bg-neutral-100 p-3">
      <span className="flex-1 font-semibold">
        {name}
      </span>

      <button
        onClick={onMinus}
        className="h-10 w-10 rounded-xl bg-white text-lg"
      >
        −
      </button>

      <span className="w-20 text-center font-semibold">
        {value}병
      </span>

      <button
        onClick={onPlus}
        className="h-10 w-10 rounded-xl bg-white text-lg"
      >
        +
      </button>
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

  const monthlyTrend = Array.from({ length: 6 }, (_, index) => {
  const targetDate = new Date(
    currentYear,
    today.getMonth() - (5 - index),
    1,
  )

  const year = targetDate.getFullYear()
  const month = targetDate.getMonth() + 1

  const monthKey =
    `${year}-${String(month).padStart(2, '0')}`

  const targetRecords = records.filter((record) =>
    record.date.startsWith(monthKey),
  )

  const amount = targetRecords.reduce((sum, record) => {
    return (
      sum +
      calculateSojuEquivalent(
        record.soju,
        record.beer,
        record.headCount,
      )
    )
  }, 0)

  return {
    key: monthKey,
    label: `${month}월`,
    amount,
    count: targetRecords.length,
  }
})

const maxMonthlyAmount = Math.max(
  ...monthlyTrend.map((item) => item.amount),
  1,
)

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
      <p className="text-sm font-medium text-neutral-400">
        먹고죽자
      </p>

      <h1 className="mt-2 text-3xl font-bold tracking-tight text-neutral-950">
        MY
      </h1>

      <p className="mt-2 text-sm text-neutral-500">
        내 음주 기록을 확인합니다.
      </p>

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

      <div className="mt-3 rounded-3xl bg-neutral-950 p-6 text-white">
        <p className="text-sm text-neutral-400">
          이번 달 총 음주량
        </p>

        <p className="mt-2 text-4xl font-bold tracking-tight">
          {totalAmount.toFixed(2)}
          <span className="ml-1 text-base font-medium text-neutral-400">
            병
          </span>
        </p>

        <p className="mt-2 text-sm text-neutral-400">
          소주 환산 기준
        </p>
      </div>

      <div className="mt-10">
        <div className="flex items-end justify-between">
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
              className="text-sm font-semibold text-neutral-500"
            >
              수정
            </button>
          )}
        </div>

        {isEditingTolerance || myTolerance === null ? (
          <div className="mt-4 rounded-3xl bg-neutral-100 p-5">
            <label className="text-sm font-semibold text-neutral-700">
              내가 생각하는 소주 주량
            </label>

            <div className="mt-3 flex items-center gap-3">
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
                className="min-w-0 flex-1 rounded-2xl bg-white px-4 py-3 text-lg font-semibold outline-none"
              />

              <span className="font-semibold text-neutral-700">
                병
              </span>
            </div>

            <div className="mt-4 flex gap-2">
              <button
                onClick={saveTolerance}
                className="flex-1 rounded-2xl bg-neutral-950 py-3.5 font-semibold text-white"
              >
                저장
              </button>

              {myTolerance !== null && (
                <button
                  onClick={() => {
                    setToleranceInput(String(myTolerance))
                    setIsEditingTolerance(false)
                  }}
                  className="flex-1 rounded-2xl bg-white py-3.5 font-semibold text-neutral-600"
                >
                  취소
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="mt-4 rounded-3xl bg-neutral-100 p-6">
            <p className="text-sm text-neutral-500">
              내가 설정한 주량
            </p>

            <p className="mt-2 text-3xl font-bold tracking-tight text-neutral-950">
              {myTolerance.toFixed(1)}
              <span className="ml-1 text-base font-medium text-neutral-500">
                병
              </span>
            </p>

            <p className="mt-1 text-sm text-neutral-400">
              소주 기준
            </p>
          </div>
        )}
      </div>

      {myTolerance !== null && monthlyRecords.length > 0 && (
        <div className="mt-10">
          <h2 className="text-xl font-bold text-neutral-950">
            주량 비교
          </h2>
          <div className="mt-8">
  <div className="flex items-end justify-between">
    <h2 className="text-xl font-bold text-neutral-950">
      음주 상태
    </h2>

    <span className="text-xs text-neutral-400">
      최근 30일
    </span>
  </div>

  <div className="mt-4 rounded-3xl bg-neutral-950 p-6 text-white">
    <p className="text-sm font-medium text-neutral-400">
      Lv.{drinkingStatus.level}
    </p>

    <p className="mt-1 text-2xl font-bold">
      {drinkingStatus.name}
    </p>

    <div className="mt-5 grid grid-cols-7 gap-1">
      {DRINKING_LEVELS.map((_, index) => (
        <div
          key={index}
          className={`h-1.5 rounded-full ${
            index <= drinkingStatus.level
              ? 'bg-white'
              : 'bg-neutral-700'
          }`}
        />
      ))}
    </div>

    <p className="mt-5 text-sm text-neutral-400">
      최근 30일{' '}
      <span className="font-semibold text-white">
        {drinkingStatus.totalAmount.toFixed(2)}병
      </span>
      {' · '}
      음주{' '}
      <span className="font-semibold text-white">
        {drinkingStatus.drinkingDays}일
      </span>
      {' · '}
      1.3병 이상{' '}
      <span className="font-semibold text-white">
        {drinkingStatus.bingeCount}회
      </span>
    </p>
  </div>

  <p className="mt-2 text-xs leading-5 text-neutral-400">
    기록된 음주량과 빈도를 기반으로 한 자체 지표이며 의료 진단이 아닙니다.
  </p>
</div>

          <div className="mt-4 overflow-hidden rounded-3xl border border-neutral-200">
            <ComparisonRow
              label="내 주량"
              value={`${myTolerance.toFixed(2)}병`}
            />

            <ComparisonRow
              label="이번 달 평균"
              value={`${averageAmount.toFixed(2)}병`}
            />

            <ComparisonRow
              label="이번 달 최대"
              value={`${maxAmount.toFixed(2)}병`}
              last
            />
          </div>
          <div className="mt-8">
  <div className="flex items-center justify-between">
    <h2 className="text-xl font-bold text-neutral-950">
      음주 상태
    </h2>

    <span className="text-xs text-neutral-400">
      이번 달 기준
    </span>
  </div>

  <div className="mt-4 rounded-3xl border border-neutral-200 p-5">
    {monthlyRecords.length === 0 ? (
      <>
        <p className="text-lg font-bold text-neutral-950">
          기록 없음
        </p>

        <p className="mt-2 text-sm leading-6 text-neutral-500">
          이번 달 술자리 기록이 아직 없습니다.
        </p>
      </>
    ) : (
      <>
        <p className="text-lg font-bold text-neutral-950">
          기록 확인 중
        </p>

        <p className="mt-2 text-sm leading-6 text-neutral-500">
          이번 달 {monthlyRecords.length}회의 술자리가 기록되어 있습니다.
        </p>

        <div className="mt-4 flex items-center justify-between rounded-2xl bg-neutral-100 px-4 py-3">
          <span className="text-sm text-neutral-500">
            1회 평균
          </span>

          <span className="font-bold text-neutral-950">
            {averageAmount.toFixed(2)}병
          </span>
        </div>
      </>
    )}
  </div>

  <p className="mt-3 text-xs leading-5 text-neutral-400">
    음주 상태는 향후 객관적인 기준을 적용해 안내할 예정입니다.
  </p>
</div>
        </div>
        
      )}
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
      className={`flex-1 py-5 text-sm font-semibold ${
        active ? 'text-neutral-950' : 'text-neutral-400'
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

function ComparisonRow({
  label,
  value,
  last = false,
}: {
  label: string
  value: string
  last?: boolean
}) {
  return (
    <div
      className={`flex items-center justify-between px-5 py-4 ${
        last ? '' : 'border-b border-neutral-200'
      }`}
    >
      <span className="text-sm text-neutral-500">
        {label}
      </span>

      <span className="font-bold text-neutral-950">
        {value}
      </span>
    </div>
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