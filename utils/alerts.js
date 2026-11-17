import { store, saveStore } from './store'
import { upcoming } from './cal'

const DAY = 86400000

function key(o) {
	return o.ev.id + ':' + o.s
}

export function wasAlerted(o) {
	const al = store().al
	return !!(al && al[key(o)])
}

// события, время которых наступило (окно: от 10 минут назад до минуты вперёд), ещё не показанные
export function dueNow(nowMs) {
	const s = store()
	const al = s.al || {}
	return upcoming(s, nowMs - 10 * 60000, 2)
		.filter((o) => o.s <= nowMs + 60000 && o.s > nowMs - 10 * 60000 && !al[key(o)])
		.sort((a, b) => a.s - b.s)
}

export function markAlerted(list, nowMs) {
	const s = store()
	const al = {}
	const old = s.al || {}
	Object.keys(old).forEach((k) => {
		if (nowMs - old[k] < DAY) al[k] = old[k]
	})
	list.forEach((o) => {
		al[key(o)] = nowMs
	})
	s.al = al
	saveStore(s, { quiet: true })
}
