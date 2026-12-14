import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { EventEmitter } from 'node:events'

// 只读 Chrome 的本地连接地址。状态轮询、断线都不主动握手。
export class Chrome extends EventEmitter {
  seq = 0
  pending = new Map()
  get connected() {
    return this.socket?.readyState === WebSocket.OPEN
  }

  async connect() {
    if (this.connected) return
    if (!this.opening)
      this.opening = this.open().finally(() => {
        this.opening = null
      })
    return this.opening
  }

  async open() {
    const file = join(process.env.LOCALAPPDATA, 'Google', 'Chrome', 'User Data', 'DevToolsActivePort')
    const [port, path] = (await readFile(file, 'utf8').catch(() => '')).trim().split(/\r?\n/)
    if (!/^\d{2,5}$/.test(port) || +port > 65535 || !/^\/devtools\/browser\/[\da-f-]+$/i.test(path))
      throw Error('请在当前 Chrome 打开 chrome://inspect/#remote-debugging 并允许远程调试')
    await new Promise((resolve, reject) => {
      const ws = new WebSocket('ws://127.0.0.1:' + port + path)
      const timeout = setTimeout(() => {
        ws.close()
        fail()
      }, 45000)
      function fail() {
        clearTimeout(timeout)
        reject(Error('Chrome 尚未授权，请在当前浏览器允许连接后重试'))
      }
      ws.onopen = () => {
        clearTimeout(timeout)
        this.socket = ws
        resolve()
      }
      ws.onerror = fail
      ws.onclose = () => {
        fail()
        if (this.socket !== ws) return
        this.socket = null
        for (const cb of this.pending.values()) cb({ error: true })
        this.pending.clear()
      }
      ws.onmessage = (e) => {
        const msg = JSON.parse(e.data)
        if (msg.id) this.pending.get(msg.id)?.(msg)
        else if (msg.method?.startsWith('Browser.download')) this.emit(msg.method, msg.params)
      }
    })
  }

  async send(method, params = {}, sessionId) {
    if (!this.connected) throw Error('Chrome 已断开，请重新连接')
    const id = ++this.seq
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id)
        reject(Error('Chrome 操作超时，请检查原站标签页'))
      }, 18000)
      this.pending.set(id, (msg) => {
        this.pending.delete(id)
        clearTimeout(timer)
        if (msg.error) reject(Error('Chrome 未能完成操作，请检查标签页及远程调试授权'))
        else resolve(msg.result)
      })
      this.socket.send(JSON.stringify({ method, id, params, sessionId }))
    })
  }

  async attach(url) {
    const { targetInfos } = await this.send('Target.getTargets')
    const match = targetInfos.find((t) => t.type === 'page' && t.url === url)
    const { targetId } = match || (await this.send('Target.createTarget', { url, background: true }))
    const { sessionId } = await this.send('Target.attachToTarget', { targetId, flatten: true })
    const call = (method, params) => this.send(method, params, sessionId)
    return {
      call,
      focus: () => this.send('Target.activateTarget', { targetId }),
      detach: () => this.send('Target.detachFromTarget', { sessionId }),
      async evaluate(fn, ...args) {
        const { result, exceptionDetails } = await call('Runtime.evaluate', {
          expression: '(' + fn.toString() + ')(...' + JSON.stringify(args) + ')',
          returnByValue: true,
          userGesture: true,
        })
        if (exceptionDetails) throw Error('原站页面已变化，请检查作品页')
        return result.value
      },
    }
  }
}
