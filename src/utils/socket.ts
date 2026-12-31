import { io, type Socket } from 'socket.io-client'

let socketInstance: Socket | null = null

/**
 * Dynamic Socket.io connection using window.location.origin — works identically
 * on the host Mac (http://localhost:3000) and all 11 phones (http://<LAN-IP>:3000/mando).
 */
export function getSocket(): Socket {
  if (!socketInstance) {
    socketInstance = io(window.location.origin, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 500,
      reconnectionDelayMax: 3000,
    })
  }
  return socketInstance
}
