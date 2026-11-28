import { W, PAD, C, hideStatusBar, Layer, tile, button, back, label, tail } from '../utils/ui'
import { gd, store } from '../utils/store'
import { sortedGroups, REP, fmtShift, PALETTE } from '../utils/cal'
import { ZUI, definePage, gotoPage } from '../utils/zos'

const ROW = 60
const GAP = 8

Page(definePage({
	state: { cfg: null, done: false },

	onInit() {
		this.state.cfg = gd().sel || { mode: 'manage' }
		this.state.done = false
	},

	build() {
		hideStatusBar()
		const cfg = this.state.cfg
		const s = store()
		const pickMode = cfg.mode === 'select'
		const ui = new Layer()
		label(ui, 44, 16, 170, 40, pickMode ? 'Выбери группу' : 'Группы', 22, C.text)
		button(ui, W - PAD - 30 - 56, 16, 56, 40, '+', () => this.create(), C.accent, C.accentPress, 30)

		const counts = {}
		s.events.forEach((e) => {
			counts[e.g] = (counts[e.g] || 0) + 1
		})

		let y = 66
		if (!s.groups.length) {
			label(ui, PAD, y + 20, W - PAD * 2, 90, (cfg.hint ? cfg.hint + '.\n' : '') + 'Групп нет. Жми + и создай: у каждой свой цвет и своё повторение.', 20, C.dim, ZUI.align.CENTER_H, ZUI.text_style.WRAP)
			y += 120
		}
		sortedGroups(s).forEach((g) => {
			const rw = pickMode ? W - PAD * 2 - 58 : W - PAD * 2
			const open = pickMode ? () => this.select(g.id) : () => this.edit(g)
			const rect = ui.add(ZUI.widget.FILL_RECT, { x: PAD, y, w: rw, h: ROW, radius: 12, color: C.card })
			const bar = ui.add(ZUI.widget.FILL_RECT, { x: PAD, y, w: 12, h: ROW, radius: 6, color: g.c })
			const name = label(ui, PAD + 20, y + 4, rw - 28, 30, (g.pin ? '* ' : '') + g.n, 22, C.text)
			const sub = label(ui, PAD + 20, y + 34, rw - 28, 22, REP[g.rep] + ', ' + fmtShift(g.shift) + ', событий: ' + (counts[g.id] || 0), 14, C.dim)
			;[rect, bar, name, sub].forEach((w) => w.addEventListener(ZUI.event.CLICK_UP, open))
			if (pickMode) tile(ui, PAD + rw + 6, y, 52, ROW, 'Изм', () => this.edit(g), C.ctl, 16)
			y += ROW + GAP
		})
		tail(ui, y, 70)
	},

	select(gid) {
		if (this.state.done) return
		this.state.done = true
		this.state.cfg.onSelect(gid)
		back()
	},

	edit(g) {
		gd().gdraft = { isNew: false, g: Object.assign({}, g) }
		gotoPage('page/group')
	},

	create() {
		const s = store()
		gd().gdraft = {
			isNew: true,
			g: { n: 'Группа', c: PALETTE[s.groups.length % PALETTE.length], shift: 0, rep: 'daily', pin: false }
		}
		gotoPage('page/group')
	}
}))
