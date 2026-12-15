
/**
 * энэ хэсэг бол мөн адил HTTP хүсэлт үүсгэх боловч энэ удаа realtime буюу
 * HTTP холболтоо дуусгахгүйгээр нээлттэй орхих юм, үүний үр дүнд server ээс DB дээр өөрчлөлт гарч байгаа 
 * мэдэж тийм бол дохио өгөн өгөгдлөө татах боломжтой болгох болно. 
 */

/** 
 * энэхүү функцуудыг ашигладаг буюу listener функцууд юм.
 * hooks/useCall
 * hooks/useApi
 * component/admin/PaymentSound
 */


// Тогтмолууд
const PING_MS = 25000
const MAX_RETRY_MS = 30000
const CLOSE_DELAY_MS = 1000

// Хувьсагчид

const listeners = new Set() // index, давхардалгүй array 
//энэ нь холболтыг сонсож байх функцууд

let socket = null
let retryMs = 1000
let retryTimer = null
let pingTimer = null
let closeTimer = null
let connections = 0

// хаяг бэлдэх функц
// window.location нь web одоо байгаа url ийг заах ба тэндээсээ ямар protocol ашиглаж байгааг нь шалгаж schema гаа бэлдэж байна 
// location.host нь манайхаар localhost:5173 эсвэл  sukh-hub.b-telmuun0325.workers.dev
function url() {
  const scheme = window.location.protocol === 'https:' ? 'wss' : 'ws'
  return `${scheme}://${window.location.host}/api/realtime`
}

// server тэй холболт үүсгэж дараа болох 3 үйлдэл дээр нь юу юу хийхийг бичсэн 
// HTTP холболт хаагдаагүй үед ажиллах 3 функцанд
// onopen
// onmessage
// onclose
function connect() {
  socket = new WebSocket(url())

  socket.onopen = () => {
    retryMs = 1000
    connections += 1
    // server тэй холбогдох үед listeners д орсон бүх функцруу нэгэн төрлийн мессеж илгээнэ.
    listeners.forEach((fn) => fn({ type: 'connected', reconnect: connections > 1 })) 

    // PING_MS = 25000 ийг ашиглаж 25 с тутамд холболтоор хүсэлт илгээх нь энэ.
    pingTimer = setInterval(() => socket?.readyState === WebSocket.OPEN && socket.send('ping'), PING_MS)
  }

  socket.onmessage = (event) => {
    // event.data нь pong бол энэ нь ping ийн хариу учир алгасна.
    if (event.data === 'pong') return
    let msg
    try {
      // ирсэн data г msg болгож listeners руу илгээнэ л гэсэн үг 
      msg = JSON.parse(event.data)
    } catch {
      return
    }
    listeners.forEach((fn) => fn(msg))
  }
  
  socket.onclose = (event) => {
    // өмнөх interval аа зогсооно.
    clearInterval(pingTimer)

    socket = null // холболтыг Null болгож байна 

    // 4001 бол холболт хаагдах шалтгааныг заадаг код. 
    // Сервер холболтыг хаахдаа "яагаад хааж байгаа" гэдгээ энэ тоогоор илэрхийлдэг.
    if (event.code === 4001) {
      window.location.assign('/login')
      return
    }

    if (!listeners.size) return

    // хэсэг хүлээгээд дахин оролдох хэсэг 
    retryTimer = setTimeout(() => {
      retryTimer = null
      connect()
    }, retryMs)
    
    // тэр хүлээх хугацааг нь нэмнэ. 
    retryMs = Math.min(retryMs * 2, MAX_RETRY_MS)
  }
}

// HTTP холбол салахад
function disconnect() {
  clearTimeout(retryTimer)
  clearInterval(pingTimer)
  if (socket) {
    socket.onclose = null
    socket.close()
    socket = null
  }
}

// listeners дотор функц бүртгэх, 
export function subscribe(fn) {
  listeners.add(fn)

  // өмнөн тавьсан timeout ийг цуцлах 
  clearTimeout(closeTimer)

  // socket болон дахин оролдлого байхгүй үед холбох болно,
  if (!socket && !retryTimer) connect()
  
  // closure
  return () => {
    listeners.delete(fn)
    if (listeners.size) return
    clearTimeout(closeTimer)
    closeTimer = setTimeout(() => {
      if (listeners.size) return
      disconnect()
      retryTimer = null
    }, CLOSE_DELAY_MS)
  }
}

// server лүү функц илгээх
export function send(msg) {
  if (socket?.readyState !== WebSocket.OPEN) return false
  socket.send(JSON.stringify(msg))
  return true
}
