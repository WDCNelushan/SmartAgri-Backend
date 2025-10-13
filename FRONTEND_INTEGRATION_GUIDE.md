# Frontend Integration Guide for SmartAgri Notification System

## Real-time Notifications with Socket.IO

### Setup Socket.IO Client

First, install the Socket.IO client in your frontend:

```bash
npm install socket.io-client
```

### Basic Socket.IO Integration

```javascript
import io from 'socket.io-client';

class NotificationManager {
    constructor(userId, token) {
        this.userId = userId;
        this.token = token;
        this.socket = null;
        this.notifications = [];
        this.unreadCount = 0;
    }

    // Initialize socket connection
    connect() {
        this.socket = io('http://localhost:5000', {
            transports: ['websocket'],
            timeout: 20000,
        });

        // Join user room for targeted notifications
        this.socket.on('connect', () => {
            console.log('Connected to notification server');
            this.socket.emit('join', this.userId);
        });

        // Listen for new notifications
        this.socket.on('new_notification', (notification) => {
            this.handleNewNotification(notification);
        });

        // Listen for notification read events
        this.socket.on('notification_read', (data) => {
            this.markNotificationAsRead(data.notificationId, false);
        });

        // Listen for notification deletion events
        this.socket.on('notification_deleted', (data) => {
            this.removeNotification(data.notificationId, false);
        });

        this.socket.on('disconnect', () => {
            console.log('Disconnected from notification server');
        });
    }

    // Handle new notification
    handleNewNotification(notification) {
        // Add to notifications array
        this.notifications.unshift(notification);
        this.unreadCount++;

        // Show browser notification if permission granted
        this.showBrowserNotification(notification);

        // Update UI
        this.updateUI();

        // Play notification sound (optional)
        this.playNotificationSound();
    }

    // Show browser notification
    showBrowserNotification(notification) {
        if (Notification.permission === 'granted') {
            const browserNotification = new Notification(notification.title, {
                body: notification.message,
                icon: '/favicon.ico',
                badge: '/notification-badge.png'
            });

            browserNotification.onclick = () => {
                window.focus();
                // Navigate to notification action URL if available
                if (notification.metadata && notification.metadata.action_url) {
                    window.location.href = notification.metadata.action_url;
                }
                browserNotification.close();
            };

            // Auto close after 5 seconds
            setTimeout(() => browserNotification.close(), 5000);
        }
    }

    // Request browser notification permission
    async requestNotificationPermission() {
        if ('Notification' in window) {
            const permission = await Notification.requestPermission();
            return permission === 'granted';
        }
        return false;
    }

    // Fetch notifications from API
    async fetchNotifications(page = 1, limit = 20) {
        try {
            const response = await fetch(`/api/notifications/user/${this.userId}?page=${page}&limit=${limit}`, {
                headers: {
                    'Authorization': `Bearer ${this.token}`,
                    'Content-Type': 'application/json'
                }
            });

            if (response.ok) {
                const data = await response.json();
                this.notifications = data.data.notifications;
                this.unreadCount = data.data.pagination.unread_count;
                this.updateUI();
                return data;
            }
        } catch (error) {
            console.error('Error fetching notifications:', error);
        }
    }

    // Mark notification as read
    async markNotificationAsRead(notificationId, emitToSocket = true) {
        try {
            const response = await fetch(`/api/notifications/${notificationId}/read`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${this.token}`,
                    'Content-Type': 'application/json'
                }
            });

            if (response.ok) {
                // Update local state
                const notification = this.notifications.find(n => n._id === notificationId);
                if (notification && !notification.is_read) {
                    notification.is_read = true;
                    notification.read_at = new Date();
                    this.unreadCount = Math.max(0, this.unreadCount - 1);
                    this.updateUI();

                    // Emit to socket for real-time sync across devices
                    if (emitToSocket && this.socket) {
                        this.socket.emit('mark_notification_read', notificationId);
                    }
                }
            }
        } catch (error) {
            console.error('Error marking notification as read:', error);
        }
    }

    // Mark all notifications as read
    async markAllAsRead() {
        try {
            const response = await fetch(`/api/notifications/user/${this.userId}/mark-all-read`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${this.token}`,
                    'Content-Type': 'application/json'
                }
            });

            if (response.ok) {
                // Update local state
                this.notifications.forEach(notification => {
                    if (!notification.is_read) {
                        notification.is_read = true;
                        notification.read_at = new Date();
                    }
                });
                this.unreadCount = 0;
                this.updateUI();
            }
        } catch (error) {
            console.error('Error marking all notifications as read:', error);
        }
    }

    // Delete notification
    async deleteNotification(notificationId, emitToSocket = true) {
        try {
            const response = await fetch(`/api/notifications/${notificationId}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${this.token}`,
                    'Content-Type': 'application/json'
                }
            });

            if (response.ok) {
                this.removeNotification(notificationId, emitToSocket);
            }
        } catch (error) {
            console.error('Error deleting notification:', error);
        }
    }

    // Remove notification from local state
    removeNotification(notificationId, emitToSocket = true) {
        const notificationIndex = this.notifications.findIndex(n => n._id === notificationId);
        if (notificationIndex > -1) {
            const notification = this.notifications[notificationIndex];
            if (!notification.is_read) {
                this.unreadCount = Math.max(0, this.unreadCount - 1);
            }
            this.notifications.splice(notificationIndex, 1);
            this.updateUI();

            // Emit to socket for real-time sync across devices
            if (emitToSocket && this.socket) {
                this.socket.emit('delete_notification', notificationId);
            }
        }
    }

    // Delete multiple notifications
    async deleteMultipleNotifications(notificationIds) {
        try {
            const response = await fetch('/api/notifications/bulk-delete', {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${this.token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ notificationIds })
            });

            if (response.ok) {
                // Remove from local state
                notificationIds.forEach(id => this.removeNotification(id, false));
            }
        } catch (error) {
            console.error('Error deleting multiple notifications:', error);
        }
    }

    // Get notification statistics
    async getStats() {
        try {
            const response = await fetch(`/api/notifications/user/${this.userId}/stats`, {
                headers: {
                    'Authorization': `Bearer ${this.token}`,
                    'Content-Type': 'application/json'
                }
            });

            if (response.ok) {
                const data = await response.json();
                return data.data;
            }
        } catch (error) {
            console.error('Error fetching notification stats:', error);
        }
    }

    // Play notification sound
    playNotificationSound() {
        try {
            const audio = new Audio('/notification-sound.mp3');
            audio.volume = 0.3;
            audio.play().catch(e => console.log('Could not play notification sound'));
        } catch (error) {
            // Ignore audio errors
        }
    }

    // Update UI (implement based on your framework)
    updateUI() {
        // Update notification badge
        this.updateNotificationBadge();
        
        // Update notification list
        this.updateNotificationList();
        
        // Trigger custom events for UI components
        window.dispatchEvent(new CustomEvent('notificationsUpdated', {
            detail: {
                notifications: this.notifications,
                unreadCount: this.unreadCount
            }
        }));
    }

    // Update notification badge
    updateNotificationBadge() {
        const badge = document.querySelector('.notification-badge');
        if (badge) {
            if (this.unreadCount > 0) {
                badge.textContent = this.unreadCount > 99 ? '99+' : this.unreadCount;
                badge.style.display = 'inline';
            } else {
                badge.style.display = 'none';
            }
        }
    }

    // Update notification list UI
    updateNotificationList() {
        const container = document.querySelector('.notifications-container');
        if (container) {
            container.innerHTML = this.notifications.map(notification => 
                this.renderNotificationItem(notification)
            ).join('');
        }
    }

    // Render individual notification item
    renderNotificationItem(notification) {
        const timeAgo = this.getTimeAgo(new Date(notification.created_at));
        const priorityClass = `priority-${notification.priority}`;
        const readClass = notification.is_read ? 'read' : 'unread';

        return `
            <div class="notification-item ${readClass} ${priorityClass}" data-id="${notification._id}">
                <div class="notification-header">
                    <h4 class="notification-title">${notification.title}</h4>
                    <span class="notification-time">${timeAgo}</span>
                </div>
                <p class="notification-message">${notification.message}</p>
                <div class="notification-actions">
                    ${!notification.is_read ? 
                        `<button onclick="notificationManager.markNotificationAsRead('${notification._id}')" class="btn-mark-read">Mark as Read</button>` : ''
                    }
                    <button onclick="notificationManager.deleteNotification('${notification._id}')" class="btn-delete">Delete</button>
                    ${notification.metadata && notification.metadata.action_url ? 
                        `<a href="${notification.metadata.action_url}" class="btn-action">View</a>` : ''
                    }
                </div>
            </div>
        `;
    }

    // Get time ago string
    getTimeAgo(date) {
        const now = new Date();
        const diffTime = Math.abs(now - date);
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        const diffHours = Math.ceil(diffTime / (1000 * 60 * 60));
        const diffMinutes = Math.ceil(diffTime / (1000 * 60));

        if (diffDays > 1) return `${diffDays} days ago`;
        if (diffHours > 1) return `${diffHours} hours ago`;
        if (diffMinutes > 1) return `${diffMinutes} minutes ago`;
        return 'Just now';
    }

    // Disconnect socket
    disconnect() {
        if (this.socket) {
            this.socket.disconnect();
        }
    }
}

// Usage Example
const notificationManager = new NotificationManager(userId, authToken);

// Initialize
notificationManager.connect();
notificationManager.requestNotificationPermission();
notificationManager.fetchNotifications();

// Make globally available
window.notificationManager = notificationManager;
```

### React Hook Example

```javascript
import { useState, useEffect, useCallback } from 'react';
import io from 'socket.io-client';

export const useNotifications = (userId, token) => {
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [socket, setSocket] = useState(null);
    const [loading, setLoading] = useState(false);

    // Initialize socket connection
    useEffect(() => {
        if (userId && token) {
            const socketInstance = io('http://localhost:5000');
            
            socketInstance.on('connect', () => {
                socketInstance.emit('join', userId);
            });

            socketInstance.on('new_notification', (notification) => {
                setNotifications(prev => [notification, ...prev]);
                setUnreadCount(prev => prev + 1);
                
                // Show browser notification
                if (Notification.permission === 'granted') {
                    new Notification(notification.title, {
                        body: notification.message,
                        icon: '/favicon.ico'
                    });
                }
            });

            setSocket(socketInstance);

            return () => socketInstance.disconnect();
        }
    }, [userId, token]);

    // Fetch notifications
    const fetchNotifications = useCallback(async (page = 1, limit = 20) => {
        setLoading(true);
        try {
            const response = await fetch(`/api/notifications/user/${userId}?page=${page}&limit=${limit}`, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            if (response.ok) {
                const data = await response.json();
                setNotifications(data.data.notifications);
                setUnreadCount(data.data.pagination.unread_count);
                return data;
            }
        } catch (error) {
            console.error('Error fetching notifications:', error);
        } finally {
            setLoading(false);
        }
    }, [userId, token]);

    // Mark as read
    const markAsRead = useCallback(async (notificationId) => {
        try {
            const response = await fetch(`/api/notifications/${notificationId}/read`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            if (response.ok) {
                setNotifications(prev => 
                    prev.map(n => 
                        n._id === notificationId 
                            ? { ...n, is_read: true, read_at: new Date() }
                            : n
                    )
                );
                setUnreadCount(prev => Math.max(0, prev - 1));
            }
        } catch (error) {
            console.error('Error marking notification as read:', error);
        }
    }, [token]);

    // Delete notification
    const deleteNotification = useCallback(async (notificationId) => {
        try {
            const response = await fetch(`/api/notifications/${notificationId}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            if (response.ok) {
                setNotifications(prev => {
                    const notification = prev.find(n => n._id === notificationId);
                    if (notification && !notification.is_read) {
                        setUnreadCount(count => Math.max(0, count - 1));
                    }
                    return prev.filter(n => n._id !== notificationId);
                });
            }
        } catch (error) {
            console.error('Error deleting notification:', error);
        }
    }, [token]);

    return {
        notifications,
        unreadCount,
        loading,
        fetchNotifications,
        markAsRead,
        deleteNotification
    };
};
```

### CSS Styles

```css
/* Notification Container */
.notifications-container {
    max-height: 400px;
    overflow-y: auto;
    border: 1px solid #ddd;
    border-radius: 8px;
    background: white;
}

