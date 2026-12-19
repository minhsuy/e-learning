'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { aiTutorService } from '@/services/ai-tutor.service';
import {
  AiTutorMessage,
  AiTutorSession,
  RagStatus,
} from '@/types/ai-tutor';
import { AppApiError } from '@/types/api';
import { toast } from '@/lib/toast';

interface UseAiTutorOptions {
  lessonId?: string;
  isEnrolled?: boolean;
  autoLoad?: boolean;
}

export interface UseAiTutorReturn {
  // State
  sessions: AiTutorSession[];
  activeSessionId: string | null;
  activeSession: AiTutorSession | null;
  messages: AiTutorMessage[];
  isLoadingSessions: boolean;
  isLoadingMessages: boolean;
  isSending: boolean;
  isCreatingSession: boolean;
  error: string | null;
  ragStatus: RagStatus | null;
  statusFilter: 'active' | 'archived' | 'all';

  // Actions
  setStatusFilter: (status: 'active' | 'archived' | 'all') => void;
  loadSessions: (status?: 'active' | 'archived' | 'all') => Promise<void>;
  selectSession: (sessionId: string) => Promise<void>;
  createSession: (title?: string) => Promise<AiTutorSession | null>;
  sendMessage: (content: string) => Promise<boolean>;
  renameSession: (sessionId: string, newTitle: string) => Promise<boolean>;
  archiveSession: (sessionId: string) => Promise<boolean>;
  unarchiveSession: (sessionId: string) => Promise<boolean>;
  deleteSession: (sessionId: string, permanent?: boolean) => Promise<boolean>;
  clearError: () => void;
}

function formatAiTutorError(err: unknown, fallback: string): string {
  if (err instanceof AppApiError) {
    const base = err.message?.trim() || fallback;
    if (err.errorCode && err.statusCode >= 500) {
      return `${base} (${err.errorCode})`;
    }
    return base;
  }
  if (err instanceof Error && err.message.trim()) {
    return err.message.trim();
  }
  return fallback;
}

