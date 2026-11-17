export const { width: W, height: H } = hmSetting.getDeviceInfo()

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
	if (typeof hmUI.setStatusBarVisible === 'function') {
		hmUI.setStatusBarVisible(false)
	}
}

// набор виджетов, который можно разом снести и нарисовать заново
export class Layer {
	constructor() {
		this.items = []
	}
	add(type, opts) {
		const w = hmUI.createWidget(type, opts)
		this.items.push(w)
		return w
	}
	clear() {
		this.items.forEach((w) => hmUI.deleteWidget(w))
		this.items = []
	}
}

// переход назад чуть позже: страница не должна рушиться прямо внутри обработчика своей кнопки
export function back() {
	setTimeout(() => hmApp.goBack(), 40)
}

export function textOn(color) {
	const r = (color >> 16) & 255
	const g = (color >> 8) & 255
	const b = color & 255
	return r * 0.299 + g * 0.587 + b * 0.114 > 150 ? 0x000000 : 0xffffff
}

export function label(layer, x, y, w, h, text, size, color, align, style) {
	return layer.add(hmUI.widget.TEXT, {
		x,
		y,
		w,
		h,
		color: color === undefined ? C.text : color,
		text_size: size || 22,
		align_h: align === undefined ? hmUI.align.LEFT : align,
		align_v: hmUI.align.CENTER_V,
		text_style: style === undefined ? hmUI.text_style.ELLIPSIS : style,
		text
	})
}

export function button(layer, x, y, w, h, text, fn, color, pressColor, size) {
	return layer.add(hmUI.widget.BUTTON, {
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

// плитка: цветной прямоугольник + текст, оба ловят тап; цвет и текст можно менять на лету
export function tile(layer, x, y, w, h, text, fn, color, size, textColor) {
	const rect = layer.add(hmUI.widget.FILL_RECT, {
		x,
		y,
		w,
		h,
		radius: 12,
		color: color === undefined ? C.card : color
	})
	const txt = label(layer, x + 4, y, w - 8, h, text, size || 22, textColor, hmUI.align.CENTER_H)
	if (fn) {
		rect.addEventListener(hmUI.event.CLICK_UP, fn)
		txt.addEventListener(hmUI.event.CLICK_UP, fn)
	}
	return {
		rect,
		txt,
		setColor(c) {
			rect.setProperty(hmUI.prop.COLOR, c)
		},
		setText(t) {
			txt.setProperty(hmUI.prop.TEXT, t)
		},
		setTextColor(c) {
			txt.setProperty(hmUI.prop.COLOR, c)
		}
	}
}

// пустой «хвост» страницы, чтобы последний ряд не прилипал к краю при прокрутке
export function tail(layer, y, h) {
	layer.add(hmUI.widget.FILL_RECT, { x: 0, y, w: W, h: h || 60, color: C.bg })
}

export function flash(layer, text, color) {
	return label(layer, PAD, TOP + 2, W - PAD * 2, 30, text, 18, color || C.danger, hmUI.align.CENTER_H)
}
