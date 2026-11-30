
import { useEffect, useState } from 'react'
import './App.css'

type Task = {
  id: number
  name: string
  subject: string
  completedAt: string | null
  type: string
  dueDate: string
  dueTime: string
  priority: string
  status: string
  memo: string
  subtasks: string[]
  studySeconds: number
  breakSeconds: number
  studyRecords: {
    date: string
    studySeconds: number
    breakSeconds: number
  }[]
}

type SavedTimer = {
  
  timerTaskId: number | null
  timerMode: 'study' | 'break' | null
  timerStartedAt: number | null
}

// 読み込みに失敗したデータをバックアップする
function backupInvalidData(key: string, saved: string) {
  try {
    const backupKey = `${key}-backup`

    // すでにバックアップがある場合は上書きしない
    if (localStorage.getItem(backupKey) === null) {
      localStorage.setItem(backupKey, saved)
    }
  } catch {
    // バックアップできない場合もアプリの起動は続ける
  }
}

// 課題・ゴミ箱のデータを読み込む
function loadTasks(key: string): Task[] {
  try {
    const saved = localStorage.getItem(key)
    if (!saved) return []

    const parsed: unknown = JSON.parse(saved)

    if (!Array.isArray(parsed)) {
      backupInvalidData(key, saved)
      return []
    }

    const isValid = parsed.every((item) => {
      if (
        item === null ||
        typeof item !== 'object' ||
        typeof item.id !== 'number' ||
        typeof item.name !== 'string'
      ) {
        return false
      }

      const task = item as Partial<Task>

      if (
        task.subtasks !== undefined &&
        (!Array.isArray(task.subtasks) ||
          !task.subtasks.every((value) => typeof value === 'string'))
      ) {
        return false
      }

      if (
        task.studyRecords !== undefined &&
        (!Array.isArray(task.studyRecords) ||
          !task.studyRecords.every(
            (record) =>
              record &&
              typeof record.date === 'string' &&
              typeof record.studySeconds === 'number' &&
              typeof record.breakSeconds === 'number'
          ))
      ) {
        return false
      }

      return true
    })

    if (!isValid) {
      backupInvalidData(key, saved)
      return []
    }

    return parsed.map((item) => {
      const task = item as Partial<Task> & {
        id: number
        name: string
      }

      return {
        id: task.id,
        name: task.name,
        subject: typeof task.subject === 'string' ? task.subject : '',
        completedAt:
          typeof task.completedAt === 'string'
            ? task.completedAt
            : null,
        type: typeof task.type === 'string' ? task.type : '',
        dueDate: typeof task.dueDate === 'string' ? task.dueDate : '',
        dueTime: typeof task.dueTime === 'string' ? task.dueTime : '',
        priority: typeof task.priority === 'string' ? task.priority : '中',
        status: typeof task.status === 'string' ? task.status : '未着手',
        memo: typeof task.memo === 'string' ? task.memo : '',
        subtasks: Array.isArray(task.subtasks) ? task.subtasks : [],
        studySeconds:
          typeof task.studySeconds === 'number' ? task.studySeconds : 0,
        breakSeconds:
          typeof task.breakSeconds === 'number' ? task.breakSeconds : 0,
        studyRecords: Array.isArray(task.studyRecords)
          ? task.studyRecords
          : [],
      }
    })
   } catch (error) {
    try {
      const saved = localStorage.getItem(key)

      if (saved !== null) {
        backupInvalidData(key, saved)
      }
    } catch (backupError) {
      console.error('課題データのバックアップに失敗しました。', backupError)
    }

    console.error('課題データの読み込みに失敗しました。', error)
    return []
  }
}

// 科目データを読み込む
function loadSubjects(): string[] {
  try {
    const saved = localStorage.getItem('study-log-subjects')
    if (!saved) return []

    const parsed: unknown = JSON.parse(saved)

    if (
      !Array.isArray(parsed) ||
      !parsed.every((item) => typeof item === 'string')
    ) {
      backupInvalidData('study-log-subjects', saved)
      return []
    }

    return parsed
    } catch (error) {
    try {
      const saved = localStorage.getItem('study-log-subjects')

      if (saved !== null) {
        backupInvalidData('study-log-subjects', saved)
      }
    } catch (backupError) {
      console.error('科目データのバックアップに失敗しました。', backupError)
    }

    console.error('科目データの読み込みに失敗しました。', error)
    return []
  }
}


function getSavedTimer(): SavedTimer {
  const initial: SavedTimer = {
    timerTaskId: null,
    timerMode: null,
    timerStartedAt: null,
  }

  try {
    const saved = localStorage.getItem('study-log-timer')
    if (!saved) return initial

    const parsed: unknown = JSON.parse(saved)

    if (parsed === null || typeof parsed !== 'object') {
      backupInvalidData('study-log-timer', saved)
      return initial
    }

    const timer = parsed as Partial<SavedTimer>

    const isInactive =
      timer.timerTaskId === null &&
      timer.timerMode === null &&
      timer.timerStartedAt === null

    const isActive =
      typeof timer.timerTaskId === 'number' &&
      (timer.timerMode === 'study' || timer.timerMode === 'break') &&
      typeof timer.timerStartedAt === 'number' &&
      Number.isFinite(timer.timerStartedAt)

    if (!isInactive && !isActive) {
      backupInvalidData('study-log-timer', saved)
      return initial
    }

    return {
      timerTaskId: timer.timerTaskId as number | null,
      timerMode: timer.timerMode as 'study' | 'break' | null,
      timerStartedAt: timer.timerStartedAt as number | null,
    }
  } catch (error) {
    try {
      const saved = localStorage.getItem('study-log-timer')

      if (saved !== null) {
        backupInvalidData('study-log-timer', saved)
      }
    } catch (backupError) {
      console.error('タイマーのバックアップに失敗しました。', backupError)
    }

    console.error('タイマーの読み込みに失敗しました。', error)
    return initial
  }
}
const initialSavedTimer = getSavedTimer()

// 完全削除済み課題のIDを端末に保存する
function loadDeletedTaskIds(): number[] {
  try {
    const saved = localStorage.getItem('study-log-deleted-ids')
    if (!saved) return []

    const parsed: unknown = JSON.parse(saved)
    if (
      !Array.isArray(parsed) ||
      !parsed.every((id) => typeof id === 'number' && Number.isFinite(id))
    ) {
      backupInvalidData('study-log-deleted-ids', saved)
      return []
    }

    return parsed
  } catch (error) {
    console.error('削除済み課題の読み込みに失敗しました。', error)
    return []
  }
}

