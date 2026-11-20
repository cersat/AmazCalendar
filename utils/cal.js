// чистая логика календаря: без обращений к API часов, поэтому проверяется в node
export const MIN = 60000
export const WD = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']
export const MON = ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек']
export const REP = {
	once: 'Один раз',
	yearly: 'Каждый год',
	monthly: 'Каждый месяц',
	weekly: 'Каждую неделю',
	weekdays: 'По будням',
	daily: 'Каждый день'
}
export const REP_ORDER = ['once', 'yearly', 'monthly', 'weekly', 'weekdays', 'daily']
export const PALETTE = [
	0xe53935, 0xfb8c00, 0xfdd835, 0x7cb342, 0x00897b, 0x039be5,
	0x3949ab, 0x8e24aa, 0xd81b60, 0x6d4c41, 0x757575, 0xf5f5f5
]

export const COLOR_NAMES = ['Красный', 'Оранжевый', 'Жёлтый', 'Зелёный', 'Бирюзовый', 'Голубой', 'Синий', 'Фиолетовый', 'Розовый', 'Коричневый', 'Серый', 'Белый']

export function pad2(n) {
	return (n < 10 ? '0' : '') + n
}

export function hhmm(min) {
	return pad2(Math.floor(min / 60)) + ':' + pad2(min % 60)
}

export function hhmmMs(ms) {
	const d = new Date(ms)
	return pad2(d.getHours()) + ':' + pad2(d.getMinutes())
}

export function dim(y, m) {
	return new Date(y, m, 0).getDate()
}

export function dowOf(y, m, d) {
	return (new Date(y, m - 1, d).getDay() + 6) % 7
}

export function addDays(a, n) {
	const t = new Date(a.y, a.m - 1, a.d + n)
	return { y: t.getFullYear(), m: t.getMonth() + 1, d: t.getDate() }
}

export function cmpDate(a, b) {
	return a.y - b.y || a.m - b.m || a.d - b.d
}

export function mondayOf(a) {
	return addDays(a, -dowOf(a.y, a.m, a.d))
}

export function fmtDur(ms) {
	let s = Math.max(0, Math.floor(ms / 1000))
	const d = Math.floor(s / 86400)
	s -= d * 86400
	const h = Math.floor(s / 3600)
	s -= h * 3600
	const m = Math.floor(s / 60)
	s -= m * 60
	return (d ? d + 'д ' : '') + h + ':' + pad2(m) + ':' + pad2(s)
}

export function fmtLen(min) {
	const h = Math.floor(min / 60)
	const m = min % 60
	return (h ? h + 'ч' : '') + (m ? (h ? ' ' : '') + m + 'м' : '')
}

export function fmtShift(min) {
	if (!min) return 'без сдвига'
	return (min > 0 ? '+' : '-') + fmtLen(Math.abs(min))
}

export function groupMap(store) {
	const map = {}
	store.groups.forEach((g) => {
		map[g.id] = g
	})
	return map
}

export function sortedGroups(store) {
	return store.groups.slice().sort((a, b) => {
		if (a.pin !== b.pin) return a.pin ? -1 : 1
		return a.n < b.n ? -1 : a.n > b.n ? 1 : 0
	})
}

// выпадает ли событие ev (группа g) на календарную дату
export function matches(ev, g, y, m, d, wd) {
	switch (g.rep) {
		case 'once':
			return ev.y === y && ev.m === m && ev.d === d
		case 'daily':
			return true
		case 'weekdays':
			return wd < 5
		case 'weekly':
			return ((ev.wd >> wd) & 1) === 1
		case 'monthly':
			return d === Math.min(ev.d, dim(y, m))
		case 'yearly':
			return m === ev.m && d === Math.min(ev.d, dim(y, m))
	}
	return false
}

export function occAt(ev, g, a) {
	return {
		ev,
		g,
		s: new Date(a.y, a.m - 1, a.d, 0, ev.s + g.shift).getTime(),
		e: new Date(a.y, a.m - 1, a.d, 0, ev.e + g.shift).getTime()
	}
}

// всё, что попадает в календарный день (с обрезкой по границам суток), a/b — минуты от начала дня
export function dayOccurrences(store, y, m, d) {
	const gm = groupMap(store)
	const ds = new Date(y, m - 1, d).getTime()
	const de = new Date(y, m - 1, d + 1).getTime()
	const out = []
	for (let k = -2; k <= 2; k++) {
		const a = addDays({ y, m, d }, k)
		const wd = dowOf(a.y, a.m, a.d)
		for (let i = 0; i < store.events.length; i++) {
			const ev = store.events[i]
			const g = gm[ev.g]
			if (!g || !matches(ev, g, a.y, a.m, a.d, wd)) continue
			const o = occAt(ev, g, a)
			if (o.e > ds && o.s < de) {
				o.a = Math.round((Math.max(o.s, ds) - ds) / MIN)
				o.b = Math.round((Math.min(o.e, de) - ds) / MIN)
				out.push(o)
			}
		}
	}
	return out
}

// ближайшая дата повторения не раньше f
export function nextAnchor(ev, g, f) {
	switch (g.rep) {
		case 'once': {
			const a = { y: ev.y, m: ev.m, d: ev.d }
			return cmpDate(a, f) >= 0 ? a : null
		}
		case 'daily':
			return f
		case 'weekdays': {
			const wd = dowOf(f.y, f.m, f.d)
			return wd < 5 ? f : addDays(f, 7 - wd)
		}
		case 'weekly': {
			if (!(ev.wd & 127)) return null
			const wd = dowOf(f.y, f.m, f.d)
			for (let k = 0; k < 7; k++) {
				if ((ev.wd >> ((wd + k) % 7)) & 1) return addDays(f, k)
			}
			return null
		}
		case 'monthly': {
			let y = f.y
			let m = f.m
			for (let i = 0; i < 2; i++) {
				const a = { y, m, d: Math.min(ev.d, dim(y, m)) }
				if (cmpDate(a, f) >= 0) return a
				m++
				if (m > 12) {
					m = 1
					y++
				}
			}
			return null
		}
		case 'yearly': {
			for (let y = f.y; y <= f.y + 1; y++) {
				const a = { y, m: ev.m, d: Math.min(ev.d, dim(y, ev.m)) }
				if (cmpDate(a, f) >= 0) return a
			}
			return null
		}
	}
	return null
}

