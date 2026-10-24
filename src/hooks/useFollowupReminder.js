import { useEffect, useRef, useCallback } from 'react';

const REMINDER_KEY = 'niltone_followup_reminder_last';
const INTERVAL_MS = 30 * 60 * 1000; // 30 minutes

/**
 * useFollowupReminder
 * - Requests browser notification permission once
 * - Fires a desktop notification for overdue & today's followups on mount
 * - Re-fires every 30 minutes if tab is active
 * - Returns { overdueCount, todayCount, lastChecked }
 */
export const useFollowupReminder = ({ overdueCount = 0, todayCount = 0, followups = [] }) => {
  const intervalRef = useRef(null);
  const notifiedRef = useRef(false);

  // Request browser notification permission
  const requestPermission = useCallback(async () => {
    if (!('Notification' in window)) return 'denied';
    if (Notification.permission === 'granted') return 'granted';
    if (Notification.permission !== 'denied') {
      const perm = await Notification.requestPermission();
      return perm;
    }
    return Notification.permission;
  }, []);

  // Show a browser desktop notification
  const showBrowserNotification = useCallback((title, body, tag = 'followup-reminder') => {
    if (Notification.permission !== 'granted') return;
    try {
      const n = new Notification(title, {
        body,
        tag, // prevents duplicate notifications with same tag
        icon: '/favicon.ico',
        badge: '/favicon.ico',
        requireInteraction: false,
        silent: false,
      });
      // Auto-close after 8 seconds
      setTimeout(() => n.close(), 8000);
      n.onclick = () => {
        window.focus();
        n.close();
      };
    } catch (e) {
      // Notifications blocked or not supported
    }
  }, []);

  // Main reminder fire logic
  const fireReminders = useCallback(async () => {
    // Rate-limit: only fire once per 25 mins per session
    const lastStr = sessionStorage.getItem(REMINDER_KEY);
    const now = Date.now();
    if (lastStr && now - parseInt(lastStr, 10) < 25 * 60 * 1000) return;

    await requestPermission();

    if (overdueCount > 0 && todayCount > 0) {
      showBrowserNotification(
        `⚠️ ${overdueCount} Overdue + ${todayCount} Today`,
        `You have ${overdueCount} overdue follow-up${overdueCount > 1 ? 's' : ''} and ${todayCount} scheduled for today. Take action now!`,
        'followup-overdue-today'
      );
    } else if (overdueCount > 0) {
      showBrowserNotification(
        `⚠️ ${overdueCount} Overdue Follow-up${overdueCount > 1 ? 's' : ''}`,
        `You have ${overdueCount} follow-up${overdueCount > 1 ? 's' : ''} that are past their due date. Mark them complete or reschedule.`,
        'followup-overdue'
      );
    } else if (todayCount > 0) {
      showBrowserNotification(
        `📅 ${todayCount} Follow-up${todayCount > 1 ? 's' : ''} Today`,
        `You have ${todayCount} follow-up${todayCount > 1 ? 's' : ''} scheduled for today. Stay on top of your sales pipeline!`,
        'followup-today'
      );
    }

    sessionStorage.setItem(REMINDER_KEY, String(now));
  }, [overdueCount, todayCount, requestPermission, showBrowserNotification]);

  // On mount: request permission + fire immediately
  useEffect(() => {
    if (!notifiedRef.current) {
      notifiedRef.current = true;
      requestPermission();
    }
  }, [requestPermission]);

  // Fire when counts change (new data loaded) + every 30 min interval
  useEffect(() => {
    // Only fire if there's something to notify
    if (overdueCount > 0 || todayCount > 0) {
      fireReminders();
    }

    // Set interval to re-check
    intervalRef.current = setInterval(() => {
      if (overdueCount > 0 || todayCount > 0) {
        // Force fire (bypass rate limit) on interval
        sessionStorage.removeItem(REMINDER_KEY);
        fireReminders();
      }
    }, INTERVAL_MS);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [overdueCount, todayCount, fireReminders]);

  // Get upcoming followup in next 15 mins (for precise reminders)
  const getUpcomingSoonFollowups = useCallback(() => {
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];
    return followups.filter(f => {
      if (f.status === 'Completed') return false;
      if (f.scheduledDate !== todayStr) return false;
      // If scheduledTime exists, check if within 15 min
      if (f.scheduledTime) {
        const [h, m] = f.scheduledTime.split(':').map(Number);
        const scheduled = new Date();
        scheduled.setHours(h, m, 0, 0);
        const diffMin = (scheduled - now) / 60000;
        return diffMin >= 0 && diffMin <= 15;
      }
      return false;
    });
  }, [followups]);

  return {
    requestPermission,
    fireReminders,
    getUpcomingSoonFollowups,
    notificationSupported: 'Notification' in window,
    notificationPermission: typeof window !== 'undefined' && 'Notification' in window
      ? Notification.permission
      : 'denied',
  };
};
