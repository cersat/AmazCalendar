import { readText, writeText } from './fs'
import { upcoming } from './cal'
import { nowDate } from './time'

const FILE = 'cal_alarms.json'
const PAGE = 'page/alert'
const MAX_ALARMS = 4

function appId() {
	try {
		return hmApp.packageInfo().appId
	} catch (e) {
		return 1010101
	}
}

// система будит приложение к началу ближайших событий (с учётом сдвига группы),
// страница alert показывает событие и вибрирует; вызывается после любых изменений данных
export function reschedule(store) {
	try {
		let old = []
		try {
			old = JSON.parse(readText(FILE) || '[]')
		} catch (e) {}
		old.forEach((id) => {
			try {
				hmApp.alarmCancel(id)
			} catch (e) {}
		})

		const now = nowDate().getTime()
		const list = upcoming(store, now, 2)
			.filter((o) => o.s > now + 3000)
			.sort((a, b) => a.s - b.s)

		const ids = []
		let last = -1
		for (let i = 0; i < list.length && ids.length < MAX_ALARMS; i++) {
			const s = list[i].s
			if (s === last) continue // одно пробуждение на момент, alert покажет все события сразу
			last = s
			try {
				ids.push(hmApp.alarmNew({ file: PAGE, appid: appId(), delay: Math.max(1, Math.round((s - now) / 1000)) }))
			} catch (e) {}
		}
		writeText(FILE, JSON.stringify(ids))
	} catch (e) {}
}
