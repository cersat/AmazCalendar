import { W, PAD, C, hideStatusBar, Layer, button, label, tail, textOn } from '../utils/ui'
import { gd, store } from '../utils/store'
import { dayOccurrences, layoutLanes, dowOf, WD, MON, hhmmMs } from '../utils/cal'
import { openEvent, openNew } from '../utils/nav'
import { todayParts, nowDate } from '../utils/time'
import { ZUI, definePage } from '../utils/zos'

const TOP_Y = 60
const HOUR_H = 20 // 16 часов помещаются на экран без прокрутки
const GX = 34
const GW = W - GX - 12

Page(definePage({
	state: { content: null, title: null },

	onInit() {
		if (!gd().view) gd().view = todayParts()
	},

	build() {
		hideStatusBar()
		const head = new Layer()
		this.state.title = label(head, 46, 14, 200, 40, '', 22, C.text, ZUI.align.LEFT)
		button(head, 256, 14, 44, 40, '+', () => this.add(), C.accent, C.accentPress, 30)
		this.state.content = new Layer()
		this.render()
	},

	add() {
		const v = gd().view
		openNew(v.y, v.m, v.d)
	},

	render() {
		const v = gd().view
		const ui = this.state.content
		ui.clear()
		this.state.title.setProperty(ZUI.prop.TEXT, WD[dowOf(v.y, v.m, v.d)] + ' ' + v.d + ' ' + MON[v.m - 1])

		for (let h = 0; h <= 24; h++) {
			const y = TOP_Y + h * HOUR_H
			ui.add(ZUI.widget.FILL_RECT, { x: GX, y, w: GW, h: 1, color: C.line })
			if (h < 24) label(ui, 0, y - 1, GX - 4, 16, String(h), 13, C.dim, ZUI.align.RIGHT)
		}

		const occ = layoutLanes(dayOccurrences(store(), v.y, v.m, v.d))
		occ.forEach((o) => {
			const lw = Math.floor(GW / o.lanes)
			const x = GX + o.lane * lw + 1
			const y = TOP_Y + Math.round((o.a * HOUR_H) / 60)
			const h = Math.max(12, Math.round(((o.b - o.a) * HOUR_H) / 60) - 1)
			const open = () => openEvent(o.ev)
			const rect = ui.add(ZUI.widget.FILL_RECT, { x, y, w: lw - 2, h, radius: 5, color: o.g.c })
			const tall = h >= 38
			const txt = label(
				ui,
				x + 3,
				y,
				lw - 8,
				h,
				tall ? o.ev.n + '\n' + hhmmMs(o.s) + '-' + hhmmMs(o.e) : o.ev.n,
				h >= 22 ? 16 : 13,
				textOn(o.g.c),
				ZUI.align.LEFT,
				tall ? ZUI.text_style.WRAP : ZUI.text_style.ELLIPSIS
			)
			rect.addEventListener(ZUI.event.CLICK_UP, open)
			txt.addEventListener(ZUI.event.CLICK_UP, open)
		})

		const t = todayParts()
		if (t.y === v.y && t.m === v.m && t.d === v.d) {
			const n = nowDate()
			const ny = TOP_Y + Math.round(((n.getHours() * 60 + n.getMinutes()) * HOUR_H) / 60)
			ui.add(ZUI.widget.FILL_RECT, { x: GX - 6, y: ny, w: GW + 6, h: 2, color: C.now })
		}
		tail(ui, TOP_Y + 24 * HOUR_H, 70)
	}
}))
