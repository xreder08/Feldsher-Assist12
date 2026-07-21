// Простая очередь на базе localStorage. Когда нет сети — действия (создать
// пациента, сохранить осмотр, отправить экстренный вызов) складываются сюда.
// Как только появляется соединение — пробуем разослать по порядку.

const QUEUE_KEY = 'feldsher_offline_queue_v1'

function readQueue() {
  try {
    const raw = localStorage.getItem(QUEUE_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

function writeQueue(queue) {
  localStorage.setItem(QUEUE_KEY, JSON.stringify(queue))
}

export function enqueue(item) {
  const queue = readQueue()
  queue.push({ ...item, id: `${Date.now()}-${Math.random().toString(36).slice(2)}`, queuedAt: new Date().toISOString() })
  writeQueue(queue)
}

export function getQueue() {
  return readQueue()
}

export function getQueueSize() {
  return readQueue().length
}

export function removeFromQueue(id) {
  writeQueue(readQueue().filter((item) => item.id !== id))
}

// Пытается синкнуть очередь. handlers — { patient: fn, encounter: fn, emergency: fn },
// каждый — async функция(payload) -> void, кидает ошибку если не удалось.
export async function trySync(handlers) {
  const queue = readQueue()
  if (queue.length === 0) return { synced: 0, remaining: 0 }

  let synced = 0
  for (const item of queue) {
    const handler = handlers[item.type]
    if (!handler) continue
    try {
      await handler(item.payload)
      removeFromQueue(item.id)
      synced += 1
    } catch {
      // сеть всё ещё плохая или сервер недоступен — оставляем в очереди, пробуем позже
      break
    }
  }
  return { synced, remaining: getQueueSize() }
}

export function isOnline() {
  return typeof navigator === 'undefined' ? true : navigator.onLine
}
