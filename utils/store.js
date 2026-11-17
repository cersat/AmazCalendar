import { readText, writeText } from './fs'
import { purgeOnce } from './cal'
import { reschedule } from './alarm'
import { normalizeData, newVer } from './syncLogic'
import { scheduleSync } from './sync'

const MAIN = 'cal_data.json'
const BAK = 'cal_data.bak'

function parse(text) {
	if (!text) return null
	try {
		const s = JSON.parse(text)
		if (s && s.groups && s.events) {
			// старые данные (одиночный день недели, строки вместо чисел) приводим к текущему виду
			const n = normalizeData(s)
			return Object.assign(s, { groups: n.groups, events: n.events, next: Math.max(n.next, s.next || 0), last: n.last })
		}
	} catch (e) {}
	return null
}

function fresh() {
	return { v: '', sv: '', t: 0, next: 100, last: 1, groups: [], events: [] }
}

export function loadStore() {
	return parse(readText(MAIN)) || parse(readText(BAK)) || fresh()
}

// opts.quiet — служебная запись (метки синхронизации, «уже показано»): версия не меняется, телефон не дёргаем
// две копии на диске: если запись оборвётся на полуслове, живая останется
export function saveStore(store, opts) {
	const quiet = opts && opts.quiet
	if (!quiet) {
		store.v = newVer()
		store.t = Date.now()
	}
	const t = JSON.stringify(store)
	writeText(BAK, t)
	writeText(MAIN, t)
	reschedule(store)
	if (!quiet) scheduleSync((s) => saveStore(s, { quiet: true }))
}

export function gd() {
	return getApp()._options.globalData
}

export function store() {
	const g = gd()
	if (!g.store) g.store = loadStore()
	return g.store
}

// вычистить сработавшие разовые события и сохранить, если что-то удалилось
export function purge(nowMs) {
	const s = store()
	if (purgeOnce(s, nowMs)) {
		saveStore(s)
		return true
	}
	return false
}

export function nextId() {
	const s = store()
	s.next = (s.next || 100) + 1
	return s.next
}
