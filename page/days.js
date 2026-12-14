import { W, PAD, C, hideStatusBar, Layer, tile, button, back, label } from '../utils/ui'
import { gd } from '../utils/store'
import { wdName, ALL_DAYS, WORK_DAYS, daysLabel } from '../utils/cal'
import { t } from '../utils/i18n'
import { ZUI, definePage } from '../utils/zos'

// дни недели: сколько угодно, от одного до всех семи
Page(definePage({
	state: { cfg: null, mask: 0, tiles: [], info: null, done: false },

	onInit() {
		this.state.cfg = gd().days
		this.state.mask = this.state.cfg ? this.state.cfg.mask & 127 : 0
		this.state.tiles = []
		this.state.done = false
	},

	build() {
		hideStatusBar()
		if (!this.state.cfg) {
			back()
			return
		}
		const ui = new Layer()
		label(ui, 50, 22, W - 100, 32, t('weekDays'), 24, C.text, ZUI.align.CENTER_H)
		const gap = 4
		const tw = Math.floor((W - PAD * 2 - gap * 6) / 7)
		for (let i = 0; i < 7; i++) {
			this.state.tiles.push(tile(ui, PAD + i * (tw + gap), 72, tw, 92, wdName(i), () => this.toggle(i), C.card, 19))
		}
		this.state.info = label(ui, PAD, 176, W - PAD * 2, 30, '', 20, C.dim, ZUI.align.CENTER_H)
		const half = Math.floor((W - PAD * 2 - 8) / 2)
		button(ui, PAD, 214, half, 44, t('workDays'), () => this.set(WORK_DAYS), C.ctl, C.accentPress, 20)
		button(ui, PAD + half + 8, 214, half, 44, t('everyDay'), () => this.set(ALL_DAYS), C.ctl, C.accentPress, 20)
		button(ui, 60, 290, W - 120, 52, t('done'), () => this.finish(), C.ok, 0x1f8a3b, 26)
		this.refresh()
	},

	toggle(i) {
		this.state.mask ^= 1 << i
		this.refresh()
	},

	set(mask) {
		this.state.mask = mask
		this.refresh()
	},

	refresh() {
		const m = this.state.mask
		this.state.tiles.forEach((t, i) => t.setColor((m >> i) & 1 ? C.accent : C.card))
		this.state.info.setProperty(ZUI.prop.TEXT, daysLabel(m))
	},

	finish() {
		if (this.state.done) return
		if (!this.state.mask) {
			this.state.info.setProperty(ZUI.prop.TEXT, t('pickDay'))
			return
		}
		this.state.done = true
		this.state.cfg.onDone(this.state.mask)
		back()
	}
}))