export function useAiTutor({
  lessonId,
  isEnrolled = true,
  autoLoad = true,
}: UseAiTutorOptions): UseAiTutorReturn {
  const [sessions, setSessions] = useState<AiTutorSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<AiTutorMessage[]>([]);
  const [isLoadingSessions, setIsLoadingSessions] = useState<boolean>(false);
  const [isLoadingMessages, setIsLoadingMessages] = useState<boolean>(false);
  const [isSending, setIsSending] = useState<boolean>(false);
  const [isCreatingSession, setIsCreatingSession] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [ragStatus, setRagStatus] = useState<RagStatus | null>(null);
  const [statusFilter, setStatusFilterState] = useState<'active' | 'archived' | 'all'>('active');

  // Synchronous refs to prevent stale closures and race conditions across clicks / lesson switches
  const currentLessonIdRef = useRef<string | undefined>(lessonId);
  const activeSessionIdRef = useRef<string | null>(null);
  const sessionsRef = useRef<AiTutorSession[]>([]);
  const isSendingRef = useRef<boolean>(false);
  const isCreatingSessionRef = useRef<boolean>(false);
  const skipNextFilterLoadRef = useRef<boolean>(false);

  // Active abort controllers
  const sessionsAbortRef = useRef<AbortController | null>(null);
  const messagesAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    currentLessonIdRef.current = lessonId;
  }, [lessonId]);

  useEffect(() => {
    sessionsRef.current = sessions;
  }, [sessions]);

  const setActiveSessionIdSafe = useCallback((nextId: string | null) => {
    activeSessionIdRef.current = nextId;
    setActiveSessionId(nextId);
  }, []);

  const setStatusFilter = useCallback((next: 'active' | 'archived' | 'all') => {
    skipNextFilterLoadRef.current = false;
    setStatusFilterState(next);
  }, []);

  const clearError = useCallback(() => setError(null), []);

  const activeSession = sessions.find((s) => s.id === activeSessionId) || null;

  // Load message history for a specific session
  const selectSession = useCallback(
    async (sessionId: string) => {
      const targetSessionId = sessionId?.trim();
      const targetLessonId = currentLessonIdRef.current;
      if (!targetSessionId || !targetLessonId) return;

      setActiveSessionIdSafe(targetSessionId);
      setError(null);
      setRagStatus(null);

      if (messagesAbortRef.current) {
        messagesAbortRef.current.abort();
      }
      const controller = new AbortController();
      messagesAbortRef.current = controller;

      setIsLoadingMessages(true);

      try {
        const res = await aiTutorService.getSession(
          targetSessionId,
          { limit: 100 },
          { signal: controller.signal }
        );

        if (
          currentLessonIdRef.current !== targetLessonId ||
          activeSessionIdRef.current !== targetSessionId
        ) {
          return;
        }

        if (res.success) {
          // Robust extraction: support top-level res.messages, res.data.messages, or res.data
          let fetchedMessages: AiTutorMessage[] = [];
          if (Array.isArray(res.messages)) {
            fetchedMessages = res.messages;
          } else if (
            res.data &&
            typeof res.data === 'object' &&
            'messages' in res.data &&
            Array.isArray((res.data as { messages?: unknown }).messages)
          ) {
            fetchedMessages = (res.data as { messages: AiTutorMessage[] }).messages;
          } else if (Array.isArray(res.data)) {
            fetchedMessages = res.data as unknown as AiTutorMessage[];
          }

          // Ensure messages are sorted chronologically
          fetchedMessages = [...fetchedMessages].sort(
            (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
          );

          setMessages(fetchedMessages);

          // Update session metadata in local list if returned
          let sessionObj: AiTutorSession | null = null;
          if (res.data && typeof res.data === 'object') {
            const dataObj = res.data as Record<string, unknown>;
            if (typeof dataObj.id === 'string') {
              sessionObj = res.data as AiTutorSession;
            } else if (dataObj.session && typeof dataObj.session === 'object') {
              sessionObj = dataObj.session as AiTutorSession;
            }
          }

          if (sessionObj) {
            setSessions((prev) =>
              prev.map((s) => (s.id === targetSessionId ? { ...s, ...sessionObj } : s))
            );
          }
        }
      } catch (err: unknown) {
        if (currentLessonIdRef.current !== targetLessonId) return;
        if (err instanceof Error && err.name === 'AbortError') return;

        const msg = formatAiTutorError(err, 'Không thể tải lịch sử trò chuyện.');
        setError(msg);
      } finally {
        if (
          currentLessonIdRef.current === targetLessonId &&
          messagesAbortRef.current === controller
        ) {
          setIsLoadingMessages(false);
        }
      }
    },
    [setActiveSessionIdSafe]
  );

  // Load sessions for current lesson (does NOT depend on activeSessionId to avoid reload loops)
  const loadSessions = useCallback(
    async (status: 'active' | 'archived' | 'all' = statusFilter) => {
      const targetLessonId = lessonId?.trim();
      if (!targetLessonId) {
        setSessions([]);
        setActiveSessionIdSafe(null);
        setMessages([]);
        setRagStatus(null);
        return;
      }

      if (sessionsAbortRef.current) {
        sessionsAbortRef.current.abort();
      }
      if (messagesAbortRef.current) {
        messagesAbortRef.current.abort();
      }
      const controller = new AbortController();
      sessionsAbortRef.current = controller;

      setIsLoadingSessions(true);
      setError(null);

      try {
        const res = await aiTutorService.listSessions(
          targetLessonId,
          {
            status: status === 'all' ? undefined : status,
            includeArchived: status === 'all' || status === 'archived',
            limit: 50,
          },
          { signal: controller.signal }
        );

        if (currentLessonIdRef.current !== targetLessonId) return;

        if (res.success && Array.isArray(res.data)) {
          setSessions(res.data);

          if (res.data.length > 0) {
            const currentId = activeSessionIdRef.current;
            const chosen =
              (currentId && res.data.find((s) => s.id === currentId)) ||
              res.data.find((s) => s.isActive) ||
              res.data[0];

            setActiveSessionIdSafe(chosen.id);
            void selectSession(chosen.id);
          } else {
            setActiveSessionIdSafe(null);
            setMessages([]);
          }
        }
      } catch (err: unknown) {
        if (currentLessonIdRef.current !== targetLessonId) return;
        if (err instanceof Error && err.name === 'AbortError') return;

        const msg = formatAiTutorError(err, 'Không thể tải danh sách cuộc trò chuyện.');
        setError(msg);
      } finally {
        if (
          currentLessonIdRef.current === targetLessonId &&
          sessionsAbortRef.current === controller
        ) {
          setIsLoadingSessions(false);
        }
      }
    },
    [lessonId, selectSession, setActiveSessionIdSafe, statusFilter]
  );

  // Create new session (with synchronous in-flight guard to prevent duplicate tabs)
  const createSession = useCallback(
    async (title?: string): Promise<AiTutorSession | null> => {
      const targetLessonId = lessonId?.trim();
      if (!targetLessonId || isCreatingSessionRef.current || isSendingRef.current) {
        return null;
      }

      if (!isEnrolled) {
        const msg = 'Bạn cần ghi danh vào khóa học để tạo cuộc trò chuyện với AI Tutor.';
        setError(msg);
        toast.warning(msg);
        return null;
      }

      isCreatingSessionRef.current = true;
      setIsCreatingSession(true);
      setError(null);

      // Abort any in-flight message fetch so it cannot overwrite the brand-new empty session
      if (messagesAbortRef.current) {
        messagesAbortRef.current.abort();
      }
      setIsLoadingMessages(false);

      try {
        const trimmedTitle = title?.trim();
        const res = await aiTutorService.createSession(
          targetLessonId,
          trimmedTitle ? { title: trimmedTitle } : undefined
        );

        if (currentLessonIdRef.current !== targetLessonId) {
          return null;
        }

        if (res.success && res.data?.id) {
          const newSession = res.data;

          if (statusFilter === 'archived') {
            skipNextFilterLoadRef.current = true;
            setStatusFilterState('active');
            setSessions([newSession]);
          } else {
            setSessions((prev) => [newSession, ...prev.filter((s) => s.id !== newSession.id)]);
          }

          setActiveSessionIdSafe(newSession.id);
          setMessages([]);
          setRagStatus(null);
          toast.success('Đã tạo cuộc trò chuyện mới với AI Tutor!');
          return newSession;
        }

        const fallbackMsg = res.message || 'Không thể tạo cuộc trò chuyện mới.';
        setError(fallbackMsg);
        toast.error(fallbackMsg);
        return null;
      } catch (err: unknown) {
        if (currentLessonIdRef.current !== targetLessonId) return null;
        const msg = formatAiTutorError(err, 'Không thể tạo cuộc trò chuyện mới.');
        setError(msg);
        toast.error(msg);
        return null;
      } finally {
        isCreatingSessionRef.current = false;
        setIsCreatingSession(false);
      }
    },
    [isEnrolled, lessonId, setActiveSessionIdSafe, statusFilter]
  );

  // Send student question
  const sendMessage = useCallback(
    async (content: string): Promise<boolean> => {
      const trimmed = content.trim();
      if (!trimmed || isSendingRef.current || isCreatingSessionRef.current) return false;

      if (trimmed.length < 2) {
        toast.warning('Câu hỏi phải chứa ít nhất 2 ký tự.');
        return false;
      }

      const targetLessonId = lessonId?.trim();
      if (!targetLessonId) {
        toast.warning('Vui lòng chọn bài học trước khi đặt câu hỏi.');
        return false;
      }

      if (!isEnrolled) {
        toast.warning('Bạn cần ghi danh vào khóa học để sử dụng trợ lý AI Tutor.');
        return false;
      }

      // Guard against sending to a stale/archived session
      const currentSessionId = activeSessionIdRef.current;
      const matchedSession = currentSessionId
        ? sessionsRef.current.find((s) => s.id === currentSessionId && s.lessonId === targetLessonId)
        : undefined;

      if (matchedSession && !matchedSession.isActive) {
        const msg = 'Phiên trò chuyện này đã được lưu trữ. Vui lòng tạo cuộc trò chuyện mới hoặc khôi phục phiên.';
        setError(msg);
        toast.warning(msg);
        return false;
      }

      isSendingRef.current = true;
      setIsSending(true);
      setError(null);
      setRagStatus(null);

      // Cancel any pending session-history fetch so it cannot clobber the optimistic message
      if (messagesAbortRef.current) {
        messagesAbortRef.current.abort();
      }
      setIsLoadingMessages(false);

      let targetSessionId = matchedSession?.id ?? null;

      // 1. If no active session exists for this lesson, create one on the fly first
      if (!targetSessionId) {
        isCreatingSessionRef.current = true;
        setIsCreatingSession(true);
        try {
          const autoTitle = trimmed.length > 40 ? `${trimmed.substring(0, 37)}...` : trimmed;
          const created = await aiTutorService.createSession(targetLessonId, { title: autoTitle });

          if (currentLessonIdRef.current !== targetLessonId) {
            return false;
          }

          if (created.success && created.data?.id) {
            targetSessionId = created.data.id;
            if (statusFilter === 'archived') {
              skipNextFilterLoadRef.current = true;
              setStatusFilterState('active');
              setSessions([created.data]);
            } else {
              setSessions((prev) => [created.data, ...prev.filter((s) => s.id !== created.data.id)]);
            }
            setActiveSessionIdSafe(created.data.id);
          } else {
            throw new Error(created.message || 'Không thể khởi tạo phiên trò chuyện cho câu hỏi này.');
          }
        } catch (sessionErr: unknown) {
          if (currentLessonIdRef.current === targetLessonId) {
            const msg = formatAiTutorError(sessionErr, 'Lỗi khởi tạo phiên trò chuyện.');
            setError(msg);
            toast.error(msg);
          }
          return false;
        } finally {
          isCreatingSessionRef.current = false;
          setIsCreatingSession(false);
        }
      }

      // 2. Optimistic user message rendering
      const tempUserMsgId = `temp-${Date.now()}`;
      const optimisticUserMsg: AiTutorMessage = {
        id: tempUserMsgId,
        sessionId: targetSessionId,
        role: 'user',
        content: trimmed,
        citations: [],
        createdAt: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, optimisticUserMsg]);

      try {
        const res = await aiTutorService.sendMessage(targetSessionId, { content: trimmed });

        if (currentLessonIdRef.current !== targetLessonId) {
          return false;
        }

        if (res.success && res.data) {
          const { userMessage, assistantMessage, ragStatus: status } = res.data;

          if (activeSessionIdRef.current === targetSessionId) {
            setRagStatus(status);
            setMessages((prev) => {
              const filtered = prev.filter((m) => m.id !== tempUserMsgId);
              return [...filtered, userMessage, assistantMessage];
            });
          }

          // Update session message count, auto-title (if default), & updatedAt in local sessions list
          setSessions((prev) =>
            prev.map((s) => {
              if (s.id === targetSessionId) {
                const isDefaultTitle = s.title === 'Cuộc trò chuyện mới' || s.title === 'New Chat';
                const autoTitle = trimmed.length > 50 ? `${trimmed.slice(0, 50).trim()}...` : trimmed;
                return {
                  ...s,
                  title: isDefaultTitle ? autoTitle : s.title,
                  updatedAt: assistantMessage.createdAt || new Date().toISOString(),
                  _count: {
                    messages: (s._count?.messages || 0) + 2,
                  },
                };
              }
              return s;
            })
          );

          return true;
        }

        throw new Error(res.message || 'Không nhận được phản hồi từ AI Tutor.');
      } catch (err: unknown) {
        if (currentLessonIdRef.current !== targetLessonId) {
          return false;
        }

        // Rollback optimistic message on failure
        if (activeSessionIdRef.current === targetSessionId) {
          setMessages((prev) => prev.filter((m) => m.id !== tempUserMsgId));
        }

        const msg = formatAiTutorError(err, 'Có lỗi xảy ra khi gửi câu hỏi đến AI Tutor.');
        setError(msg);
        toast.error(msg);
        return false;
      } finally {
        isSendingRef.current = false;
        setIsSending(false);
      }
    },
    [isEnrolled, lessonId, setActiveSessionIdSafe, statusFilter]
  );

  // Rename session
  const renameSession = useCallback(
    async (sessionId: string, newTitle: string): Promise<boolean> => {
      const trimmed = newTitle.trim();
      if (!trimmed) return false;

      try {
        const res = await aiTutorService.updateSession(sessionId, { title: trimmed });
        if (res.success && res.data) {
          setSessions((prev) =>
            prev.map((s) => (s.id === sessionId ? { ...s, title: trimmed, updatedAt: res.data.updatedAt } : s))
          );
          toast.success('Đã đổi tên cuộc trò chuyện.');
          return true;
        }
        return false;
      } catch (err: unknown) {
        const msg = formatAiTutorError(err, 'Đổi tên thất bại.');
        toast.error(msg);
        return false;
      }
    },
    []
  );

  // Archive session (soft delete)
  const archiveSession = useCallback(
    async (sessionId: string): Promise<boolean> => {
      try {
        const res = await aiTutorService.deleteSession(sessionId, { permanent: false });
        if (res.success) {
          toast.success('Đã lưu trữ cuộc trò chuyện.');

          const updatedList = sessionsRef.current
            .map((s) => (s.id === sessionId ? { ...s, isActive: false } : s))
            .filter((s) => (statusFilter === 'active' ? s.isActive : true));

          setSessions(updatedList);

          if (activeSessionIdRef.current === sessionId) {
            const nextSession = updatedList.find((s) => s.isActive) || updatedList[0];
            if (nextSession) {
              void selectSession(nextSession.id);
            } else {
              setActiveSessionIdSafe(null);
              setMessages([]);
              setRagStatus(null);
            }
          }
          return true;
        }
        return false;
      } catch (err: unknown) {
        const msg = formatAiTutorError(err, 'Lưu trữ thất bại.');
        toast.error(msg);
        return false;
      }
    },
    [selectSession, setActiveSessionIdSafe, statusFilter]
  );

  // Unarchive session
  const unarchiveSession = useCallback(
    async (sessionId: string): Promise<boolean> => {
      try {
        const res = await aiTutorService.updateSession(sessionId, { isActive: true });
        if (res.success && res.data) {
          toast.success('Đã khôi phục cuộc trò chuyện.');
          setSessions((prev) =>
            prev.map((s) => (s.id === sessionId ? { ...s, isActive: true } : s))
          );
          return true;
        }
        return false;
      } catch (err: unknown) {
        const msg = formatAiTutorError(err, 'Khôi phục thất bại.');
        toast.error(msg);
        return false;
      }
    },
    []
  );

  // Permanent delete session
  const deleteSession = useCallback(
    async (sessionId: string, permanent = true): Promise<boolean> => {
      try {
        const res = await aiTutorService.deleteSession(sessionId, { permanent });
        if (res.success) {
          toast.success('Đã xóa vĩnh viễn cuộc trò chuyện.');
          const remaining = sessionsRef.current.filter((s) => s.id !== sessionId);
          setSessions(remaining);

          if (activeSessionIdRef.current === sessionId) {
            const nextSession = remaining.find((s) => s.isActive) || remaining[0];
            if (nextSession) {
              void selectSession(nextSession.id);
            } else {
              setActiveSessionIdSafe(null);
              setMessages([]);
              setRagStatus(null);
            }
          }
          return true;
        }
        return false;
      } catch (err: unknown) {
        const msg = formatAiTutorError(err, 'Xóa thất bại.');
        toast.error(msg);
        return false;
      }
    },
    [selectSession, setActiveSessionIdSafe]
  );

  // Track previous lessonId to reset state cleanly across lesson switches
  const prevLessonIdRef = useRef<string | undefined>(lessonId);

  // Initial load when lessonId, autoLoad, or statusFilter changes
  useEffect(() => {
    if (skipNextFilterLoadRef.current) {
      skipNextFilterLoadRef.current = false;
      return;
    }

    const lessonChanged = prevLessonIdRef.current !== lessonId;
    prevLessonIdRef.current = lessonId;

    let isCancelled = false;
    queueMicrotask(() => {
      if (isCancelled) return;
      if (lessonChanged) {
        setSessions([]);
        setActiveSessionIdSafe(null);
        setMessages([]);
        setRagStatus(null);
        setError(null);
      }

      if (autoLoad && lessonId) {
        void loadSessions(statusFilter);
      } else if (!lessonChanged) {
        setSessions([]);
        setActiveSessionIdSafe(null);
        setMessages([]);
        setRagStatus(null);
      }
    });

    return () => {
      isCancelled = true;
      if (sessionsAbortRef.current) sessionsAbortRef.current.abort();
      if (messagesAbortRef.current) messagesAbortRef.current.abort();
    };
  }, [autoLoad, lessonId, loadSessions, setActiveSessionIdSafe, statusFilter]);

  return {
    sessions,
    activeSessionId,
    activeSession,
    messages,
    isLoadingSessions,
    isLoadingMessages,
    isSending,
    isCreatingSession,
    error,
    ragStatus,
    statusFilter,
    setStatusFilter,
    loadSessions,
    selectSession,
    createSession,
    sendMessage,
    renameSession,
    archiveSession,
    unarchiveSession,
    deleteSession,
    clearError,
  };
}