/* Notification Item */
.notification-item {
    padding: 16px;
    border-bottom: 1px solid #eee;
    transition: background-color 0.2s;
}

.notification-item:hover {
    background-color: #f5f5f5;
}

.notification-item.unread {
    background-color: #f0f8ff;
    border-left: 4px solid #007bff;
}

.notification-item.read {
    opacity: 0.8;
}

/* Priority Styles */
.priority-urgent {
    border-left-color: #dc3545 !important;
}

.priority-high {
    border-left-color: #ffc107 !important;
}

.priority-medium {
    border-left-color: #007bff !important;
}

.priority-low {
    border-left-color: #28a745 !important;
}

/* Notification Header */
.notification-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 8px;
}

.notification-title {
    font-size: 16px;
    font-weight: 600;
    margin: 0;
    color: #333;
}

.notification-time {
    font-size: 12px;
    color: #666;
}

/* Notification Message */
.notification-message {
    font-size: 14px;
    color: #555;
    margin: 0 0 12px 0;
    line-height: 1.4;
}

/* Notification Actions */
.notification-actions {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
}

.notification-actions button,
.notification-actions a {
    padding: 4px 12px;
    border: 1px solid #ddd;
    border-radius: 4px;
    font-size: 12px;
    text-decoration: none;
    cursor: pointer;
    transition: all 0.2s;
}

.btn-mark-read {
    background: #007bff;
    color: white;
    border-color: #007bff;
}

.btn-delete {
    background: #dc3545;
    color: white;
    border-color: #dc3545;
}

.btn-action {
    background: #28a745;
    color: white;
    border-color: #28a745;
}

/* Notification Badge */
.notification-badge {
    position: absolute;
    top: -5px;
    right: -5px;
    background: #dc3545;
    color: white;
    border-radius: 50%;
    width: 20px;
    height: 20px;
    font-size: 11px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-weight: bold;
}
```

This comprehensive frontend integration provides real-time notifications, browser notifications, and a complete UI for managing notifications in your SmartAgri application.