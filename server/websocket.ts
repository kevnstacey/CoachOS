import { Server as HTTPServer } from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import { storage } from './storage';
import { getSession } from './replitAuth';
import cookie from 'cookie';

interface AuthenticatedWebSocket extends WebSocket {
  userId?: string;
  userRole?: string;
  isAlive?: boolean;
}

const connections = new Map<string, Set<AuthenticatedWebSocket>>();

function addConnection(userId: string, ws: AuthenticatedWebSocket) {
  if (!connections.has(userId)) {
    connections.set(userId, new Set());
  }
  connections.get(userId)!.add(ws);
}

function removeConnection(userId: string, ws: AuthenticatedWebSocket) {
  const userConnections = connections.get(userId);
  if (userConnections) {
    userConnections.delete(ws);
    if (userConnections.size === 0) {
      connections.delete(userId);
    }
  }
}

function broadcastToUser(userId: string, message: any) {
  const userConnections = connections.get(userId);
  if (userConnections) {
    const payload = JSON.stringify(message);
    userConnections.forEach(ws => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(payload);
      }
    });
  }
}

export function setupWebSocket(httpServer: HTTPServer) {
  const wss = new WebSocketServer({ 
    noServer: true,
  });

  const sessionParser = getSession();

  httpServer.on('upgrade', (req, socket, head) => {
    if (req.url !== '/ws') {
      socket.destroy();
      return;
    }

    const cookies = cookie.parse(req.headers.cookie || '');
    const sessionId = cookies['connect.sid'];
    
    if (!sessionId) {
      socket.destroy();
      return;
    }

    sessionParser(req as any, {} as any, () => {
      const session = (req as any).session;
      
      if (!session?.passport?.user?.claims?.sub) {
        socket.destroy();
        return;
      }

      wss.handleUpgrade(req, socket, head, (ws) => {
        wss.emit('connection', ws, req);
      });
    });
  });

  wss.on('connection', async (ws: AuthenticatedWebSocket, req: any) => {
    const session = req.session;
    const userId = session.passport.user.claims.sub;
    const user = await storage.getUser(userId);
    
    if (!user) {
      ws.close(1008, 'User not found');
      return;
    }

    ws.userId = userId;
    ws.userRole = user.role || undefined;
    ws.isAlive = true;
    
    addConnection(userId, ws);
    console.log(`WebSocket connected: ${userId} (${user.role}) - Total connections: ${connections.get(userId)?.size}`);

    ws.on('pong', () => {
      ws.isAlive = true;
    });

    ws.on('message', async (data) => {
      try {
        const message = JSON.parse(data.toString());
        
        if (message.type === 'chat_message') {
          const { recipientId, content } = message;
          
          if (!recipientId || !content) {
            ws.send(JSON.stringify({ type: 'error', message: 'Invalid message format' }));
            return;
          }

          let coachId: string;
          let isValidRecipient = false;

          if (user.role === 'coach') {
            const coach = await storage.getCoach(userId);
            if (!coach) {
              ws.send(JSON.stringify({ type: 'error', message: 'Coach profile not found' }));
              return;
            }
            coachId = coach.id;

            const recipientClient = await storage.getClient(recipientId);
            if (recipientClient && recipientClient.coachId === coachId) {
              isValidRecipient = true;
            }
          } else {
            const client = await storage.getClient(userId);
            if (!client) {
              ws.send(JSON.stringify({ type: 'error', message: 'Client profile not found' }));
              return;
            }
            coachId = client.coachId;

            const recipientCoach = await storage.getCoach(recipientId);
            if (recipientCoach && recipientCoach.id === coachId) {
              isValidRecipient = true;
            }
          }

          if (!isValidRecipient) {
            ws.send(JSON.stringify({ type: 'error', message: 'Invalid recipient - not part of your coaching relationship' }));
            return;
          }

          const savedMessage = await storage.createMessage({
            senderId: userId,
            recipientId,
            coachId,
            content,
          });

          const messagePayload = {
            type: 'new_message',
            message: savedMessage,
          };

          broadcastToUser(userId, messagePayload);
          broadcastToUser(recipientId, messagePayload);
        }
      } catch (error) {
        console.error('WebSocket message error:', error);
        ws.send(JSON.stringify({ type: 'error', message: 'Failed to process message' }));
      }
    });

    ws.on('close', () => {
      removeConnection(userId, ws);
      console.log(`WebSocket disconnected: ${userId} - Remaining connections: ${connections.get(userId)?.size || 0}`);
    });

    ws.on('error', (error) => {
      console.error(`WebSocket error for ${userId}:`, error);
      removeConnection(userId, ws);
    });
  });

  const heartbeat = setInterval(() => {
    wss.clients.forEach((ws: AuthenticatedWebSocket) => {
      if (ws.isAlive === false) {
        if (ws.userId) {
          removeConnection(ws.userId, ws);
        }
        return ws.terminate();
      }
      
      ws.isAlive = false;
      ws.ping();
    });
  }, 30000);

  wss.on('close', () => {
    clearInterval(heartbeat);
  });

  console.log('WebSocket server initialized on /ws');
  return wss;
}
