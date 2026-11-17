import { normalizeData, payloadOf } from './syncLogic'

let timer = null
let running = false

function gdata() {
	return getApp()._options.globalData
}

function status(text) {
	const g = gdata()
	g.syncStatus = text
	if (g.onStatus) {
		try {
			g.onStatus(text)
		} catch (e) {}
	}
}

// отложенная синхронизация после правки; persist(store) — тихое сохранение без смены версии
export function scheduleSync(persist, delay) {
	if (timer) clearTimeout(timer)
	timer = setTimeout(() => {
		timer = null
		syncNow(persist)
	}, delay || 1500)
}

// обмен с телефоном; без телефона тихо ничего не происходит, календарь работает сам по себе
export function syncNow(persist) {
	if (running) return
	const g = gdata()
	const mb = g.messageBuilder
	const s = g.store
	if (!mb || !s) return
	running = true
	status('Телефон: синхронизация...')
	const done = (text) => {
		running = false
		status(text)
	}
	const fail = () => done('Телефон: нет связи')
	try {
		mb.request({ method: 'SYNC', v: s.v || '', sv: s.sv || '', t: s.t || 0 }, { timeout: 12000 })
			.then((res) => {
				const r = (res && res.result) || {}
				if (r.action === 'same') {
					s.sv = s.v
					persist(s)
					done('Телефон: синхронизировано')
				} else if (r.action === 'send') {
					return mb
						.request({ method: 'PUSH', v: s.v || '', t: s.t || 0, data: payloadOf(s) }, { timeout: 30000 })
						.then(() => {
							s.sv = s.v
							persist(s)
							done('Телефон: синхронизировано')
						})
				} else if (r.action === 'pull') {
					const n = normalizeData(r.data)
					s.groups = n.groups
					s.events = n.events
					s.next = Math.max(s.next || 100, n.next)
					if (n.last) s.last = n.last
					s.v = r.v
					s.sv = r.v
					s.t = r.t || 0
					persist(s)
					done('Телефон: получены изменения')
					if (g.onSync) {
						try {
							g.onSync()
						} catch (e) {}
					}
				} else {
					done('Телефон: нет связи')
				}
			})
			.catch(fail)
	} catch (e) {
		fail()
	}
}
