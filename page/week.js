import { W, H, C, hideStatusBar, Layer, button, label } from '../utils/ui'
import { gd, store } from '../utils/store'
import { dayOccurrences, layoutLanes, mergeBlocks, addDays, mondayOf, wdName, monName } from '../utils/cal'
import { openDay, openNew } from '../utils/nav'
import { todayParts, nowDate } from '../utils/time'
import { ZUI, definePage } from '../utils/zos'

const X0 = 14
const COL_W = 44
const LABEL_Y = 58
const GRID_Y = 92
const GRID_H = 252
const HOUR_H = GRID_H / 24

const BACK = 4 // недель назад от текущей
const AHEAD = 26 // недель вперёд
const PAGES = BACK + 1 + AHEAD
const KEEP = 1 // нарисованными остаются открытая страница и по одной с каждой стороны
const BUDGET = 14 // виджетов за один такт: рисуем и стираем порциями, чтобы экран не замирал
const TICK_MS = 90
const MERGE_GAP = 8 // минут
const TAP_SLOP = 10 // пикселей: дальше палец уехал — это свайп, а не тап

// неделя = страница, листается вверх/вниз. Каждая страница — очередь маленьких заданий;
// за такт выполняется не больше BUDGET виджетов, сначала для открытой страницы, потом для соседних.
// Ушедшие страницы стираются так же порциями. Опрос номера страницы и рисование — один таймер.
Page(definePage({
	state: { pages: {}, dying: [], timer: null, cur: BACK, base: null, press: null },

	onInit() {
		this.state.pages = {}
		this.state.dying = []
		this.state.press = null
		this.state.base = mondayOf(todayParts())
		this.state.cur = typeof gd().weekIdx === 'number' ? gd().weekIdx : BACK
	},

	build() {
		hideStatusBar()
		ZUI.setScrollView(true, H, PAGES, true)
		this.settle()
		this.work(40) // каркас открытой недели сразу, остальное доедет по тактам
		if (this.state.cur > 0) ZUI.scrollToPage(this.state.cur, false)
		this.state.timer = setInterval(() => this.tick(), TICK_MS)
	},

	onDestroy() {
		if (this.state.timer) clearInterval(this.state.timer)
	},

	tick() {
		let p
		try {
			p = ZUI.getScrollCurrentPage()
		} catch (e) {
			return
		}
		if (typeof p === 'number' && p >= 0 && p < PAGES && p !== this.state.cur) {
			this.state.cur = p
			gd().weekIdx = p
		}
		this.settle()
		this.work(BUDGET)
	},

	// какие страницы нужны сейчас: открытая и соседние; остальные уходят на стирание
	settle() {
		const st = this.state
		const p = st.cur
		;[p, p + 1, p - 1].forEach((i) => {
			if (i >= 0 && i < PAGES && !st.pages[i]) {
				const ui = new Layer()
				st.pages[i] = { ui, jobs: this.jobs(ui, addDays(st.base, (i - BACK) * 7), i * H) }
			}
		})
		Object.keys(st.pages).forEach((key) => {
			if (Math.abs(parseInt(key, 10) - p) > KEEP) {
				st.dying.push(st.pages[key].ui)
				delete st.pages[key]
			}
		})
	},

	work(budget) {
		const st = this.state
		const run = (i) => {
			const pg = st.pages[i]
			while (pg && pg.jobs.length && budget > 0) budget -= pg.jobs.shift()()
		}
		run(st.cur) // сначала то, что на экране
		while (st.dying.length && budget > 0) {
			// потом стираем ушедшие, чтобы живых виджетов не копилось
			const ui = st.dying[0]
			const part = ui.items.splice(0, budget)
			part.forEach((w) => ZUI.deleteWidget(w))
			budget -= part.length
			if (!ui.items.length) st.dying.shift()
		}
		run(st.cur + 1) // и только потом соседние
		run(st.cur - 1)
	},

	// задания недели по порядку слоёв: шапка, колонки, рисочки, события по дням; каждое возвращает число созданных виджетов
	jobs(ui, mon, y0) {
		const sun = addDays(mon, 6)
		const today = todayParts()
		const gy = y0 + GRID_Y
		const jobs = []

		jobs.push(() => {
			label(ui, 46, y0 + 14, 200, 40, mon.d + ' ' + monName(mon.m) + ' - ' + sun.d + ' ' + monName(sun.m), 20, C.text, ZUI.align.LEFT)
			button(ui, 258, y0 + 16, 50, 40, '+', () => this.add(), C.accent, C.accentPress, 30)
			return 2
		})

		for (let i = 0; i < 7; i++) {
			const a = addDays(mon, i)
			jobs.push(() => {
				const x = X0 + i * COL_W
				const isToday = a.y === today.y && a.m === today.m && a.d === today.d
				const open = () => openDay(a)
				const head = label(ui, x, y0 + LABEL_Y, COL_W - 2, 32, wdName(i) + '\n' + a.d, 14, isToday ? C.accent : C.dim, ZUI.align.CENTER_H, ZUI.text_style.WRAP)
				const bg = ui.add(ZUI.widget.FILL_RECT, { x, y: gy, w: COL_W - 2, h: GRID_H, radius: 6, color: C.card })
				this.tappable(head, open)
				this.tappable(bg, open)
				return 2
			})
		}

		// рисочки каждые 3 часа одной линией через всю неделю
		jobs.push(() => {
			for (let h = 3; h < 24; h += 3) {
				ui.add(ZUI.widget.FILL_RECT, { x: X0 + 2, y: gy + Math.round(h * HOUR_H), w: COL_W * 7 - 6, h: 1, color: 0x3a3a3c })
			}
			return 7
		})

		for (let i = 0; i < 7; i++) {
			const a = addDays(mon, i)
			jobs.push(() => {
				const x = X0 + i * COL_W
				const open = () => openDay(a)
				let n = 0
				layoutLanes(mergeBlocks(dayOccurrences(store(), a.y, a.m, a.d), MERGE_GAP)).forEach((o) => {
					const lw = Math.floor((COL_W - 6) / o.lanes)
					const r = ui.add(ZUI.widget.FILL_RECT, {
						x: x + 2 + o.lane * lw,
						y: gy + Math.round((o.a * HOUR_H) / 60),
						w: lw - 1,
						h: Math.max(3, Math.round(((o.b - o.a) * HOUR_H) / 60)),
						radius: 3,
						color: o.g.c
					})
					this.tappable(r, open)
					n++
				})
				if (a.y === today.y && a.m === today.m && a.d === today.d) {
					const t = nowDate()
					const ny = gy + Math.round(((t.getHours() * 60 + t.getMinutes()) * HOUR_H) / 60)
					this.tappable(ui.add(ZUI.widget.FILL_RECT, { x, y: ny, w: COL_W - 2, h: 2, color: C.now }), open)
					n++
				}
				return n
			})
		}
		return jobs
	},

	// тап по колонке открывает день, свайп по ней — нет: система шлёт CLICK_UP и после перетаскивания
	tappable(w, open) {
		const st = this.state
		w.addEventListener(ZUI.event.CLICK_DOWN, (info) => {
			st.press = { y: info && typeof info.y === 'number' ? info.y : null, lastY: null, moved: 0, page: this.page() }
		})
		w.addEventListener(ZUI.event.MOVE, (info) => {
			const p = st.press
			if (!p || !info || typeof info.y !== 'number') return
			if (p.lastY !== null) p.moved += Math.abs(info.y - p.lastY)
			p.lastY = info.y
		})
		w.addEventListener(ZUI.event.CLICK_UP, (info) => {
			const p = st.press
			st.press = null
			if (!p || p.moved > TAP_SLOP || this.page() !== p.page) return
			if (p.y !== null && info && typeof info.y === 'number' && Math.abs(info.y - p.y) > TAP_SLOP) return
			open()
		})
		return w
	},

	page() {
		try {
			return ZUI.getScrollCurrentPage()
		} catch (e) {
			return this.state.cur
		}
	},

	add() {
		const t = todayParts()
		openNew(t.y, t.m, t.d)
	}
}))
