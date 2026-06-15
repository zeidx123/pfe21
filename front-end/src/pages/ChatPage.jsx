import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import './ChatPage.css';

const ChatPage = ({ targetRoleFilter, onUnreadCountChange, showAllAgencies = false }) => {
    const { t } = useTranslation();
    const [interlocutors, setInterlocutors] = useState([]);
    const [selectedPartner, setSelectedPartner] = useState(null);
    const [messages, setMessages] = useState([]);
    const [messagesLoading, setMessagesLoading] = useState(false);
    const [newMessage, setNewMessage] = useState('');
    const [loading, setLoading] = useState(true);
    const [connected, setConnected] = useState(false);
    const [unreadStats, setUnreadStats] = useState({});

    const userId = useMemo(() => localStorage.getItem('userId'), []);
    const userRole = useMemo(() => localStorage.getItem('userRole'), []);
    const userName = useMemo(() => localStorage.getItem('userDisplayName'), []);
    const token = useMemo(() => localStorage.getItem('token'), []);

    const messagesContainerRef = useRef(null);
    const stompClientRef = useRef(null);
    const selectedPartnerRef = useRef(null);

    // Keep a synchronized reference of the selected partner
    useEffect(() => {
        selectedPartnerRef.current = selectedPartner;
    }, [selectedPartner]);

    const scrollToBottom = useCallback(() => {
        const container = messagesContainerRef.current;
        if (!container) return;
        container.scrollTo({ top: container.scrollHeight, behavior: 'smooth' });
    }, []);

    // ─── Fetch server-side unread counts ─────────────────────────────────────

    const fetchUnreadCounts = useCallback(async () => {
        if (!userId || !token) return;
        try {
            const response = await fetch(`/api/chat/unread-by-partner/${userId}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (response.ok) {
                const data = await response.json();
                setUnreadStats(data || {});

                // Calculate total for the badge, filtered by allowed roles
                if (typeof onUnreadCountChange === 'function') {
                    // If we have targetRoleFilter, we need to filter — but server returns senderId, not role
                    // So we use the full count for simplicity (server counts are accurate)
                    const total = Object.values(data || {}).reduce((sum, count) => sum + count, 0);
                    onUnreadCountChange(total);
                }
            }
        } catch (error) {
            console.error("Error fetching unread counts", error);
        }
    }, [userId, token, onUnreadCountChange]);

    // ─── Mark conversation as read on server ─────────────────────────────────

    const markConversationAsRead = useCallback(async (partnerId) => {
        if (!userId || !token || !partnerId) return;
        try {
            await fetch('/api/chat/mark-read', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ receiverId: userId, senderId: partnerId })
            });
            // Refresh unread counts after marking
            fetchUnreadCounts();
        } catch (error) {
            console.error("Error marking as read", error);
        }
    }, [userId, token, fetchUnreadCounts]);

    // ─── WebSocket STOMP connection ──────────────────────────────────────────

    useEffect(() => {
        if (!userId || !token) return;

        const client = new Client({
            webSocketFactory: () => new SockJS('/ws', null, { transports: ['websocket'] }),
            reconnectDelay: 5000,
            connectHeaders: { Authorization: `Bearer ${token}` },
            onConnect: () => {
                setConnected(true);
                client.subscribe('/user/queue/messages', (frame) => {
                    const incomingMsg = JSON.parse(frame.body);
                    const partner = selectedPartnerRef.current;

                    // Only add to current conversation if it's from the selected partner
                    if (partner && String(incomingMsg.senderId) === String(partner.id)) {
                        setMessages(prev => {
                            if (prev.some(m => String(m.id) === String(incomingMsg.id))) return prev;
                            return [...prev, incomingMsg];
                        });
                        // Auto-mark as read since user is viewing this conversation
                        markConversationAsRead(partner.id);
                    } else {
                        // Message from a different partner — refresh unread counts
                        fetchUnreadCounts();
                    }
                });
            },
            onDisconnect: () => setConnected(false),
            onStompError: (frame) => console.error('STOMP error:', frame.headers['message']),
        });

        client.activate();
        stompClientRef.current = client;
        return () => client.deactivate();
    }, [userId, token, markConversationAsRead, fetchUnreadCounts]);

    // ─── Data loading functions ──────────────────────────────────────────────

    const fetchInterlocutors = useCallback(async () => {
        if (showAllAgencies) {
            // Load all agencies instead of just existing conversations
            try {
                const response = await fetch('/api/agences', {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                if (response.ok) {
                    const data = await response.json();
                    const agencies = Array.isArray(data) ? data : [];
                    // Map agencies to partner format
                    const mappedAgencies = agencies.map(agence => ({
                        id: agence.id,
                        name: agence.nomAgence || agence.sotadmin || agence.emailSotadmin || `Agency ${agence.id}`,
                        role: agence.roleSotadmin || 'AGENT'
                    }));
                    setInterlocutors(mappedAgencies);

                    // Select first agency if no selection
                    setSelectedPartner(current => {
                        if (mappedAgencies.length > 0 && !current) {
                            return mappedAgencies[0];
                        }
                        return current;
                    });
                }
            } catch (error) {
                console.error("Error fetching agencies", error);
            } finally {
                setLoading(false);
            }
        } else {
            // Original behavior: load only existing interlocutors
            if (!userId || !userRole) return;
            try {
                const response = await fetch(`/api/chat/interlocutors/${userId}/${userRole}`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                if (response.ok) {
                    const data = await response.json();
                    const filteredData = targetRoleFilter
                        ? data.filter(i => targetRoleFilter.includes(i.role))
                        : data;
                    setInterlocutors(filteredData);

                    // Only change selectedPartner if necessary (avoid fetch loop)
                    setSelectedPartner(current => {
                        if (filteredData.length > 0) {
                            if (!current || !filteredData.find(p => p.id === current.id)) {
                                return filteredData[0];
                            }
                        } else {
                            return null;
                        }
                        return current;
                    });
                }
            } catch (error) {
                console.error("Error fetching interlocutors", error);
            } finally {
                setLoading(false);
            }
        }
    }, [userId, userRole, token, JSON.stringify(targetRoleFilter), showAllAgencies]);

    const fetchMessages = useCallback(async () => {
        const partner = selectedPartnerRef.current;
        if (!partner || !userId) return;
        let cancelled = false;
        setMessagesLoading(true);
        try {
            const response = await fetch(`/api/chat/conversation/${userId}/${partner.id}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (response.ok) {
                const data = await response.json();
                if (!cancelled) setMessages(Array.isArray(data) ? data : []);
            } else {
                if (!cancelled) setMessages([]);
            }
        } catch (error) {
            if (!cancelled) setMessages([]);
            console.error("Error fetching messages", error);
        } finally {
            if (!cancelled) setMessagesLoading(false);
        }
        return () => { cancelled = true; };
    }, [userId, token]);

    // ─── Lifecycle ───────────────────────────────────────────────────────────

    useEffect(() => {
        fetchInterlocutors();
    }, [fetchInterlocutors]);

    useEffect(() => {
        if (selectedPartner) {
            fetchMessages();
            // Mark messages from this partner as read
            markConversationAsRead(selectedPartner.id);
        }
    }, [selectedPartner, fetchMessages, markConversationAsRead]);

    // Fetch unread counts on mount and periodically
    useEffect(() => {
        fetchUnreadCounts();
        const interval = setInterval(fetchUnreadCounts, 15000); // Refresh every 15 seconds
        return () => clearInterval(interval);
    }, [fetchUnreadCounts]);

    useEffect(() => {
        const rafId = window.requestAnimationFrame(scrollToBottom);
        return () => window.cancelAnimationFrame(rafId);
    }, [messages, scrollToBottom]);

    // ─── Send message ────────────────────────────────────────────────────────

    const handleSendMessage = async (e) => {
        e.preventDefault();
        if (!newMessage.trim() || !selectedPartner) return;

        const chatMsg = {
            senderId: userId, senderName: userName, senderRole: userRole,
            receiverId: selectedPartner.id, receiverName: selectedPartner.name,
            receiverRole: selectedPartner.role, content: newMessage
        };

        try {
            if (connected && stompClientRef.current?.connected) {
                stompClientRef.current.publish({ destination: '/app/chat.send', body: JSON.stringify(chatMsg) });
                // Add message locally immediately (server won't echo back to sender)
                const localMsg = { ...chatMsg, createdAt: new Date().toISOString(), id: `temp-${Date.now()}` };
                setMessages(prev => [...prev, localMsg]);
            } else {
                const response = await fetch('/api/chat/send', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                    body: JSON.stringify(chatMsg)
                });
                if (response.ok) {
                    const saved = await response.json();
                    setMessages(prev => [...prev, saved]);
                    // If partner was not part of interlocutors (possible when using other pages), add it so it appears in the sidebar
                    if (selectedPartner && !interlocutors.some(p => String(p.id) === String(selectedPartner.id))) {
                        setInterlocutors(prev => [selectedPartner, ...prev]);
                    }
                }
            }
            setNewMessage('');
        } catch (error) { console.error("Send error", error); }
    };

    // ─── Render ──────────────────────────────────────────────────────────────

    if (loading) return <div className="chat-loading">{t('chat.loading')}</div>;

    return (
        <div className="chat-container">
            <div className="chat-sidebar">
                <div className="sidebar-header">
                    <h3>{t('chat.conversations')}</h3>
                    <span className={`ws-status ${connected ? 'ws-connected' : 'ws-disconnected'}`}
                        title={connected ? t('chat.online') : t('chat.offline')}>
                        {connected ? '🟢' : '🔴'}
                    </span>
                </div>
                <div className="interlocutors-list">
                    {interlocutors.length === 0 && <p className="no-contacts">{t('chat.noContacts')}</p>}
                    {interlocutors.map(partner => (
                        <div
                            key={partner.id}
                            className={`interlocutor-item ${selectedPartner?.id === partner.id ? 'active' : ''}`}
                            onClick={() => setSelectedPartner(partner)}
                        >
                            <div className="avatar">{partner.name.charAt(0)}</div>
                            <div className="partner-info">
                                <span className="partner-name-row">
                                    <span className="partner-name">{partner.name}</span>
                                    {(unreadStats[partner.id] || 0) > 0 && (
                                        <span className="message-pill-badge">
                                            {unreadStats[partner.id] > 9 ? '9+' : unreadStats[partner.id]}
                                        </span>
                                    )}
                                </span>
                                <span className="partner-role">
                                    {partner.role ? t(`common.${partner.role.toLowerCase()}`) : ''}
                                </span>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            <div className="chat-main">
                {selectedPartner ? (
                    <>
                        <div className="chat-header">
                            <div className="avatar">{selectedPartner.name.charAt(0)}</div>
                            <div className="header-info">
                                <h4>{selectedPartner.name}</h4>
                                <span>{selectedPartner.role ? t(`common.${selectedPartner.role.toLowerCase()}`) : ''}</span>
                            </div>
                        </div>
                        <div className="messages-display" ref={messagesContainerRef}>
                            {messagesLoading ? (
                                <div className="chat-empty-state">
                                    <div className="empty-state-content">{t('chat.loadingMessages')}</div>
                                </div>
                            ) : !messages || messages.length === 0 ? (
                                <div className="chat-empty-state">
                                    <div className="empty-state-content">
                                        <i className="chat-icon">💬</i>
                                        <h3>{t('chat.noMessages')}</h3>
                                    </div>
                                </div>
                            ) : (
                                messages.map((msg, index) => (
                                    <div key={msg.id || index} className={`message-wrapper ${String(msg.senderId) === String(userId) ? 'sent' : 'received'}`}>
                                        <div className="message-content">
                                            <p>{msg.content}</p>
                                            <span className="message-time">
                                                {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                            </span>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>

                        <form className="chat-input-area" onSubmit={handleSendMessage}>
                            <input
                                type="text"
                                placeholder={t('chat.placeholder')}
                                value={newMessage}
                                onChange={(e) => setNewMessage(e.target.value)}
                            />
                            <button type="submit" disabled={!newMessage.trim()}>
                                <svg viewBox="0 0 24 24" width="24" height="24">
                                    <path fill="currentColor" d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" />
                                </svg>
                            </button>
                        </form>
                    </>
                ) : (
                    <div className="no-selection">
                        <div className="no-selection-content">
                            <i className="chat-icon">💬</i>
                            <h3>{t('chat.welcome')}</h3>
                            <p>{t('chat.selectContact')}</p>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default ChatPage;
