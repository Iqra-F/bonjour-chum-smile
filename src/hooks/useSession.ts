import { useState, useEffect, useCallback, useRef } from 'react';

const INACTIVITY_TIMEOUT = 5 * 60 * 1000; // ✅ Change from 2 to 5 minutes
const METRICS_WEBHOOK_URL = 'https://n8n.3dsmilesolutions.ai/webhook/extract-metrics';

export const useSession = () => {
  const [sessionActive, setSessionActive] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [sessionStartTime, setSessionStartTime] = useState<string | null>(null);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  const generateSessionId = useCallback(() => {
    const contactId = localStorage.getItem('ghl_contact_id');
    const timestamp = Date.now();
    return `${contactId || 'temp'}_session_${timestamp}`;
  }, []);

  const startSession = useCallback(() => {
    const newSessionId = generateSessionId();
    const startTime = new Date().toISOString();

    setSessionId(newSessionId);
    setSessionStartTime(startTime);
    setSessionActive(true);

    sessionStorage.setItem('current_session_id', newSessionId);
    sessionStorage.setItem('session_start_time', startTime);
    sessionStorage.setItem('session_active', 'true');
    sessionStorage.setItem('last_activity', Date.now().toString());

    console.log('🟢 Session started:', newSessionId);
  }, [generateSessionId]);

  const updateActivity = useCallback(() => {
    const now = Date.now();
    sessionStorage.setItem('last_activity', now.toString());

    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    timeoutRef.current = setTimeout(() => {
      console.log('⏰ Session timed out due to inactivity');
      endSession('inactivity_timeout');
    }, INACTIVITY_TIMEOUT);
  }, []);

  const endSession = useCallback(async (reason: string) => {
    if (!sessionActive || !sessionId) return;

    const endTime = new Date().toISOString();

    try {
      const contactId = localStorage.getItem('ghl_contact_id');
      if (contactId && sessionStartTime) {
        await fetch(METRICS_WEBHOOK_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            session_id: sessionId,
            contact_id: contactId,
            session_start_time: sessionStartTime,
            session_end_time: endTime,
            end_reason: reason
          })
        });
      }
    } catch (error) {
      console.warn('Failed to extract metrics:', error);
    }

    setSessionActive(false);
    sessionStorage.removeItem('current_session_id');
    sessionStorage.removeItem('session_start_time');
    sessionStorage.removeItem('session_active');

    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    console.log('🔴 Session ended:', reason);
  }, [sessionActive, sessionId, sessionStartTime]);

  useEffect(() => {
    const lastActivity = sessionStorage.getItem('last_activity');
    const storedSessionId = sessionStorage.getItem('current_session_id');
    const storedActive = sessionStorage.getItem('session_active') === 'true';

    if (lastActivity && storedSessionId && storedActive) {
      const timeSinceActivity = Date.now() - parseInt(lastActivity);
      
      if (timeSinceActivity < INACTIVITY_TIMEOUT) {
        setSessionId(storedSessionId);
        setSessionStartTime(sessionStorage.getItem('session_start_time'));
        setSessionActive(true);
        updateActivity();
        console.log('🔄 Session resumed');
      }
    }

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [updateActivity]);

  return {
    sessionActive,
    sessionId,
    sessionStartTime,
    startSession,
    endSession,
    updateActivity
  };
};
