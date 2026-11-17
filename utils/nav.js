import { gd, store } from './store'
import { dowOf, mondayOf } from './cal'
import { nowDate } from './time'

// страницы общаются через globalData: перед переходом кладём «черновик», страница его читает

export function openEvent(ev) {
	gd().draft = { ev: Object.assign({}, ev), isNew: false }
	hmApp.gotoPage({ url: 'page/event' })
}

export function openNew(y, m, d) {
	const s = store()
	if (!s.groups.length) {
		// событию нужна группа: сначала создаём её
		gd().sel = { mode: 'manage', hint: 'Сначала создай группу' }
		hmApp.gotoPage({ url: 'page/groups' })
		return
	}
	const now = nowDate()
	let st = 540
	if (now.getFullYear() === y && now.getMonth() + 1 === m && now.getDate() === d) {
		st = Math.min((now.getHours() + 1) * 60, 22 * 60)
	}
	const known = s.groups.some((g) => g.id === s.last)
	gd().draft = {
		isNew: true,
		ev: { n: 'Событие', g: known ? s.last : s.groups[0].id, s: st, e: Math.min(st + 60, 1439), y, m, d, wd: 1 << dowOf(y, m, d) }
	}
	hmApp.gotoPage({ url: 'page/event' })
}

export function openDay(a) {
	gd().view = { y: a.y, m: a.m, d: a.d }
	hmApp.gotoPage({ url: 'page/day' })
}

export function openWeek(a) {
	gd().week = mondayOf(a)
	gd().weekIdx = null
	hmApp.gotoPage({ url: 'page/week' })
}

// выбор одного значения из списка (цвет, повтор...) тоже крутилкой
export function pickTile(cfg) {
	openWheel({
		title: cfg.title,
		fields: [{ label: '', items: cfg.items, value: cfg.value, cyclic: cfg.items.length >= 8 }],
		onDone: (v) => cfg.onPick(v[0])
	})
}

export function askText(cfg) {
	gd().text = cfg
	hmApp.gotoPage({ url: 'page/text' })
}

export function openWheel(cfg) {
	cfg.values = cfg.fields.map((f) => f.value)
	gd().wheel = cfg
	hmApp.gotoPage({ url: 'page/wheel' })
}

export function openDays(cfg) {
	gd().days = cfg
	hmApp.gotoPage({ url: 'page/days' })
}
