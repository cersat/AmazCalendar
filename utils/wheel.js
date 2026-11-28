import { C, textOn } from './ui'
import { ZUI } from './zos'

// крутилка из обычных виджетов: окно из нескольких строк, значение в центре.
// Тянешь вверх/вниз пальцем или тапаешь по соседней строке — она встаёт в центр.
// opts: items [{label, value, color?}], index, slots, itemH, textSize, cyclic, step, onChange()
export function createWheel(layer, x, y, w, opts) {
	const items = opts.items
	const n = items.length
	const slots = opts.slots || 5
	const mid = Math.floor(slots / 2)
	const ih = opts.itemH || 46
	const cyc = opts.cyclic !== undefined ? opts.cyclic : n >= 12
	const step = opts.step || (n > 24 ? 14 : 22)
	const size = opts.textSize || 28
	const st = { index: Math.max(0, Math.min(n - 1, opts.index || 0)), acc: 0, total: 0, lastY: null }
	const rects = []
	const texts = []

	const itemAt = (i) => {
		if (cyc) return items[((i % n) + n) % n]
		return i >= 0 && i < n ? items[i] : null
	}

	const dimColor = (k) => {
		const d = Math.abs(k - mid)
		return d === 0 ? C.text : d === 1 ? 0xc8c8c8 : 0x8a8a8e
	}

	const render = () => {
		for (let k = 0; k < slots; k++) {
			const it = itemAt(st.index + k - mid)
			if (!it) {
				rects[k].setProperty(ZUI.prop.COLOR, C.bg)
				texts[k].setProperty(ZUI.prop.TEXT, '')
			} else if (it.color !== undefined) {
				rects[k].setProperty(ZUI.prop.COLOR, it.color)
				texts[k].setProperty(ZUI.prop.TEXT, it.label)
				texts[k].setProperty(ZUI.prop.COLOR, textOn(it.color))
			} else {
				rects[k].setProperty(ZUI.prop.COLOR, k === mid ? 0x2c2c2e : C.card)
				texts[k].setProperty(ZUI.prop.TEXT, it.label)
				texts[k].setProperty(ZUI.prop.COLOR, dimColor(k))
			}
		}
	}

	const move = (d) => {
		if (!d) return
		st.index = cyc ? (((st.index + d) % n) + n) % n : Math.max(0, Math.min(n - 1, st.index + d))
		render()
		opts.onChange && opts.onChange()
	}

	// рамка выбранной строки лежит под строками, чтобы не перехватывать касания
	layer.add(ZUI.widget.FILL_RECT, { x: x - 3, y: y + mid * ih - 3, w: w + 6, h: ih - 2 + 6, radius: 14, color: C.accent })

	const onDown = (info) => {
		st.lastY = info && typeof info.y === 'number' ? info.y : null
		st.acc = 0
		st.total = 0
	}
	const onMove = (info) => {
		if (!info || typeof info.y !== 'number') return
		if (st.lastY === null) {
			st.lastY = info.y
			return
		}
		const dy = info.y - st.lastY
		st.lastY = info.y
		st.total += Math.abs(dy)
		st.acc += dy
		const s = Math.trunc(st.acc / step)
		if (s) {
			st.acc -= s * step
			move(-s)
		}
	}

	for (let k = 0; k < slots; k++) {
		const ry = y + k * ih
		const rect = layer.add(ZUI.widget.FILL_RECT, { x, y: ry, w, h: ih - 2, radius: 12, color: C.card })
		const txt = layer.add(ZUI.widget.TEXT, {
			x: x + 4,
			y: ry,
			w: w - 8,
			h: ih - 2,
			color: C.text,
			text_size: size,
			align_h: ZUI.align.CENTER_H,
			align_v: ZUI.align.CENTER_V,
			text_style: ZUI.text_style.ELLIPSIS,
			text: ''
		})
		const onUp = () => {
			if (st.total < 8) move(k - mid)
			st.total = 0
			st.lastY = null
		}
		;[rect, txt].forEach((wd) => {
			wd.addEventListener(ZUI.event.CLICK_DOWN, onDown)
			wd.addEventListener(ZUI.event.MOVE, onMove)
			wd.addEventListener(ZUI.event.CLICK_UP, onUp)
		})
		rects.push(rect)
		texts.push(txt)
	}
	render()

	return {
		item: () => items[st.index],
		slotTop: y,
		height: slots * ih
	}
}
