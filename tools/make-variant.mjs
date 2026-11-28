// сборка варианта под другие часы из тех же исходников:  node tools/make-variant.mjs bip6
// кладёт готовый проект в out/<имя>; дальше:  cd out/<имя> && zeus build
import fs from 'node:fs'
import path from 'node:path'

const name = process.argv[2]
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..')
const vdir = path.join(root, 'variants', name)
if (!name || !fs.existsSync(vdir)) {
	console.error('нет варианта: ' + name)
	process.exit(1)
}
const out = path.join(root, 'out', name)
fs.rmSync(out, { recursive: true, force: true })
fs.mkdirSync(out, { recursive: true })

const skip = new Set(['.git', 'node_modules', 'dist', 'out', 'variants', 'tools'])
function copy(from, to) {
	fs.mkdirSync(to, { recursive: true })
	for (const f of fs.readdirSync(from)) {
		if (from === root && skip.has(f)) continue
		const a = path.join(from, f)
		const b = path.join(to, f)
		if (fs.statSync(a).isDirectory()) copy(a, b)
		else fs.copyFileSync(a, b)
	}
}
copy(root, out)
// файлы варианта поверх общих
function overlay(from, to) {
	for (const f of fs.readdirSync(from)) {
		const a = path.join(from, f)
		const b = path.join(to, f)
		if (fs.statSync(a).isDirectory()) {
			fs.mkdirSync(b, { recursive: true })
			overlay(a, b)
		} else if (f !== 'app.patch.json') fs.copyFileSync(a, b)
	}
}
overlay(vdir, out)

// app.json: цель, платформы, версия API, права
const app = JSON.parse(fs.readFileSync(path.join(root, 'app.json'), 'utf8'))
const patch = JSON.parse(fs.readFileSync(path.join(vdir, 'app.patch.json'), 'utf8'))
const srcTarget = Object.values(app.targets)[0]
const target = Object.assign({}, srcTarget, patch.target)
app.targets = { [patch.targetName]: target }
if (patch.runtime) app.runtime = patch.runtime
if (patch.permissions) app.permissions = patch.permissions
if (patch.dropI18n) delete app.i18n
fs.writeFileSync(path.join(out, 'app.json'), JSON.stringify(app, null, '\t') + '\n')

// ресурсы цели: папка assets/<цель> должна называться как цель
const assets = path.join(out, 'assets')
for (const d of fs.readdirSync(assets)) {
	if (d !== patch.targetName && !fs.existsSync(path.join(vdir, 'assets', d))) fs.rmSync(path.join(assets, d), { recursive: true, force: true })
}

// пакеты зависимостей варианта
if (patch.dependencies) {
	const pkgPath = path.join(out, 'package.json')
	const pkg = fs.existsSync(pkgPath) ? JSON.parse(fs.readFileSync(pkgPath, 'utf8')) : { name: 'amazcalendar', version: '1.0.0' }
	pkg.dependencies = Object.assign({}, pkg.dependencies, patch.dependencies)
	fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, '\t') + '\n')
}
console.log('готово: out/' + name)
