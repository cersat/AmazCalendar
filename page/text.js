import { W, PAD, C, hideStatusBar, Layer, button, back, label } from '../utils/ui'
import { gd } from '../utils/store'
import { ZUI, definePage } from '../utils/zos'

// клавиши-символы занимают ячейки 0..32, служебные всегда в 33..35
const LETTERS = {
	ru: 'йцукенгшщзхъфывапролджэячсмитьбюё'.split(''),
	en: 'qwertyuiopasdfghjklzxcvbnm.,?!\'-:'.split(''),
	num: '1234567890.,?!-+=/():;"@#%*_~&\'<>'.split('')
}

const LAYOUTS = [
	{ keys: LETTERS.ru, next: 'EN' },
	{ keys: LETTERS.en, next: '123' },
	{ keys: LETTERS.num, next: 'РУ' }
]

const COLS = 6
const GRID_X = 6
const GRID_Y = 92
const KEY_W = Math.floor((W - GRID_X * 2) / COLS)
const KEY_H = 48

function cellPos(i) {
	return {
		x: GRID_X + (i % COLS) * KEY_W + 2,
		y: GRID_Y + Math.floor(i / COLS) * KEY_H + 2
	}
}

Page(definePage({
	state: {
		cfg: null,
		text: '',
		layout: 0,
		preview: null,
		sets: [],
		done: false
	},

	onInit() {
		const cfg = gd().text
		this.state.cfg = cfg
		this.state.text = cfg ? cfg.value || '' : ''
		this.state.layout = 0
		this.state.sets = []
		this.state.done = false
	},

	build() {
		hideStatusBar()
		if (!this.state.cfg) {
			back()
			return
		}
		const ui = new Layer()
		label(ui, 60, 8, W - 120, 24, this.state.cfg.title || '', 16, C.dim, ZUI.align.CENTER_H)

		ui.add(ZUI.widget.FILL_RECT, {
			x: PAD + 4,
			y: 36,
			w: W - PAD * 2 - 8 - 92,
			h: 48,
			radius: 12,
			color: C.card
		})
		this.state.preview = ui.add(ZUI.widget.TEXT, {
			x: PAD + 14,
			y: 36,
			w: W - PAD * 2 - 28 - 92,
			h: 48,
			color: C.text,
			text_size: 22,
			align_h: ZUI.align.RIGHT,
			align_v: ZUI.align.CENTER_V,
			text: '|'
		})
		button(ui, W - PAD - 4 - 86, 36, 86, 48, 'OK', () => this.finish(), C.accent, C.accentPress, 22)

		LAYOUTS.forEach((layout, li) => {
			const set = new Layer()
			layout.keys.forEach((ch, i) => {
				const p = cellPos(i)
				button(set, p.x, p.y, KEY_W - 4, KEY_H - 4, ch, () => this.type(ch), C.card, C.accentPress, 26)
			})
			this.addControls(set, 33, layout.next)
			if (li !== 0) this.showSet(set, false)
			this.state.sets.push(set)
		})
		this.updatePreview()
	},

	addControls(set, start, nextLabel) {
		let p = cellPos(start)
		button(set, p.x, p.y, KEY_W - 4, KEY_H - 4, 'DEL', () => this.backspace(), C.ctl, C.accentPress, 20)
		p = cellPos(start + 1)
		button(set, p.x, p.y, KEY_W - 4, KEY_H - 4, '', () => this.space(), C.ctl, C.accentPress, 20)
		p = cellPos(start + 2)
		button(set, p.x, p.y, KEY_W - 4, KEY_H - 4, nextLabel, () => this.switchLayout(), C.ctl, C.accentPress, 20)
	},

	showSet(set, visible) {
		set.items.forEach((w) => w.setProperty(ZUI.prop.VISIBLE, visible))
	},

	type(ch) {
		let t = this.state.text
		const max = this.state.cfg.max || 60
		if (t.length >= max) return
		// заглавная в начале и после конца предложения
		const cap = t.length === 0 || /[.!?]\s$/.test(t)
		t += cap ? ch.toUpperCase() : ch
		this.state.text = t
		this.updatePreview()
	},

	backspace() {
		this.state.text = this.state.text.slice(0, -1)
		this.updatePreview()
	},

	space() {
		const t = this.state.text
		if (t.length && t[t.length - 1] !== ' ') this.state.text = t + ' '
		this.updatePreview()
	},

	switchLayout() {
		const sets = this.state.sets
		this.showSet(sets[this.state.layout], false)
		this.state.layout = (this.state.layout + 1) % LAYOUTS.length
		this.showSet(sets[this.state.layout], true)
	},

	updatePreview() {
		const t = this.state.text
		// в поле влезает ~16 символов — показываем хвост
		const tail = t.length > 16 ? '..' + t.slice(-15) : t
		this.state.preview.setProperty(ZUI.prop.TEXT, tail + '|')
	},

	finish() {
		const v = this.state.text.trim()
		if (!v || this.state.done) return
		this.state.done = true
		this.state.cfg.onDone(v)
		back()
	}
}))
