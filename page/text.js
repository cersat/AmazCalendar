import { W, PAD, C, hideStatusBar, Layer, back, label } from '../utils/ui'
import { gd } from '../utils/store'
import { ZUI, definePage } from '../utils/zos'
import { getText } from '../lib/amazkeyboard'
import { getLang } from '../utils/i18n'

Page(definePage({
	state: {
		cfg: null,
		kb: null,
		preview: null,
		done: false
	},

	onInit() {
		this.state.cfg = gd().text
		this.state.kb = null
		this.state.done = false
	},

	build() {
		hideStatusBar()
		const cfg = this.state.cfg
		if (!cfg) {
			back()
			return
		}
		const ui = new Layer()
		label(ui, 60, 8, W - 120, 24, cfg.title || '', 16, C.dim, ZUI.align.CENTER_H)

		ui.add(ZUI.widget.FILL_RECT, {
			x: PAD + 4,
			y: 36,
			w: W - PAD * 2 - 8,
			h: 48,
			radius: 12,
			color: C.card
		})
		this.state.preview = ui.add(ZUI.widget.TEXT, {
			x: PAD + 14,
			y: 36,
			w: W - PAD * 2 - 28,
			h: 48,
			color: C.text,
			text_size: 22,
			align_h: ZUI.align.RIGHT,
			align_v: ZUI.align.CENTER_V,
			text: '|'
		})

		this.state.kb = getText({
			hmUI: ZUI,
			x: 6,
			y: 92,
			w: W - 12,
			h: 288,
			text: cfg.value || '',
			maxLen: cfg.max || 60,
			languages: getLang() === 'ru' ? ['ru', 'en'] : ['en', 'ru'],
			sendLabel: 'OK',
			onChange: (t) => this.show(t),
			onSend: (t) => this.finish(t)
		})
		this.show(this.state.kb.getValue())
	},

	show(t) {
		// в поле влезает ~22 символа — показываем хвост
		const tail = t.length > 22 ? '..' + t.slice(-21) : t
		this.state.preview.setProperty(ZUI.prop.TEXT, tail + '|')
	},

	finish(text) {
		const v = text.trim()
		if (!v || this.state.done) return
		this.state.done = true
		this.state.cfg.onDone(v)
		back()
	}
}))
