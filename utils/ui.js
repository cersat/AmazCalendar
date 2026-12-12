import { ZUI, W, H, goBack } from './zos'

export { W, H }

// экран GTS 4 mini скруглён — контент держим подальше от углов
export const PAD = 14
export const TOP = 24

export const C = {
	bg: 0x000000,
	card: 0x1c1c1e,
	cardPress: 0x3a3a3c,
	ctl: 0x3a3a3c,
	accent: 0x2ea6ff,
	accentPress: 0x1b6fb0,
	text: 0xffffff,
	dim: 0x8e8e93,
	line: 0x2a2a2c,
	danger: 0xff453a,
	dangerBg: 0x4a1a18,
	ok: 0x30d158,
	now: 0xff3b30
}

export function hideStatusBar() {
	if (typeof ZUI.setStatusBarVisible === 'function') {
		ZUI.setStatusBarVisible(false)
	}
}

// набор виджетов, который можно разом снести и нарисовать заново
export class Layer {
	constructor() {
		this.items = []
	}
	add(type, opts) {
		const w = ZUI.createWidget(type, opts)
		this.items.push(w)
		return w
	}
	clear() {
		this.items.forEach((w) => ZUI.deleteWidget(w))
		this.items = []
	}
}

// переход назад чуть позже: страница не должна рушиться прямо внутри обработчика своей кнопки
export function back() {
	setTimeout(() => goBack(), 40)
}

export function textOn(color) {
	const r = (color >> 16) & 255
	const g = (color >> 8) & 255
	const b = color & 255
	return r * 0.299 + g * 0.587 + b * 0.114 > 150 ? 0x000000 : 0xffffff
}

export function label(layer, x, y, w, h, text, size, color, align, style) {
	return layer.add(ZUI.widget.TEXT, {
		x,
		y,
		w,
		h,
		color: color === undefined ? C.text : color,
		text_size: size || 22,
		align_h: align === undefined ? ZUI.align.LEFT : align,
		align_v: ZUI.align.CENTER_V,
		text_style: style === undefined ? ZUI.text_style.ELLIPSIS : style,
		text
	})
}

export function button(layer, x, y, w, h, text, fn, color, pressColor, size) {
	return layer.add(ZUI.widget.BUTTON, {
		x,
		y,
		w,
		h,
		radius: 14,
		normal_color: color === undefined ? C.card : color,
		press_color: pressColor === undefined ? C.cardPress : pressColor,
		text,
		text_size: size || 24,
		color: C.text,
		click_func: fn
	})
}

const TAP_SLOP = 10 // пикселей: дальше палец уехал — это прокрутка, а не тап

// тап по виджетам: система шлёт CLICK_UP и после прокрутки страницы, такой CLICK_UP не считается
export function onTap(widgets, fn) {
	let press = null
	const y = (info) => (info && typeof info.y === 'number' ? info.y : null)
	widgets.forEach((w) => {
		w.addEventListener(ZUI.event.CLICK_DOWN, (info) => {
			press = { y: y(info), lastY: null, moved: 0 }
		})
		w.addEventListener(ZUI.event.MOVE, (info) => {
			const v = y(info)
			if (!press || v === null) return
			if (press.lastY !== null) press.moved += Math.abs(v - press.lastY)
			press.lastY = v
		})
		w.addEventListener(ZUI.event.CLICK_UP, (info) => {
			const p = press
			press = null
			if (!p || p.moved > TAP_SLOP) return
			const v = y(info)
			if (p.y !== null && v !== null && Math.abs(v - p.y) > TAP_SLOP) return
			fn()
		})
	})
}

// плитка: цветной прямоугольник + текст, оба ловят тап; цвет и текст можно менять на лету
export function tile(layer, x, y, w, h, text, fn, color, size, textColor) {
	const rect = layer.add(ZUI.widget.FILL_RECT, {
		x,
		y,
		w,
		h,
		radius: 12,
		color: color === undefined ? C.card : color
	})
	const txt = label(layer, x + 4, y, w - 8, h, text, size || 22, textColor, ZUI.align.CENTER_H)
	if (fn) onTap([rect, txt], fn)
	return {
		rect,
		txt,
		setColor(c) {
			rect.setProperty(ZUI.prop.COLOR, c)
		},
		setText(t) {
			txt.setProperty(ZUI.prop.TEXT, t)
		},
		setTextColor(c) {
			txt.setProperty(ZUI.prop.COLOR, c)
		}
	}
}

// пустой «хвост» страницы, чтобы последний ряд не прилипал к краю при прокрутке
export function tail(layer, y, h) {
	layer.add(ZUI.widget.FILL_RECT, { x: 0, y, w: W, h: h || 60, color: C.bg })
}

export function flash(layer, text, color) {
	return label(layer, PAD, TOP + 2, W - PAD * 2, 30, text, 18, color || C.danger, ZUI.align.CENTER_H)
}
