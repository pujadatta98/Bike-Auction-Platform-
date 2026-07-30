import { Server as HttpServer } from 'http';
import { Server, Socket } from 'socket.io';
import { logger } from '../utils/logger';
import { metricsService } from './metricsService';

let io: Server | null = null;

export function initSocketServer(httpServer: HttpServer) {
  io = new Server(httpServer, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST'],
    },
  });

  io.on('connection', (socket: Socket) => {
    logger.info(`WebSocket client connected: ${socket.id}`);
    updateConnectionCount();

    socket.on('join_auction', (auctionId: string) => {
      socket.join(`auction:${auctionId}`);
      logger.info(`Socket ${socket.id} joined room auction:${auctionId}`);
      emitRoomViewerCount(auctionId);
    });

    socket.on('leave_auction', (auctionId: string) => {
      socket.leave(`auction:${auctionId}`);
      logger.info(`Socket ${socket.id} left room auction:${auctionId}`);
      emitRoomViewerCount(auctionId);
    });

    socket.on('disconnect', () => {
      logger.info(`WebSocket client disconnected: ${socket.id}`);
      updateConnectionCount();
    });
  });

  return io;
}

function updateConnectionCount() {
  if (io) {
    const count = io.engine.clientsCount;
    metricsService.setWebsocketConnections(count);
  }
}

function emitRoomViewerCount(auctionId: string) {
  if (io) {
    const room = io.sockets.adapter.rooms.get(`auction:${auctionId}`);
    const count = room ? room.size : 0;
    io.to(`auction:${auctionId}`).emit('viewer_count', { auctionId, count });
  }
}

export function emitBidPlaced(auctionId: string, payload: any) {
  if (io) {
    io.to(`auction:${auctionId}`).emit('bid_placed', payload);
    io.emit('auction_updated', payload); // Broadcast global update for grid view
  }
}

export function emitTimerExtended(auctionId: string, payload: any) {
  if (io) {
    io.to(`auction:${auctionId}`).emit('timer_extended', payload);
  }
}

export function emitAuctionEnded(auctionId: string, payload: any) {
  if (io) {
    io.to(`auction:${auctionId}`).emit('auction_ended', payload);
    io.emit('auction_status_changed', { auctionId, status: 'ENDED', payload });
  }
}

export function emitAuctionStatusChanged(auctionId: string, status: string) {
  if (io) {
    io.emit('auction_status_changed', { auctionId, status });
  }
}
