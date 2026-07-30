import { io, Socket } from 'socket.io-client';

let socket: Socket | null = null;

export function getSocket(): Socket {
  if (!socket) {
    socket = io('/', {
      transports: ['websocket', 'polling'],
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
    });
  }
  return socket;
}

export function subscribeToAuction(auctionId: string) {
  const s = getSocket();
  s.emit('join_auction', auctionId);
}

export function unsubscribeFromAuction(auctionId: string) {
  const s = getSocket();
  s.emit('leave_auction', auctionId);
}
