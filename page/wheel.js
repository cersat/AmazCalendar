import { W, PAD, C, hideStatusBar, Layer, button, back, label } from '../utils/ui'
import { gd } from '../utils/store'
import { createWheel } from '../utils/wheel'
import { ZUI, definePage } from '../utils/zos'
import { t } from '../utils/i18n'

// форма из крутилок: по столбцу на каждое число
const ITEM_H = 46
const SLOTS = 5
const LIST_Y = 84

Page(definePage({
	state: { cfg: null, wheels: [], preview: null, done: false },

	onInit() {
		this.state.cfg = gd().wheel
		this.state.wheels = []
		this.state.done = false
	},

	build() {
		hideStatusBar()
		const cfg = this.state.cfg
		if (!cfg) {
			back()
			return
		}
		const ui = new Layer()
		label(ui, 50, 8, W - 100, 30, cfg.title || '', 22, C.text, ZUI.align.CENTER_H)
		this.state.preview = label(ui, PAD, 38, W - PAD * 2, 26, '', 20, C.accent, ZUI.align.CENTER_H)

		const n = cfg.fields.length
		const gap = 8
		const full = W - PAD * 2 - 8
		const colW = n === 1 ? Math.min(full, 260) : Math.floor((full - gap * (n - 1)) / n)
		const left = n === 1 ? Math.round((W - colW) / 2) : PAD + 4
		cfg.fields.forEach((f, i) => {
			const x = left + i * (colW + gap)
			if (f.label) label(ui, x, 64, colW, 18, f.label, 13, C.dim, ZUI.align.CENTER_H)
			const sel = Math.max(0, f.items.findIndex((it) => it.value === cfg.values[i]))
			this.state.wheels.push(
				createWheel(ui, x, LIST_Y, colW, {
					items: f.items,
					index: sel,
					slots: SLOTS,
					itemH: ITEM_H,
					textSize: n >= 4 ? 24 : n === 1 ? 30 : 28,
					cyclic: f.cyclic,
					onChange: () => this.updatePreview()
				})
			)
		})
		button(ui, 70, LIST_Y + SLOTS * ITEM_H + 10, W - 140, 46, t('done'), () => this.finish(), C.ok, 0x1f8a3b, 24)
		this.updatePreview()
	},

	updatePreview() {
		const cfg = this.state.cfg
		const labels = this.state.wheels.map((w) => w.item().label)
		this.state.preview.setProperty(ZUI.prop.TEXT, cfg.fmt ? cfg.fmt(labels) : labels.join(' '))
	},

	finish() {
		if (this.state.done) return
		this.state.done = true
		this.state.cfg.onDone(this.state.wheels.map((w) => w.item().value))
		back()
	}
}))
