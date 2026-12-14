import { BaseSideService } from '@zeppos/zml/base-side'
import { decide, normalizeData } from '../utils/syncLogic'

function load() {
	try {
		const t = settings.settingsStorage.getItem('cal')
		return t ? JSON.parse(t) : null
	} catch (e) {
		return null
	}
}

// сервис на телефоне: хранит копию календаря для страницы настроек и обменивается с часами
AppSideService(
	BaseSideService({
		onInit() {},
		onRequest(req, res) {
			const p = req.params || {}
			if (p.method === 'SYNC') {
				// язык часов: на нём показывается страница настроек
				if ((p.lang === 'ru' || p.lang === 'en') && settings.settingsStorage.getItem('lang') !== p.lang) settings.settingsStorage.setItem('lang', p.lang)
				const phone = load()
				const d = decide(p, phone)
				const out = { action: d.action }
				if (d.action === 'pull') {
					out.v = phone.v
					out.t = phone.t
					out.data = phone.data
				}
				res(null, { result: out })
			} else if (p.method === 'PUSH') {
				settings.settingsStorage.setItem('cal', JSON.stringify({ v: p.v, t: p.t, data: normalizeData(p.data) }))
				res(null, { result: { action: 'ok' } })
			} else {
				res('unknown method')
			}
		},
		onRun() {},
		onDestroy() {}
	})
)
