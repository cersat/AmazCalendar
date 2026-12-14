import { MessageBuilder } from '../shared/message'
import { decide, normalizeData } from '../utils/syncLogic'

const messageBuilder = new MessageBuilder()

function load() {
	try {
		const t = settings.settingsStorage.getItem('cal')
		return t ? JSON.parse(t) : null
	} catch (e) {
		return null
	}
}

// сервис на телефоне: хранит копию календаря для страницы настроек и обменивается с часами
AppSideService({
	onInit() {
		messageBuilder.listen(() => {})
		messageBuilder.on('request', (ctx) => {
			const p = messageBuilder.buf2Json(ctx.request.payload)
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
				ctx.response({ data: { result: out } })
			} else if (p.method === 'PUSH') {
				settings.settingsStorage.setItem('cal', JSON.stringify({ v: p.v, t: p.t, data: normalizeData(p.data) }))
				ctx.response({ data: { result: { action: 'ok' } } })
			}
		})
	},
	onRun() {},
	onDestroy() {}
})