function App() {
  const STUDY_API_URL = 'https://mdw.istlab.info/26/a__a/study_api.php'

  // 今回すでに完全削除された「ｗ」を移行時に復活させない
  const migrationDeletedTaskIds = [1796011416039]
  const [deletedTaskIds, setDeletedTaskIds] = useState<number[]>(() =>
    Array.from(new Set([...loadDeletedTaskIds(), ...migrationDeletedTaskIds]))
  )

   const [hasLocalData] = useState(() =>
    loadTasks('study-log-tasks').length > 0 ||
    loadTasks('study-log-trash').length > 0 ||
    loadSubjects().length > 0 ||
    loadDeletedTaskIds().length > 0 ||
    migrationDeletedTaskIds.length > 0 ||
    (
      initialSavedTimer.timerTaskId !== null &&
      initialSavedTimer.timerMode !== null &&
      initialSavedTimer.timerStartedAt !== null
    )
  )

  const [cloudReady, setCloudReady] = useState(false)

  async function saveRemoteData(key: string, value: unknown) {
    const response = await fetch(STUDY_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ key, value }),
    })

    const result = await response.json()

    if (!response.ok || !result.success) {
      throw new Error(result.message || 'サーバーへの保存に失敗しました。')
    }
  }

  const [page, setPage] = useState('ホーム')
  const [tasks, setTasks] = useState<Task[]>(() => loadTasks('study-log-tasks'))
  const [trash, setTrash] = useState<Task[]>(() => loadTasks('study-log-trash'))
  const [subjects, setSubjects] = useState<string[]>(() => loadSubjects())

  const [subjectInput, setSubjectInput] = useState('')
  const [isAdding, setIsAdding] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [selectedTaskId, setSelectedTaskId] = useState<number | null>(null)
  const [otherOpen, setOtherOpen] = useState(false)
  const [isTypeMenuOpen, setIsTypeMenuOpen] = useState(false)
  const [recordPeriod, setRecordPeriod] = useState('日')
  const [sortOrder, setSortOrder] = useState('期限')
  const [settingPage, setSettingPage] = useState('一般')

  const [timerTaskId, setTimerTaskId] = useState<number | null>(
    () => initialSavedTimer.timerTaskId
  )

  const [timerMode, setTimerMode] = useState<'study' | 'break' | null>(
    () => initialSavedTimer.timerMode
  )

  const [timerStartedAt, setTimerStartedAt] = useState<number | null>(
    () => initialSavedTimer.timerStartedAt
  )

  const [timerSeconds, setTimerSeconds] = useState(() => {
    if (
      initialSavedTimer.timerMode === null ||
      initialSavedTimer.timerStartedAt === null ||
      initialSavedTimer.timerTaskId === null
    ) {
      return 0
    }

    return Math.max(
      0,
      Math.floor((Date.now() - initialSavedTimer.timerStartedAt) / 1000)
    )
  })

  // 最初にサーバーのデータを読み込む
 
  useEffect(() => {
    async function syncInitialData() {
      try {
        const response = await fetch(STUDY_API_URL)
        const result = await response.json()

        if (!response.ok || !result.success || !result.data) {
          throw new Error('サーバーからデータを読み込めませんでした。')
        }

        const remote = result.data as Record<string, unknown>

        const remoteTasks = remote['study-log-tasks']

        const isTestData =
          Array.isArray(remoteTasks) &&
          remoteTasks.length === 1 &&
          remoteTasks[0]?.id === 999999 &&
          remoteTasks[0]?.name === 'APIテスト'

        const remoteTimer =
          remote['study-log-timer'] as Partial<SavedTimer> | null

        const remoteTaskList =
          Array.isArray(remoteTasks) && !isTestData
            ? remoteTasks as Task[]
            : []

        const remoteTrashList =
          Array.isArray(remote['study-log-trash'])
            ? remote['study-log-trash'] as Task[]
            : []

        const remoteSubjectList =
          Array.isArray(remote['study-log-subjects']) &&
          remote['study-log-subjects'].every(
            (item) => typeof item === 'string'
          )
            ? remote['study-log-subjects'] as string[]
            : []

        const remoteDeletedTaskIds =
          Array.isArray(remote['study-log-deleted-ids']) &&
          remote['study-log-deleted-ids'].every(
            (id) => typeof id === 'number' && Number.isFinite(id)
          )
            ? remote['study-log-deleted-ids'] as number[]
            : []

        const remoteTimerIsActive =
          remoteTimer !== null &&
          remoteTimer !== undefined &&
          remoteTimer.timerTaskId !== null &&
          remoteTimer.timerTaskId !== undefined &&
          remoteTimer.timerMode !== null &&
          remoteTimer.timerMode !== undefined &&
          typeof remoteTimer.timerStartedAt === 'number'

        const hasRealRemoteData =
          remoteTaskList.length > 0 ||
          remoteTrashList.length > 0 ||
          remoteSubjectList.length > 0 ||
          remoteDeletedTaskIds.length > 0 ||
          remoteTimerIsActive

        const localTimer: SavedTimer = {
          timerTaskId,
          timerMode,
          timerStartedAt,
        }

        const localTimerIsActive =
          timerTaskId !== null &&
          timerMode !== null &&
          timerStartedAt !== null

        if (hasRealRemoteData) {
          const mergedDeletedTaskIds = Array.from(
            new Set([...remoteDeletedTaskIds, ...deletedTaskIds])
          )
          const deletedIdSet = new Set(mergedDeletedTaskIds)

          // 同じIDの課題はサーバー側を優先して統合する
          function mergeTasks(
            remoteItems: Task[],
            localItems: Task[]
          ): Task[] {
            const merged = new Map<number, Task>()

            remoteItems.forEach((task) => {
              merged.set(task.id, task)
            })

            localItems.forEach((task) => {
              if (!merged.has(task.id)) {
                merged.set(task.id, task)
              }
            })

            return Array.from(merged.values())
          }

          const mergedTrash = mergeTasks(remoteTrashList, trash)
            .filter((task) => !deletedIdSet.has(task.id))
          const trashIdSet = new Set(mergedTrash.map((task) => task.id))
          const mergedTasks = mergeTasks(remoteTaskList, tasks)
            .filter((task) =>
              !deletedIdSet.has(task.id) && !trashIdSet.has(task.id)
            )
          const mergedSubjects = Array.from(
            new Set([...remoteSubjectList, ...subjects])
          )

          const mergedTimer: SavedTimer =
            remoteTimerIsActive
              ? {
                  timerTaskId: remoteTimer!.timerTaskId!,
                  timerMode: remoteTimer!.timerMode!,
                  timerStartedAt: remoteTimer!.timerStartedAt!,
                }
              : localTimerIsActive
                ? localTimer
                : {
                    timerTaskId: null,
                    timerMode: null,
                    timerStartedAt: null,
                  }

          // 統合したデータを端末にも保存
          localStorage.setItem(
            'study-log-tasks',
            JSON.stringify(mergedTasks)
          )
          localStorage.setItem(
            'study-log-trash',
            JSON.stringify(mergedTrash)
          )
          localStorage.setItem(
            'study-log-subjects',
            JSON.stringify(mergedSubjects)
          )
          localStorage.setItem(
            'study-log-timer',
            JSON.stringify(mergedTimer)
          )
          localStorage.setItem(
            'study-log-deleted-ids',
            JSON.stringify(mergedDeletedTaskIds)
          )

          setTasks(mergedTasks)
          setTrash(mergedTrash)
          setSubjects(mergedSubjects)
          setDeletedTaskIds(mergedDeletedTaskIds)

          setTimerTaskId(mergedTimer.timerTaskId)
          setTimerMode(mergedTimer.timerMode)
          setTimerStartedAt(mergedTimer.timerStartedAt)

          if (
            mergedTimer.timerTaskId !== null &&
            mergedTimer.timerStartedAt !== null
          ) {
            setTimerSeconds(
              Math.max(
                0,
                Math.floor(
                  (Date.now() - mergedTimer.timerStartedAt) / 1000
                )
              )
            )
          } else {
            setTimerSeconds(0)
          }

          // 統合したデータをサーバーにも保存
          await Promise.all([
            saveRemoteData('study-log-tasks', mergedTasks),
            saveRemoteData('study-log-trash', mergedTrash),
            saveRemoteData('study-log-subjects', mergedSubjects),
            saveRemoteData('study-log-timer', mergedTimer),
            saveRemoteData('study-log-deleted-ids', mergedDeletedTaskIds),
          ])
        } else if (hasLocalData) {
          // サーバーにデータがなければ端末のデータを送る
          await Promise.all([
            saveRemoteData('study-log-tasks', tasks),
            saveRemoteData('study-log-trash', trash),
            saveRemoteData('study-log-subjects', subjects),
            saveRemoteData('study-log-timer', localTimer),
            saveRemoteData('study-log-deleted-ids', deletedTaskIds),
          ])
        }

        // 初回同期が正常に完了した場合だけ保存を許可
        setCloudReady(true)
      } catch (error) {
        console.error('初回同期に失敗しました。', error)
      }
    }

    syncInitialData()
  }, [])


  // タイマーのカウント
  useEffect(() => {
    if (timerMode === null || timerTaskId === null) return

    const interval = setInterval(() => {
      setTimerSeconds((prev) => prev + 1)
    }, 1000)

    return () => clearInterval(interval)
  }, [timerMode, timerTaskId])

  // タイマーを保存
  useEffect(() => {
    if (!cloudReady) return

    const timerData = {
      timerTaskId,
      timerMode,
      timerStartedAt,
    }

    try {
      if (
        timerTaskId === null ||
        timerMode === null ||
        timerStartedAt === null
      ) {
        localStorage.removeItem('study-log-timer')
      } else {
        localStorage.setItem(
          'study-log-timer',
          JSON.stringify(timerData)
        )
      }
    } catch (error) {
      console.error('タイマーの保存に失敗しました。', error)
    }

    saveRemoteData('study-log-timer', timerData).catch((error) => {
      console.error('タイマーのサーバー保存に失敗しました。', error)
    })
  }, [timerTaskId, timerMode, timerStartedAt, cloudReady])

  // 課題を保存
  useEffect(() => {
    if (!cloudReady) return

    try {
      localStorage.setItem('study-log-tasks', JSON.stringify(tasks))
    } catch (error) {
      console.error('課題データの保存に失敗しました。', error)
    }

    saveRemoteData('study-log-tasks', tasks).catch((error) => {
      console.error('課題のサーバー保存に失敗しました。', error)
    })
  }, [tasks, cloudReady])

  // ゴミ箱を保存
  useEffect(() => {
    if (!cloudReady) return

    try {
      localStorage.setItem('study-log-trash', JSON.stringify(trash))
    } catch (error) {
      console.error('ゴミ箱データの保存に失敗しました。', error)
    }

    saveRemoteData('study-log-trash', trash).catch((error) => {
      console.error('ゴミ箱のサーバー保存に失敗しました。', error)
    })
  }, [trash, cloudReady])

  // 科目を保存
  useEffect(() => {
    if (!cloudReady) return

    try {
      localStorage.setItem('study-log-subjects', JSON.stringify(subjects))
    } catch (error) {
      console.error('科目データの保存に失敗しました。', error)
    }

    saveRemoteData('study-log-subjects', subjects).catch((error) => {
      console.error('科目のサーバー保存に失敗しました。', error)
    })
  }, [subjects, cloudReady])

  // 削除記録を端末とサーバーに保存
  useEffect(() => {
    if (!cloudReady) return

    try {
      localStorage.setItem(
        'study-log-deleted-ids',
        JSON.stringify(deletedTaskIds)
      )
    } catch (error) {
      console.error('削除済み課題の保存に失敗しました。', error)
    }

    saveRemoteData('study-log-deleted-ids', deletedTaskIds).catch((error) => {
      console.error('削除記録のサーバー保存に失敗しました。', error)
    })
  }, [deletedTaskIds, cloudReady])

  const [name, setName] = useState('')
  const [subject, setSubject] = useState('')
  const [type, setType] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [dueTime, setDueTime] = useState('')
  const [priority, setPriority] = useState('中')
  const [status, setStatus] = useState('未着手')
  const [memo, setMemo] = useState('')
  const [subtasks, setSubtasks] = useState<string[]>([])
  const [subtaskInput, setSubtaskInput] = useState('')

  const today = new Date().toLocaleDateString('ja-JP', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    weekday: 'long',
  })

  const selectedTask = tasks.find((task) => task.id === selectedTaskId)

  function resetForm() {
    setName('')
    setIsTypeMenuOpen(false)
    setSubject('')
    setType('')
    setDueDate('')
    setDueTime('')
    setPriority('中')
    setStatus('未着手')
    setMemo('')
    setSubtasks([])
    setSubtaskInput('')
  }

  function startEditing(task: Task) {
    setName(task.name)
    setSubject(task.subject)
    setType(task.type)
    setDueDate(task.dueDate)
    setDueTime(task.dueTime)
    setPriority(task.priority)
    setStatus(task.status)
    setMemo(task.memo)
    setSubtasks([...task.subtasks])
    setSubtaskInput('')
    setIsEditing(true)
  }

  function saveTask() {
    if (!name.trim() || !subject) {
      alert('課題名と科目を入力してください。')
      return
    }

    if (isEditing && selectedTaskId !== null) {
      setTasks(tasks.map((task) =>
        task.id === selectedTaskId
          ? {
              ...task,
              name: name.trim(),
              subject,
              type,
              dueDate,
              dueTime,
              priority,
              status,
              completedAt:
  status === '完了'
    ? task.completedAt ?? getDateKey(new Date())
    : null,
              memo,
              subtasks,
            }
          : task
      ))
      setIsEditing(false)
      return
    }

    const newTask: Task = {
      id: Date.now(),
      name: name.trim(),
      subject,
      type,
      dueDate,
      dueTime,
      priority,
      status,
      completedAt: status === '完了' ? getDateKey(new Date()) : null,
      memo,
      subtasks,
      studySeconds: 0,
      breakSeconds: 0,
      studyRecords: [],
    }

    setTasks([...tasks, newTask])
    resetForm()
    setIsAdding(false)
    setPage(status === '完了' ? 'やったこと' : 'やること')
  }

  function addSubtask() {
    if (!subtaskInput.trim()) return
    setSubtasks([...subtasks, subtaskInput.trim()])
    setSubtaskInput('')
  }

  function addSubject() {
    const value = subjectInput.trim()
    if (!value) return

    if (subjects.includes(value)) {
      alert('この科目はすでに登録されています。')
      return
    }

    setSubjects([...subjects, value])
    setSubjectInput('')
  }

  function deleteSubject(item: string) {
    if (!window.confirm(`「${item}」を削除しますか？`)) return

    if (tasks.some((task) => task.subject === item && task.status !== '完了')) {
      alert('未完了の課題に使用されている科目は削除できません。')
      return
    }

    setSubjects(subjects.filter((subject) => subject !== item))
  }

  function deleteTask(id: number) {
  const target = tasks.find((task) => task.id === id)
  if (!target) return
  if (!window.confirm('この課題をゴミ箱に移動しますか？')) return

  let trashTask = { ...target }

  // この課題のタイマーが動いている場合、経過時間を記録する
  if (
    timerTaskId === id &&
    timerMode !== null &&
    timerStartedAt !== null
  ) {
    const segments = getTimerSegments(timerStartedAt, Date.now())

    segments.forEach((segment) => {
      trashTask.studyRecords = [
        ...trashTask.studyRecords,
      ]

      const existing = trashTask.studyRecords.find(
        (record) => record.date === segment.date
      )

      if (existing) {
        if (timerMode === 'study') {
          existing.studySeconds += segment.seconds
        } else {
          existing.breakSeconds += segment.seconds
        }
      } else {
        trashTask.studyRecords.push({
          date: segment.date,
          studySeconds: timerMode === 'study' ? segment.seconds : 0,
          breakSeconds: timerMode === 'break' ? segment.seconds : 0,
        })
      }

      if (timerMode === 'study') {
        trashTask.studySeconds += segment.seconds
      } else {
        trashTask.breakSeconds += segment.seconds
      }
    })

    setTimerTaskId(null)
    setTimerMode(null)
    setTimerStartedAt(null)
    setTimerSeconds(0)
  }

  setTrash([...trash, trashTask])
  setTasks(tasks.filter((task) => task.id !== id))
  setSelectedTaskId(null)
  setIsEditing(false)
  setPage(target.status === '完了' ? 'やったこと' : 'やること')
}

  function restoreTask(id: number) {
    const target = trash.find((task) => task.id === id)
    if (!target) return

    setTasks([...tasks, target])
    setTrash(trash.filter((task) => task.id !== id))
    setDeletedTaskIds(deletedTaskIds.filter((deletedId) => deletedId !== id))
  }

  function permanentlyDeleteTask(id: number) {
    if (!window.confirm('この課題を完全に削除しますか？')) return
    setTrash(trash.filter((task) => task.id !== id))
    setDeletedTaskIds(Array.from(new Set([...deletedTaskIds, id])))
  }

  function changeStatus(id: number, newStatus: string) {
  setTasks(tasks.map((task) =>
    task.id === id
      ? {
          ...task,
          status: newStatus,
          completedAt:
            newStatus === '完了'
              ? task.completedAt ?? getDateKey(new Date())
              : null,
        }
      : task
  ))
}
    // タイマーを開始する
  function startTimer(taskId: number) {
  setTimerTaskId(taskId)
  setTimerMode('study')
  setTimerSeconds(0)
  setTimerStartedAt(Date.now())
}
  // 日付ごとに計測時間を分割する
  function getTimerSegments(startAt: number, endAt: number) {
    const segments: { date: string; seconds: number }[] = []
    let current = startAt

    while (current < endAt) {
      const date = new Date(current)

      const nextMidnight = new Date(
        date.getFullYear(),
        date.getMonth(),
        date.getDate() + 1
      ).getTime()

      const segmentEnd = Math.min(endAt, nextMidnight)
      const seconds = Math.floor((segmentEnd - current) / 1000)

      if (seconds > 0) {
        const dateString = [
          date.getFullYear(),
          String(date.getMonth() + 1).padStart(2, '0'),
          String(date.getDate()).padStart(2, '0'),
        ].join('-')

        segments.push({
          date: dateString,
          seconds,
        })
      }

      current = segmentEnd
    }

    return segments
  }

  // タイマーの記録を保存する
  function saveTimerRecord(endAt: number) {
    if (
      timerTaskId === null ||
      timerMode === null ||
      timerStartedAt === null
    ) return

    const segments = getTimerSegments(timerStartedAt, endAt)

    const totalSeconds = segments.reduce(
      (sum, segment) => sum + segment.seconds,
      0
    )

    setTasks((prevTasks) =>
      prevTasks.map((task) => {
        if (task.id !== timerTaskId) return task

        const records = [...task.studyRecords]

        segments.forEach(({ date, seconds }) => {
          const index = records.findIndex(
            (record) => record.date === date
          )

          if (index >= 0) {
            records[index] = {
              ...records[index],
              studySeconds:
                records[index].studySeconds +
                (timerMode === 'study' ? seconds : 0),
              breakSeconds:
                records[index].breakSeconds +
                (timerMode === 'break' ? seconds : 0),
            }
          } else {
            records.push({
              date,
              studySeconds: timerMode === 'study' ? seconds : 0,
              breakSeconds: timerMode === 'break' ? seconds : 0,
            })
          }
        })

        return {
          ...task,
          studySeconds:
            task.studySeconds +
            (timerMode === 'study' ? totalSeconds : 0),
          breakSeconds:
            task.breakSeconds +
            (timerMode === 'break' ? totalSeconds : 0),
          studyRecords: records,
        }
      })
    )
  }

  // 勉強と休憩を切り替える
  function toggleTimerMode() {
    if (
      timerTaskId === null ||
      timerMode === null ||
      timerStartedAt === null
    ) return

    const now = Date.now()
    saveTimerRecord(now)

    setTimerSeconds(0)
    setTimerStartedAt(now)
    setTimerMode(timerMode === 'study' ? 'break' : 'study')
  }

  // タイマーを終了する
  function stopTimer() {
    if (
      timerTaskId === null ||
      timerMode === null ||
      timerStartedAt === null
    ) return

    saveTimerRecord(Date.now())

    setTimerTaskId(null)
    setTimerMode(null)
    setTimerSeconds(0)
    setTimerStartedAt(null)
  }

  function navigate(nextPage: string) {
    setPage(nextPage)
    setIsTypeMenuOpen(false)
    setIsAdding(false)
    setIsEditing(false)
    setSelectedTaskId(null)
    setOtherOpen(false)
  }

  const unfinished = tasks.filter((task) => task.status !== '完了')
  // 課題の並び替え
