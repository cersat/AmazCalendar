// хранение на часах: файл в папке данных приложения (UTF-16, как в шаблоне Zepp)
function ab2str(buf) {
	const a = new Uint16Array(buf)
	let s = ''
	for (let i = 0; i < a.length; i += 2048) {
		s += String.fromCharCode.apply(null, a.subarray(i, i + 2048))
	}
	return s
}

function str2ab(str) {
	const buf = new ArrayBuffer(str.length * 2)
	const v = new Uint16Array(buf)
	for (let i = 0; i < str.length; i++) v[i] = str.charCodeAt(i)
	return buf
}

export function readText(name) {
	try {
		const r = hmFS.stat(name)
		const st = r[0]
		const err = r[1]
		if (err !== 0 || !st || !st.size) return null
		const buf = new Uint8Array(st.size)
		const f = hmFS.open(name, hmFS.O_RDONLY)
		hmFS.seek(f, 0, hmFS.SEEK_SET)
		hmFS.read(f, buf.buffer, 0, st.size)
		hmFS.close(f)
		return ab2str(buf.buffer)
	} catch (e) {
		return null
	}
}

export function writeText(name, text) {
	try {
		const src = new Uint8Array(str2ab(text))
		const f = hmFS.open(name, hmFS.O_CREAT | hmFS.O_RDWR | hmFS.O_TRUNC)
		hmFS.seek(f, 0, hmFS.SEEK_SET)
		hmFS.write(f, src.buffer, 0, src.length)
		hmFS.close(f)
		return true
	} catch (e) {
		return false
	}
}
