export interface SystemMetrics {
  totalRequests: number;
  requestsByStatus: Record<string, number>;
  activeWebsockets: number;
  totalBidsPlaced: number;
  uptimeSeconds: number;
  memoryUsageMb: number;
  systemStartTime: string;
}

class MetricsService {
  private totalRequests = 0;
  private requestsByStatus: Record<string, number> = {};
  private activeWebsockets = 0;
  private totalBidsPlaced = 0;
  private startTime = new Date();

  recordRequest(statusCode: number) {
    this.totalRequests++;
    const key = `${statusCode}`;
    this.requestsByStatus[key] = (this.requestsByStatus[key] || 0) + 1;
  }

  setWebsocketConnections(count: number) {
    this.activeWebsockets = count;
  }

  incrementBids() {
    this.totalBidsPlaced++;
  }

  getMetrics(): SystemMetrics {
    const memory = process.memoryUsage();
    return {
      totalRequests: this.totalRequests,
      requestsByStatus: this.requestsByStatus,
      activeWebsockets: this.activeWebsockets,
      totalBidsPlaced: this.totalBidsPlaced,
      uptimeSeconds: Math.floor((Date.now() - this.startTime.getTime()) / 1000),
      memoryUsageMb: Math.round((memory.heapUsed / 1024 / 1024) * 100) / 100,
      systemStartTime: this.startTime.toISOString(),
    };
  }
}

export const metricsService = new MetricsService();