const sortedUnfinished = [...tasks]
  .filter((task) => task.status !== '完了')
  .sort((a, b) => {
    if (sortOrder === '期限') {
      // 期限なしは一番下
      if (!a.dueDate && !b.dueDate) return 0
      if (!a.dueDate) return 1
      if (!b.dueDate) return -1

      const dateA = `${a.dueDate} ${a.dueTime || '23:59'}`
      const dateB = `${b.dueDate} ${b.dueTime || '23:59'}`
      return dateA.localeCompare(dateB)
    }

    if (sortOrder === '優先度') {
      const priorityOrder: { [key: string]: number } = {
        高: 1,
        中: 2,
        低: 3,
      }

      return priorityOrder[a.priority] - priorityOrder[b.priority]
    }

    if (sortOrder === '登録順') {
      return b.id - a.id
    }

    return 0
  })
  const completed = tasks
  .filter((task) => task.status === '完了')
  .sort((a, b) =>
    (b.completedAt ?? '').localeCompare(a.completedAt ?? '')
  )
  const notStarted = tasks.filter((task) => task.status === '未着手')
  const inProgress = tasks.filter((task) => task.status === '進行中')
  const highPriority = unfinished.filter((task) => task.priority === '高')
    // 今日の日付を取得する
  const todayDateKey = [
    new Date().getFullYear(),
    String(new Date().getMonth() + 1).padStart(2, '0'),
    String(new Date().getDate()).padStart(2, '0'),
  ].join('-')
  // 期限別の課題を分類する
