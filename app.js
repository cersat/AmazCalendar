import './shared/device-polyfill'
import { MessageBuilder } from './shared/message'
import { loadStore } from './utils/store'
import { reschedule } from './utils/alarm'

App({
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
		try {
			const mb = new MessageBuilder({ appId: hmApp.packageInfo().appId })
			mb.connect()
			this.globalData.messageBuilder = mb
		} catch (e) {}
	},
	onDestroy() {
		try {
			this.globalData.messageBuilder && this.globalData.messageBuilder.disConnect()
		} catch (e) {}
	}
})
