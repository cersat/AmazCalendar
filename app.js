import { defineApp, openPhone, closePhone } from './utils/zos'
import { loadStore } from './utils/store'
import { reschedule } from './utils/alarm'

App(defineApp({
	globalData: {
		store: null,
		messageBuilder: null,
		syncStatus: '',
		onStatus: null,
		onSync: null,
		draft: null,
		gdraft: null,
		pick: null,
		text: null,
		wheel: null,
		days: null,
		sel: null,
		view: null,
		week: null,
		weekIdx: null
	},
	onCreate() {
		this.globalData.store = loadStore()
		reschedule(this.globalData.store)
		// связь с телефоном нужна только для правки с телефона; без неё всё работает
		openPhone(this.globalData)
	},
	onDestroy() {
		closePhone(this.globalData)
	}
}))
