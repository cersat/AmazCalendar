// чистая логика обмена «часы <-> телефон», общая для часов, фонового сервиса и страницы настроек
import { PALETTE, REP_ORDER } from './cal'
import { t } from './i18n'

export function newVer() {
	return Date.now().toString(36) + Math.floor(Math.random() * 1679616).toString(36)
}

// req: {v, sv, t} с часов, phone: {v, t} на телефоне или null
export function decide(req, phone) {
	if (!phone) return { action: 'send' }
	if (phone.v === req.v) return { action: 'same' }
	const watchDirty = req.v !== req.sv
	const phoneChanged = phone.v !== req.sv
	if (!phoneChanged) return { action: 'send' }
	if (!watchDirty) return { action: 'pull' }
	// изменили и там и там: побеждает более позднее изменение
	return { action: (phone.t || 0) >= (req.t || 0) ? 'pull' : 'send' }
}

const toInt = (v, d) => {
	const n = parseInt(v, 10)
	return isNaN(n) ? d : n
}

// приводит данные к ожидаемому виду (телефон мог прислать строки, а старые события — одиночный день недели)
export function normalizeData(data) {
	const out = { groups: [], events: [], next: 100, last: 0 }
	if (!data) return out
	out.next = toInt(data.next, 100)
	out.last = toInt(data.last, 0)
	;(data.groups || []).forEach((g) => {
		if (!g || g.id === undefined) return
		out.groups.push({
			id: toInt(g.id, 0),
			n: String(g.n === undefined ? t('group') : g.n).slice(0, 40),
			c: toInt(g.c, PALETTE[0]),
			shift: Math.max(-1440, Math.min(1440, toInt(g.shift, 0))),
			rep: REP_ORDER.indexOf(g.rep) >= 0 ? g.rep : 'daily',
			pin: g.pin === true || g.pin === 'true'
		})
	})
	;(data.events || []).forEach((e) => {
		if (!e || e.id === undefined) return
		const s = Math.max(0, Math.min(1438, toInt(e.s, 540)))
		const en = Math.max(s + 1, Math.min(1439, toInt(e.e, s + 60)))
		let wd = e.wd !== undefined ? toInt(e.wd, 0) & 127 : 0
		if (e.wd === undefined && e.w !== undefined) wd = 1 << (toInt(e.w, 0) % 7)
		out.events.push({
			id: toInt(e.id, 0),
			n: String(e.n === undefined ? t('event') : e.n).slice(0, 60),
			g: toInt(e.g, 0),
			s,
			e: en,
			y: toInt(e.y, 2026),
			m: Math.max(1, Math.min(12, toInt(e.m, 1))),
			d: Math.max(1, Math.min(31, toInt(e.d, 1))),
			wd
		})
	})
	out.next = Math.max(out.next, ...out.groups.map((g) => g.id), ...out.events.map((e) => e.id), 100)
	return out
}

export function payloadOf(store) {
	return { groups: store.groups, events: store.events, next: store.next, last: store.last }
}