// по per ближайших ещё не закончившихся повторений каждого события
export function upcoming(store, nowMs, per) {
	const gm = groupMap(store)
	const nd = new Date(nowMs)
	const start = addDays({ y: nd.getFullYear(), m: nd.getMonth() + 1, d: nd.getDate() }, -3)
	const out = []
	for (let i = 0; i < store.events.length; i++) {
		const ev = store.events[i]
		const g = gm[ev.g]
		if (!g) continue
		let from = start
		let cnt = 0
		for (let k = 0; k < 10 && cnt < per; k++) {
			const a = nextAnchor(ev, g, from)
			if (!a) break
			const o = occAt(ev, g, a)
			if (o.e > nowMs) {
				out.push(o)
				cnt++
			}
			from = addDays(a, 1)
		}
	}
	return out
}

// что показать на главном: идущее (закреплённая группа важнее) или ближайшее, и «дальше»
export function pickMain(list, nowMs) {
	const active = list.filter((o) => o.s <= nowMs && o.e > nowMs)
	const future = list.filter((o) => o.s > nowMs)
	future.sort((x, y) => x.s - y.s || (y.g.pin ? 1 : 0) - (x.g.pin ? 1 : 0))
	active.sort((x, y) => (y.g.pin ? 1 : 0) - (x.g.pin ? 1 : 0) || y.s - x.s || x.e - y.e)
	let cur = null
	let next = null
	let until = Infinity
	if (active.length) {
		cur = active[0]
		next = future[0] || null
		until = Math.min(cur.e, next ? next.s : Infinity)
	} else {
		cur = null
		next = future[1] || null
		until = future[0] ? future[0].s : Infinity
	}
	return { cur, soon: active.length ? null : future[0] || null, next, until }
}

// раскладка пересекающихся событий по «полосам»; элементы с полями a,b (минуты)
export function layoutLanes(items) {
	items.sort((x, y) => x.a - y.a || y.b - x.b)
	let cluster = []
	let clusterEnd = -1
	let laneEnds = []
	const flush = () => {
		const n = laneEnds.length
		cluster.forEach((it) => {
			it.lanes = n
		})
		cluster = []
		laneEnds = []
		clusterEnd = -1
	}
	items.forEach((it) => {
		if (cluster.length && it.a >= clusterEnd) flush()
		let lane = -1
		for (let i = 0; i < laneEnds.length; i++) {
			if (laneEnds[i] <= it.a) {
				lane = i
				break
			}
		}
		if (lane < 0) {
			lane = laneEnds.length
			laneEnds.push(it.b)
		} else {
			laneEnds[lane] = it.b
		}
		it.lane = lane
		cluster.push(it)
		clusterEnd = Math.max(clusterEnd, it.b)
	})
	flush()
	return items
}

export function shiftItems() {
	const base = [5, 10, 15, 20, 30, 45, 60, 90, 120, 180, 240, 360, 720, 1440]
	const out = []
	for (let i = base.length - 1; i >= 0; i--) out.push(-base[i])
	out.push(0)
	base.forEach((v) => out.push(v))
	return out
}

// разовые группы: событие удаляется после срабатывания (когда закончилось, с учётом сдвига),
// а группа, опустевшая из-за этого, удаляется вместе с последним событием
export function purgeOnce(store, nowMs) {
	const gm = groupMap(store)
	const touched = {}
	let changed = false
	store.events = store.events.filter((ev) => {
		const g = gm[ev.g]
		if (!g || g.rep !== 'once') return true
		if (occAt(ev, g, { y: ev.y, m: ev.m, d: ev.d }).e > nowMs) return true
		touched[g.id] = true
		changed = true
		return false
	})
	if (changed) {
		store.groups = store.groups.filter((g) => {
			if (!touched[g.id]) return true
			return store.events.some((ev) => ev.g === g.id)
		})
	}
	return changed
}

// дни недели как маска: бит 0 = Пн ... бит 6 = Вс
export const ALL_DAYS = 127
export const WORK_DAYS = 31

export function daysLabel(mask) {
	mask &= 127
	if (mask === 127) return 'Каждый день'
	if (mask === 31) return 'Пн-Пт'
	if (mask === 96) return 'Сб, Вс'
	if (!mask) return 'дни не выбраны'
	const out = []
	for (let i = 0; i < 7; i++) if ((mask >> i) & 1) out.push(WD[i])
	return out.join(', ')
}

// для недельного обзора: соседние и пересекающиеся события одного цвета (расстояние до gap минут) сливаются в один блок
export function mergeBlocks(items, gap) {
	const byColor = {}
	items.forEach((o) => {
		const k = o.g.c
		;(byColor[k] = byColor[k] || []).push(o)
	})
	const out = []
	Object.keys(byColor).forEach((k) => {
		let cur = null
		byColor[k]
			.slice()
			.sort((x, y) => x.a - y.a)
			.forEach((o) => {
				if (cur && o.a <= cur.b + gap) {
					if (o.b > cur.b) cur.b = o.b
				} else {
					cur = { a: o.a, b: o.b, g: o.g }
					out.push(cur)
				}
			})
	})
	return out
}
