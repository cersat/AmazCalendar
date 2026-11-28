// хранение на часах: файл в папке данных приложения; детали зависят от версии Zepp OS (utils/zos.js)
import { fileRead, fileWrite } from './zos'

export function readText(name) {
	return fileRead(name)
}

export function writeText(name, text) {
	return fileWrite(name, text)
}
