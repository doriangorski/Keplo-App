import type { Response } from 'express';

interface SSEConnection {
  res: Response;
  elementId: number;
  connectedAt: number;
}

class SSEManager {
  private connections = new Map<number, Set<SSEConnection>>();

  addConnection(elementId: number, res: Response): SSEConnection {
    if (!this.connections.has(elementId)) {
      this.connections.set(elementId, new Set());
    }

    const connection: SSEConnection = {
      res,
      elementId,
      connectedAt: Date.now()
    };

    this.connections.get(elementId)!.add(connection);

    res.on('close', () => {
      this.removeConnection(connection);
    });

    console.log(`📡 SSE: Client connected for element ${elementId} (${this.connections.get(elementId)!.size} total)`);
    return connection;
  }

  removeConnection(connection: SSEConnection) {
    const conns = this.connections.get(connection.elementId);
    if (conns) {
      conns.delete(connection);
      if (conns.size === 0) {
        this.connections.delete(connection.elementId);
      }
    }
  }

  broadcast(elementId: number, event: string, data: any) {
    const conns = this.connections.get(elementId);
    if (!conns || conns.size === 0) return;

    const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
    const deadConnections: SSEConnection[] = [];

    conns.forEach(conn => {
      try {
        conn.res.write(payload);
      } catch (err) {
        deadConnections.push(conn);
      }
    });

    deadConnections.forEach(conn => this.removeConnection(conn));

    if (conns.size > 0) {
      console.log(`📡 SSE: Broadcasted '${event}' to ${conns.size} client(s) for element ${elementId}`);
    }
  }

  getConnectionCount(elementId?: number): number {
    if (elementId !== undefined) {
      return this.connections.get(elementId)?.size || 0;
    }
    let total = 0;
    this.connections.forEach(conns => total += conns.size);
    return total;
  }
}

export const sseManager = new SSEManager();
