import { createServer } from 'http'
import { initSocketServer } from '../lib/socket-server'

const PORT = parseInt(process.env.SOCKET_PORT || '8888', 10)
const httpServer = createServer()

initSocketServer(httpServer)

httpServer.listen(PORT, () => {
    console.log(`Socket.IO server running on port ${PORT}`)
})
