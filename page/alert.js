import { W, H, PAD, C, hideStatusBar, Layer, button, label, textOn, back } from '../utils/ui'
import { nowDate } from '../utils/time'
import { dueNow, markAlerted } from '../utils/alerts'
import { hhmmMs } from '../utils/cal'

// экран оповещения: открывается будильником системы (даже если приложение закрыто) или из главной
Page({
	state: { vib: null, timers: [], due: [] },

	onInit() {
		const now = nowDate().getTime()
		this.state.due = dueNow(now)
		this.state.timers = []
		this.state.vib = null
		if (this.state.due.length) markAlerted(this.state.due, now)
	},

	build() {
		hideStatusBar()
		const due = this.state.due
		if (!due.length) {
			// будильник сработал вхолостую (событие уже показано или удалено)
			back()
			return
		}
		try {
			hmSetting.setBrightScreen(30)
		} catch (e) {}
		const o = due[0]
		const fg = textOn(o.g.c)
		const ui = new Layer()
		ui.add(hmUI.widget.FILL_RECT, { x: 0, y: 0, w: W, h: H, color: o.g.c })
		label(ui, PAD + 20, 22, W - PAD * 2 - 40, 26, o.g.n, 18, fg, hmUI.align.CENTER_H)
		label(ui, PAD, 52, W - PAD * 2, 150, o.ev.n, 36, fg, hmUI.align.CENTER_H, hmUI.text_style.WRAP)
		label(ui, PAD, 206, W - PAD * 2, 36, hhmmMs(o.s) + ' - ' + hhmmMs(o.e), 28, fg, hmUI.align.CENTER_H)
		if (due.length > 1) {
			label(ui, PAD, 244, W - PAD * 2, 26, 'и ещё событий: ' + (due.length - 1), 18, fg, hmUI.align.CENTER_H)
		}
		button(ui, 30, 282, 130, 56, 'OK', () => back(), C.bg, C.cardPress, 28)
		button(ui, 168, 282, 138, 56, 'Календарь', () => hmApp.gotoPage({ url: 'page/index' }), C.card, C.cardPress, 20)

		try {
			this.state.vib = hmSensor.createSensor(hmSensor.id.VIBRATE)
			this.buzz()
			this.state.timers.push(setTimeout(() => this.buzz(), 2500))
			this.state.timers.push(setTimeout(() => this.buzz(), 5000))
		} catch (e) {}
		this.state.timers.push(setTimeout(() => back(), 45000))
	},

	buzz() {
		const v = this.state.vib
		if (!v) return
		try {
			v.stop()
			v.scene = 9
			v.start()
		} catch (e) {}
	},

	onDestroy() {
		this.state.timers.forEach((t) => clearTimeout(t))
		try {
			this.state.vib && this.state.vib.stop()
		} catch (e) {}
	}
})
