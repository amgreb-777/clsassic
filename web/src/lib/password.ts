/** Тимчасовий пароль без схожих символів (0/O, 1/l/I), 10 знаків. */
export function generatePassword(len = 10): string {
  const chars = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const buf = new Uint32Array(len)
  crypto.getRandomValues(buf)
  return Array.from(buf, (n) => chars[n % chars.length]).join('')
}

const RPC_ERRORS: Record<string, string> = {
  FORBIDDEN: 'Недостатньо прав — дія доступна лише адміністратору.',
  BAD_EMAIL: 'Некоректний email.',
  WEAK_PASSWORD: 'Пароль має містити щонайменше 8 символів.',
  BAD_ROLE: 'Невідома роль.',
  USER_EXISTS: 'Акаунт із цим email уже існує — скористайтеся «Тимчасовий пароль».',
  NOT_IN_TEAM: 'Цього email немає в команді.',
  NO_ACCOUNT: 'У цього учасника ще немає акаунта — спершу створіть його.',
  USE_CHANGE_PASSWORD: 'Свій пароль змінюйте через кнопку «Змінити пароль» угорі.',
}

export function rpcError(message: string): string {
  const key = Object.keys(RPC_ERRORS).find((k) => message.includes(k))
  return key ? RPC_ERRORS[key] : message
}

/**
 * Перевірка пароля за базою витоків HaveIBeenPwned (k-анонімність): у мережу йдуть лише перші 5 символів
 * SHA-1-хешу, сам пароль і повний хеш нікуди не надсилаються. Повертає, скільки разів пароль траплявся у витоках
 * (0 — не знайдено), або null, якщо сервіс недоступний (тоді перевірку пропускаємо, щоб не блокувати зміну пароля).
 */
export async function pwnedCount(password: string): Promise<number | null> {
  try {
    const digest = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(password))
    const hex = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('').toUpperCase()
    const ctl = new AbortController()
    const t = setTimeout(() => ctl.abort(), 6000)
    const r = await fetch(`https://api.pwnedpasswords.com/range/${hex.slice(0, 5)}`, { signal: ctl.signal })
    clearTimeout(t)
    if (!r.ok) return null
    const suffix = hex.slice(5)
    for (const line of (await r.text()).split('\n')) {
      const [s, n] = line.trim().split(':')
      if (s === suffix) return Number(n) || 0
    }
    return 0
  } catch {
    return null
  }
}
