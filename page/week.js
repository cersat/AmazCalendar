import { W, H, C, hideStatusBar, Layer, button, label } from '../utils/ui'
import { gd, store } from '../utils/store'
import { dayOccurrences, layoutLanes, addDays, mondayOf, WD, MON } from '../utils/cal'
import { openDay, openNew } from '../utils/nav'
import { todayParts, nowDate } from '../utils/time'

const X0 = 14
const COL_W = 44
const LABEL_Y = 58
const GRID_Y = 92
const GRID_H = 252
const HOUR_H = GRID_H / 24

const BACK = 4 // недель назад от текущей
const AHEAD = 26 // недель вперёд
const PAGES = BACK + 1 + AHEAD
const KEEP = 2 // страниц по обе стороны от открытой остаётся нарисованными

// неделя = страница, листается вверх/вниз. Рисуем лениво: сначала только открытую, соседние — по одной за такт.
// Ничего не пересобираем и не прыгаем: так экран не зависает, даже если опрос страницы поведёт себя странно.
Page({
	state: { pages: {}, timer: null, cur: BACK, base: null },

	onInit() {
		this.state.pages = {}
		this.state.base = mondayOf(todayParts())
		this.state.cur = typeof gd().weekIdx === 'number' ? gd().weekIdx : BACK
	},

	build() {
		hideStatusBar()
		hmUI.setScrollView(true, H, PAGES, true)
		this.ensure(this.state.cur)
		if (this.state.cur > 0) hmUI.scrollToPage(this.state.cur, false)
		this.state.timer = setInterval(() => this.poll(), 400)
	},

	onDestroy() {
		if (this.state.timer) clearInterval(this.state.timer)
	},

	poll() {
		let p
		try {
			p = hmUI.getScrollCurrentPage()
		} catch (e) {
			return
		}
		if (typeof p !== 'number' || p < 0 || p >= PAGES) return
		this.state.cur = p
		gd().weekIdx = p
		// не больше одной новой страницы за такт
		const order = [p, p + 1, p - 1]
		for (let k = 0; k < order.length; k++) {
			const i = order[k]
			if (i >= 0 && i < PAGES && !this.state.pages[i]) {
				this.ensure(i)
				break
			}
		}
		Object.keys(this.state.pages).forEach((key) => {
			if (Math.abs(parseInt(key, 10) - p) > KEEP) {
				this.state.pages[key].clear()
				delete this.state.pages[key]
			}
		})
	},

	ensure(i) {
		if (this.state.pages[i]) return
		const ui = new Layer()
		this.state.pages[i] = ui
		this.drawWeek(ui, addDays(this.state.base, (i - BACK) * 7), i * H)
	},

	drawWeek(ui, mon, y0) {
		const sun = addDays(mon, 6)
		label(ui, 46, y0 + 14, 200, 40, mon.d + ' ' + MON[mon.m - 1] + ' - ' + sun.d + ' ' + MON[sun.m - 1], 20, C.text, hmUI.align.LEFT)
		button(ui, 258, y0 + 16, 50, 40, '+', () => this.add(), C.accent, C.accentPress, 30)

		const today = todayParts()
		const s = store()
		const gy = y0 + GRID_Y

		for (let i = 0; i < 7; i++) {
			const a = addDays(mon, i)
			const x = X0 + i * COL_W
			const isToday = a.y === today.y && a.m === today.m && a.d === today.d
			const open = () => openDay(a)
			const head = label(ui, x, y0 + LABEL_Y, COL_W - 2, 32, WD[i] + '\n' + a.d, 14, isToday ? C.accent : C.dim, hmUI.align.CENTER_H, hmUI.text_style.WRAP)
			const bg = ui.add(hmUI.widget.FILL_RECT, { x, y: gy, w: COL_W - 2, h: GRID_H, radius: 6, color: C.card })
			head.addEventListener(hmUI.event.CLICK_UP, open)
			bg.addEventListener(hmUI.event.CLICK_UP, open)
		}

		// рисочки каждые 3 часа одной линией через всю неделю
		for (let h = 3; h < 24; h += 3) {
			ui.add(hmUI.widget.FILL_RECT, { x: X0 + 2, y: gy + Math.round(h * HOUR_H), w: COL_W * 7 - 6, h: 1, color: 0x3a3a3c })
		}

		for (let i = 0; i < 7; i++) {
			const a = addDays(mon, i)
			const x = X0 + i * COL_W
			const isToday = a.y === today.y && a.m === today.m && a.d === today.d
			const open = () => openDay(a)
			layoutLanes(dayOccurrences(s, a.y, a.m, a.d)).forEach((o) => {
				const lw = Math.floor((COL_W - 6) / o.lanes)
				const r = ui.add(hmUI.widget.FILL_RECT, {
					x: x + 2 + o.lane * lw,
					y: gy + Math.round((o.a * HOUR_H) / 60),
					w: lw - 1,
					h: Math.max(3, Math.round(((o.b - o.a) * HOUR_H) / 60)),
					radius: 3,
					color: o.g.c
				})
				r.addEventListener(hmUI.event.CLICK_UP, open)
			})
			if (isToday) {
				const n = nowDate()
				const ny = gy + Math.round(((n.getHours() * 60 + n.getMinutes()) * HOUR_H) / 60)
				const line = ui.add(hmUI.widget.FILL_RECT, { x, y: ny, w: COL_W - 2, h: 2, color: C.now })
				line.addEventListener(hmUI.event.CLICK_UP, open)
			}
		}
	},

	add() {
		const t = todayParts()
		openNew(t.y, t.m, t.d)
	}
})