function getDateAfter(days: number) {
  const date = new Date()
  date.setHours(0, 0, 0, 0)
  date.setDate(date.getDate() + days)

  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-')
}

// 今日・明日・3日以内・1週間以内
const todayTasks = unfinished.filter(
  (task) => task.dueDate === todayDateKey
)

const tomorrowTasks = unfinished.filter(
  (task) => task.dueDate === getDateAfter(1)
)

const threeDaysTasks = unfinished.filter(
  (task) =>
    task.dueDate > getDateAfter(1) &&
    task.dueDate <= getDateAfter(3)
)

const weekTasks = unfinished.filter(
  (task) =>
    task.dueDate > getDateAfter(3) &&
    task.dueDate <= getDateAfter(7)
)

  // 今日の勉強時間
  const todayStudySeconds = tasks.reduce(
    (total, task) =>
      total +
      (task.studyRecords ?? [])
        .filter((record) => record.date === todayDateKey)
        .reduce((sum, record) => sum + record.studySeconds, 0),
    0
  )

  // 今日の休憩時間
  const todayBreakSeconds = tasks.reduce(
    (total, task) =>
      total +
      (task.studyRecords ?? [])
        .filter((record) => record.date === todayDateKey)
        .reduce((sum, record) => sum + record.breakSeconds, 0),
    0
  )

  // 秒数を時間と分に変換する
  function formatDuration(seconds: number) {
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)

    return `${hours}時間${String(minutes).padStart(2, '0')}分`
  }
    // 日付を YYYY-MM-DD 形式にする
  function getDateKey(date: Date) {
    return [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, '0'),
      String(date.getDate()).padStart(2, '0'),
    ].join('-')
  }

  // すべての学習記録をまとめる
  const allStudyRecords = tasks.flatMap((task) =>
    (task.studyRecords ?? []).map((record) => ({
      ...record,
      subject: task.subject,
    }))
  )

  // 選択中の期間の開始日を取得する
  const periodStart = new Date()
  periodStart.setHours(0, 0, 0, 0)

  if (recordPeriod === '週') {
    periodStart.setDate(
      periodStart.getDate() - ((periodStart.getDay() + 6) % 7)
    )
  } else if (recordPeriod === '月') {
    periodStart.setDate(1)
  }

  // 選択中の期間の終了日を取得する
  const periodEnd = new Date(periodStart)

  if (recordPeriod === '日') {
    periodEnd.setDate(periodEnd.getDate() + 1)
  } else if (recordPeriod === '週') {
    periodEnd.setDate(periodEnd.getDate() + 7)
  } else {
    periodEnd.setMonth(periodEnd.getMonth() + 1)
  }

  const periodStartKey = getDateKey(periodStart)
  const periodEndKey = getDateKey(periodEnd)

  // 選択中の期間の記録
  const periodRecords = allStudyRecords.filter(
    (record) =>
      record.date >= periodStartKey &&
      record.date < periodEndKey
  )

  const periodStudySeconds = periodRecords.reduce(
    (sum, record) => sum + record.studySeconds,
    0
  )

  const periodBreakSeconds = periodRecords.reduce(
    (sum, record) => sum + record.breakSeconds,
    0
  )

  // 日付ごとに記録をまとめる
  const dailyRecords = periodRecords.reduce(
    (result, record) => {
      const existing = result.find(
        (item) => item.date === record.date
      )

      if (existing) {
        existing.studySeconds += record.studySeconds
        existing.breakSeconds += record.breakSeconds
      } else {
        result.push({
          date: record.date,
          studySeconds: record.studySeconds,
          breakSeconds: record.breakSeconds,
        })
      }

      return result
    },
    [] as {
      date: string
      studySeconds: number
      breakSeconds: number
    }[]
  ).sort((a, b) => b.date.localeCompare(a.date))

  // 科目ごとの未完了課題数と累計勉強時間
