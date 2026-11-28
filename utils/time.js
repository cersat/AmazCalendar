import { clockNow } from './zos'

// текущее время часов как Date
export function nowDate() {
	return clockNow()
}

export function todayParts() {
	const n = nowDate()
	return { y: n.getFullYear(), m: n.getMonth() + 1, d: n.getDate() }
}
