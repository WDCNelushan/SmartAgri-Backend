import { Server } from 'socket.io';

let io;
const userSocketMap = new Map(); // Map to store userId -> socketId

export function initializeSocket(server) {
    io = new Server(server, {
        cors: {
            origin: ["http://localhost:3000", "http://localhost:5173", "http://127.0.0.1:5173"],
            credentials: true,
            methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS']
        }
    });

    io.on('connection', (socket) => {
        console.log('User connected:', socket.id);

        // Handle user joining (authentication)
        socket.on('join', (userId) => {
            if (userId) {
                userSocketMap.set(userId, socket.id);
                socket.userId = userId;
                socket.join(`user_${userId}`); // Join user-specific room
                console.log(`User ${userId} joined with socket ${socket.id}`);
            }
        });

        // Handle disconnection
        socket.on('disconnect', () => {
            if (socket.userId) {
                userSocketMap.delete(socket.userId);
                console.log(`User ${socket.userId} disconnected`);
            }
        });

        // Handle marking notification as read
        socket.on('mark_notification_read', (notificationId) => {
            // Emit to all connected sockets for this user
            socket.broadcast.to(`user_${socket.userId}`).emit('notification_read', {
                notificationId
            });
        });

        // Handle notification deletion
        socket.on('delete_notification', (notificationId) => {
            socket.broadcast.to(`user_${socket.userId}`).emit('notification_deleted', {
                notificationId
            });
        });
    });

    return io;
}

export function getIO() {
    if (!io) {
        throw new Error('Socket.IO not initialized');
    }
    return io;
}

// Send real-time notification to a specific user
export function sendNotificationToUser(userId, notification) {
    try {
        if (io) {
            io.to(`user_${userId}`).emit('new_notification', notification);
            console.log(`Notification sent to user ${userId}:`, notification.title);
        }
    } catch (error) {
        console.error('Error sending notification via socket:', error);
    }
}

// Send notification to multiple users
export function sendNotificationToUsers(userIds, notification) {
    try {
        if (io) {
            userIds.forEach(userId => {
                io.to(`user_${userId}`).emit('new_notification', notification);
            });
            console.log(`Notification sent to ${userIds.length} users:`, notification.title);
        }
    } catch (error) {
        console.error('Error sending notifications via socket:', error);
    }
}

// Send notification to all connected users
export function broadcastNotification(notification) {
    try {
        if (io) {
            io.emit('new_notification', notification);
            console.log('Notification broadcasted to all users:', notification.title);
        }
    } catch (error) {
        console.error('Error broadcasting notification:', error);
    }
}

// Get online users count
export function getOnlineUsersCount() {
    return userSocketMap.size;
}

// Check if user is online
export function isUserOnline(userId) {
    return userSocketMap.has(userId);
}

// Get all online user IDs
export function getOnlineUserIds() {
    return Array.from(userSocketMap.keys());
}