const subjectStudyTotals = [
  ...new Set([
    ...subjects,
    ...tasks.map((task) => task.subject),
  ]),
]
  .filter((item) => item !== '')
  .map((item) => {
    const subjectTasks = tasks.filter(
      (task) => task.subject === item
    )

    return {
      subject: item,
      unfinishedCount: subjectTasks.filter(
        (task) => task.status !== '完了'
      ).length,
      seconds: subjectTasks.reduce(
        (sum, task) => sum + task.studySeconds,
        0
      ),
    }
  })
  .sort((a, b) => b.seconds - a.seconds)
  // 全期間の累計
  const totalStudySeconds = tasks.reduce(
    (sum, task) => sum + task.studySeconds,
    0
  )

  const totalBreakSeconds = tasks.reduce(
    (sum, task) => sum + task.breakSeconds,
    0
  )

  function renderTaskCard(task: Task, isTrash = false) {
    return (
      <article
        className="card task-card"
        key={task.id}
        onClick={() => {
          if (!isTrash) setSelectedTaskId(task.id)
        }}
        style={{ cursor: isTrash ? 'default' : 'pointer' }}
        role={isTrash ? undefined : 'button'}
        tabIndex={isTrash ? undefined : 0}
        onKeyDown={(e) => {
          if (!isTrash && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault()
            setSelectedTaskId(task.id)
          }
        }}
      >
        <h3>{task.name}</h3>
        <p>{task.subject}　{task.type}</p>
        <p>期限：{task.dueDate || '設定なし'} {task.dueTime}</p>
        <p>優先順位：{task.priority}　／　進捗：{task.status}</p>
        {task.status === '完了' && task.completedAt && (
  <p>完了日：{task.completedAt}</p>
)}
        {task.memo && <p>{task.memo}</p>}
        {task.subtasks.map((item, index) => (
          <p key={index}>・{item}</p>
        ))}

        {isTrash ? (
          <div className="task-actions" onClick={(e) => e.stopPropagation()}>
            <button className="secondary-button" onClick={() => restoreTask(task.id)}>
              復元
            </button>
            <button className="secondary-button" onClick={() => permanentlyDeleteTask(task.id)}>
              完全削除
            </button>
          </div>
        ) : (
          <div className="task-actions" onClick={(e) => e.stopPropagation()}>
           <select
  value={task.status}
  onChange={(e) => changeStatus(task.id, e.target.value)}
>
                <option>未着手</option>
                <option>進行中</option>
                <option>完了</option>
              </select>
            
            <button className="secondary-button" onClick={() => deleteTask(task.id)}>
              削除
            </button>
          </div>
        )}
      </article>
    )
  }

  function renderTaskForm() {
    return (
      <section className="card task-entry">
        <h3>課題の情報</h3>

        <div className="form-grid three-columns">
          <div className="form-field">
            <label>課題名 *</label>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="課題名を入力" />
          </div>
          <div className="form-field">
            <label>科目 *</label>
            <select value={subject} onChange={(e) => setSubject(e.target.value)}>
              <option value="">科目を選択</option>
              {subjects.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
            {subjects.length === 0 && <p className="form-hint">先に「科目管理」から科目を登録してください。</p>}
          </div>
         <div className="form-field">
  <label>課題の種類</label>
  <button
    type="button"
    className="type-select-button"
    onClick={() => setIsTypeMenuOpen(true)}
  >
    {type || '選択しない'}
    <span>▼</span>
  </button>
 </div>
        </div>

        <div className="form-grid two-columns">
          <div className="form-field">
            <label>期限（日付）</label>
            <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          </div>
          <div className="form-field">
            <label>期限（時刻）</label>
            <input type="time" value={dueTime} onChange={(e) => setDueTime(e.target.value)} />
          </div>
        </div>

        <div className="form-field">
          <label>詳細・メモ</label>
          <textarea value={memo} onChange={(e) => setMemo(e.target.value)} rows={4} placeholder="メモを入力" />
        </div>

        <div className="form-grid two-columns">
          <div className="form-field">
            <label>優先順位</label>
            <select value={priority} onChange={(e) => setPriority(e.target.value)}>
              <option>高</option>
              <option>中</option>
              <option>低</option>
            </select>
          </div>
          <div className="form-field">
            <label>進捗</label>
            <select value={status} onChange={(e) => setStatus(e.target.value)}>
              <option>未着手</option>
              <option>進行中</option>
              <option>完了</option>
            </select>
          </div>
        </div>

        <div className="form-field">
          <label>子タスク</label>
          <div className="subtask-input">
            <input
              value={subtaskInput}
              onChange={(e) => setSubtaskInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') addSubtask()
              }}
              placeholder="子タスク名を入力"
            />
            <button type="button" onClick={addSubtask}>追加</button>
          </div>
          {subtasks.map((item, index) => (
            <div className="subtask-row" key={index}>
              <span>・{item}</span>
              <button type="button" onClick={() => setSubtasks(subtasks.filter((_, i) => i !== index))}>
                削除
              </button>
            </div>
          ))}
        </div>

        <div className="form-actions">
          <button
            className="secondary-button"
            onClick={() => {
              if (isEditing) {
                setIsEditing(false)
              } else {
                resetForm()
                setIsAdding(false)
              }
            }}
          >
            キャンセル
          </button>
          <button className="primary-button" onClick={saveTask}>
            {isEditing ? '変更を保存' : '課題を登録'}
          </button>
        </div>
      </section>
    )
  }

  function renderTaskDetail(task: Task) {
    return (
      <section className="card task-detail">
        <div className="detail-actions">
          <button className="secondary-button" onClick={() => setSelectedTaskId(null)}>
            ← 戻る
          </button>
          
          <div>
            <button
              className="secondary-button"
              onClick={() => startEditing(task)}
            >
              編集
            </button>
            <button
              className="secondary-button"
              onClick={() => deleteTask(task.id)}
            >
              削除
            </button>
          </div>
        </div>

        <h3>{task.name}</h3>

        <div className="detail-section">
          <h4>基本情報</h4>
          <p>科目：{task.subject}</p>
          <p>種類：{task.type || '設定なし'}</p>
          <p>期限：{task.dueDate || '設定なし'} {task.dueTime}</p>
          <p>優先順位：{task.priority}</p>
          <p>進捗：{task.status}</p>
          {task.status === '完了' && task.completedAt && (
  <p>完了日：{task.completedAt}</p>
)}
        </div>

        <div className="detail-section">
          <h4>子タスク</h4>
          {task.subtasks.length === 0
            ? <p className="empty-message">子タスクはありません。</p>
            : task.subtasks.map((item, index) => <p key={index}>・{item}</p>)}
        </div>

        <div className="detail-section">
          <h4>詳細・メモ</h4>
          <p>{task.memo || 'メモはありません。'}</p>
        </div>

        <div className="detail-section timer-section">
  <h4>学習タイマー</h4>

          <p>
            勉強時間：
            {Math.floor(task.studySeconds / 3600)}時間
            {Math.floor((task.studySeconds % 3600) / 60)}分
            {task.studySeconds % 60}秒
          </p>

          <p>
            休憩時間：
            {Math.floor(task.breakSeconds / 3600)}時間
            {Math.floor((task.breakSeconds % 3600) / 60)}分
            {task.breakSeconds % 60}秒
          </p>

          {timerTaskId === task.id ? (
            <>
              <h3>
                {timerMode === 'study' ? '勉強中' : '休憩中'}
              </h3>

              <p className="summary-value">
                {Math.floor(timerSeconds / 3600)
                  .toString().padStart(2, '0')}:
                {Math.floor((timerSeconds % 3600) / 60)
                  .toString().padStart(2, '0')}:
                {(timerSeconds % 60).toString().padStart(2, '0')}
              </p>

              <div className="task-actions">
                <button
                  className="primary-button"
                  onClick={toggleTimerMode}
                >
                  {timerMode === 'study' ? '休憩する' : '再開する'}
                </button>

                <button
                  className="secondary-button"
                  onClick={stopTimer}
                >
                  終了
                </button>
              </div>
            </>
          ) : timerTaskId === null ? (
            <button
              className="primary-button"
              onClick={() => startTimer(task.id)}
            >
              勉強を開始する
            </button>
          ) : (
            <p className="empty-message">
              別の課題のタイマーが動作中です。
            </p>
          )}
        </div>
      </section>
    )
  }

  return (
    <div className="app">
      <aside className="sidebar">
        <h1 className="logo">Study Log</h1>
        <nav>
          {['ホーム', 'やること', 'やったこと', '科目管理', '学習記録', 'ゴミ箱', '設定'].map((item) => (
            <button
              key={item}
              className={`nav-item ${page === item && selectedTaskId === null ? 'active' : ''}`}
              onClick={() => navigate(item)}
            >
              {item}
            </button>
          ))}
        </nav>
      </aside>

      <main className="main">
        <header className="topbar">
          <div>
            <p className="date">{today}</p>
            <h2>
              {isAdding
                ? '課題を登録'
                : isEditing
                  ? '課題を編集'
                  : selectedTask
                    ? '課題の詳細'
                    : page}
            </h2>
          </div>
        </header>

        {isAdding ? (
          renderTaskForm()
        ) : isEditing ? (
          renderTaskForm()
        ) : selectedTask ? (
          renderTaskDetail(selectedTask)
        ) : page === 'ホーム' ? (
          <div className="dashboard">
            <section className="card">
  <h3>今日の学習</h3>
  <div className="summary-grid">
    <div>
      <p className="summary-label">勉強時間</p>
      <p className="summary-value">
        {formatDuration(todayStudySeconds)}
      </p>
    </div>
    <div>
      <p className="summary-label">休憩時間</p>
      <p className="summary-value">
        {formatDuration(todayBreakSeconds)}
      </p>
    </div>
  </div>
</section>

            <section className="card">
              <h3>課題の状況</h3>
              <div className="summary-grid">
                <div><p className="summary-label">未着手</p><p className="summary-value">{notStarted.length}件</p></div>
                <div><p className="summary-label">進行中</p><p className="summary-value">{inProgress.length}件</p></div>
                <div><p className="summary-label">完了</p><p className="summary-value">{completed.length}件</p></div>
              </div>
            </section>

            <section className="card">
  <h3>期限別の課題</h3>

  {[
    { title: '今日が期限', tasks: todayTasks },
    { title: '明日が期限', tasks: tomorrowTasks },
    { title: '3日以内が期限', tasks: threeDaysTasks },
    { title: '1週間以内が期限', tasks: weekTasks },
  ].map((group) => (
    <div key={group.title} className="detail-section">
      <h4>{group.title}</h4>

      {group.tasks.length === 0 ? (
        <p className="empty-message">該当する課題はありません</p>
      ) : (
        group.tasks.map((task) => (
          <p
            key={task.id}
            onClick={() => setSelectedTaskId(task.id)}
            role="button"
            tabIndex={0}
            style={{ cursor: 'pointer' }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                setSelectedTaskId(task.id)
              }
            }}
          >
            {task.name}　（{task.subject}）
          </p>
        ))
      )}
    </div>
  ))}
</section>

            <section className="card">
              <h3>優先度の高い課題</h3>
              {highPriority.length === 0
                ? <p className="empty-message">優先度の高い課題はありません</p>
                : highPriority.map((task) => <p key={task.id}>{task.name}　（{task.subject}）</p>)}
            </section>

            <section className="card">
              <h3>最近完了した課題</h3>
              {completed.length === 0
                ? <p className="empty-message">完了した課題はありません</p>
                : completed.slice(0, 3).map((task) => <p key={task.id}>{task.name}</p>)}
            </section>

            <section className="card">
  <h3>全期間の累計</h3>

  <div className="summary-grid">
    <div>
      <p className="summary-label">勉強時間</p>
      <p className="summary-value">
        {formatDuration(totalStudySeconds)}
      </p>
    </div>

    <div>
      <p className="summary-label">休憩時間</p>
      <p className="summary-value">
        {formatDuration(totalBreakSeconds)}
      </p>
    </div>
  </div>
</section>
          </div>
       ) : page === 'やること' ? (
  <>
    <section className="card">
      <div className="form-field">
        <label>並び替え</label>
        <select
          value={sortOrder}
          onChange={(e) => setSortOrder(e.target.value)}
        >
          <option value="期限">期限が近い順</option>
          <option value="優先度">優先度が高い順</option>
          <option value="登録順">登録した順</option>
        </select>
      </div>
    </section>

    <section className="task-list">
      {sortedUnfinished.length === 0
        ? (
          <div className="card">
            <p className="empty-message">未完了の課題はありません</p>
          </div>
        )
        : sortedUnfinished.map((task) => renderTaskCard(task))}
    </section>
  </>
) : page === 'やったこと' ? (
          <section className="task-list">
            {completed.length === 0
              ? <div className="card"><p className="empty-message">完了した課題はありません</p></div>
              : completed.map((task) => renderTaskCard(task))}
          </section>
        ) : page === '科目管理' ? (
          <section className="card">
            <h3>科目を追加</h3>
            <div className="subtask-input">
              <input value={subjectInput} onChange={(e) => setSubjectInput(e.target.value)} placeholder="科目名を入力" />
              <button onClick={addSubject}>追加</button>
            </div>
            {subjects.map((item) => (
              <div className="subtask-row" key={item}>
                <span>・{item}</span>
                <button onClick={() => deleteSubject(item)}>削除</button>
              </div>
            ))}
            {subjects.length === 0 && <p className="empty-message">登録された科目はありません</p>}
          </section>
              ) : page === '学習記録' ? (
          <div className="dashboard">
            <section className="card">
              <h3>学習記録</h3>

              <div className="period-tabs">
                {['日', '週', '月'].map((period) => (
                  <button
                    key={period}
                    className={recordPeriod === period ? 'active' : ''}
                    onClick={() => setRecordPeriod(period)}
                  >
                    {period}
                  </button>
                ))}
              </div>

              <div className="summary-grid">
                <div>
                  <p className="summary-label">勉強時間</p>
                  <p className="summary-value">
                    {formatDuration(periodStudySeconds)}
                  </p>
                </div>
                <div>
                  <p className="summary-label">休憩時間</p>
                  <p className="summary-value">
                    {formatDuration(periodBreakSeconds)}
                  </p>
                </div>
              </div>

              <h4>日別の記録</h4>

              {dailyRecords.length === 0 ? (
                <p className="empty-message">
                  この期間の学習記録はありません。
                </p>
              ) : (
                dailyRecords.map((record) => (
                  <div className="subtask-row" key={record.date}>
                    <span>{record.date}</span>
                    <span>
                      勉強 {formatDuration(record.studySeconds)}
                      ／休憩 {formatDuration(record.breakSeconds)}
                    </span>
                  </div>
                ))
              )}
            </section>

           <section className="card">
  <h3>科目別の学習時間</h3>

  {subjectStudyTotals.length === 0 ? (
    <p className="empty-message">
      登録された科目はありません。
    </p>
  ) : (
    subjectStudyTotals.map((item) => (
      <div className="subtask-row" key={item.subject}>
        <span>
          {item.subject}
          <br />
          未完了：{item.unfinishedCount}件
        </span>
        <strong>{formatDuration(item.seconds)}</strong>
      </div>
    ))
  )}
</section>

            <section className="card">
              <h3>全期間の累計</h3>

              <div className="summary-grid">
                <div>
                  <p className="summary-label">勉強時間</p>
                  <p className="summary-value">
                    {formatDuration(totalStudySeconds)}
                  </p>
                </div>
                <div>
                  <p className="summary-label">休憩時間</p>
                  <p className="summary-value">
                    {formatDuration(totalBreakSeconds)}
                  </p>
                </div>
              </div>
            </section>
          </div>
        ) : page === 'ゴミ箱' ? (
          <section className="task-list">
            {trash.length === 0
              ? <div className="card"><p className="empty-message">ゴミ箱は空です</p></div>
              : trash.map((task) => renderTaskCard(task, true))}
          </section>
        ) : page === '設定' ? (
          <div className="dashboard">
            <section className="card">
              <h3>設定</h3>
              <div className="settings-menu">
                {['一般', '保存期間', 'アカウント情報'].map((item) => (
                  <button
                    key={item}
                    className={settingPage === item ? 'active' : ''}
                    onClick={() => setSettingPage(item)}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </section>
            <section className="card">
              <h3>{settingPage}</h3>
              {settingPage === '一般' && <p className="empty-message">テーマなどの表示設定をここに追加します。</p>}
              {settingPage === '保存期間' && <p className="empty-message">完了履歴・ゴミ箱の保存期間をここに追加します。</p>}
              {settingPage === 'アカウント情報' && <p className="empty-message">Googleアカウント情報をここに表示します。</p>}
            </section>
          </div>
        ) : (
          <section className="card">
            <p className="empty-message">ページを選択してください。</p>
          </section>
        )}
      </main>

      {!isAdding && !isEditing && selectedTaskId === null && (
        <button
          className="add-button"
          onClick={() => {
            resetForm()
            setIsAdding(true)
          }}
        >
          ＋
        </button>
      )}

      <nav className="mobile-nav">
        {['ホーム', 'やること', '学習記録', '科目管理'].map((item) => (
          <button
            key={item}
            className={page === item ? 'active' : ''}
            onClick={() => navigate(item)}
          >
            {item}
          </button>
        ))}
        <button onClick={() => setOtherOpen(!otherOpen)}>その他</button>
      </nav>

      {otherOpen && (
        <div className="other-menu">
          {['やったこと', 'ゴミ箱', '設定'].map((item) => (
            <button key={item} onClick={() => navigate(item)}>
              {item}
            </button>
          ))}
        </div>
      )}
            {isTypeMenuOpen && (
        <div
          className="type-bottom-sheet-overlay"
          onClick={() => setIsTypeMenuOpen(false)}
        >
          <div
            className="type-bottom-sheet"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="type-bottom-sheet-handle" />
            <h3>課題の種類を選択</h3>

            {['選択しない', '大学の提出課題', '試験勉強', '自主学習', 'その他'].map((item) => (
              <button
                key={item}
                type="button"
                className={type === (item === '選択しない' ? '' : item) ? 'selected' : ''}
                onClick={() => {
                  setType(item === '選択しない' ? '' : item)
                  setIsTypeMenuOpen(false)
                }}
              >
                {item}
              </button>
            ))}

            <button
              type="button"
              className="type-bottom-sheet-cancel"
              onClick={() => setIsTypeMenuOpen(false)}
            >
              キャンセル
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default App
