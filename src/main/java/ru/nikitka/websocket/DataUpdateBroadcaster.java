package ru.nikitka.websocket;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.enterprise.event.Observes;
import jakarta.enterprise.event.TransactionPhase;
import jakarta.websocket.Session;

import java.io.IOException;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.logging.Level;
import java.util.logging.Logger;

@ApplicationScoped
public class DataUpdateBroadcaster {

    private static final Logger LOGGER = Logger.getLogger(DataUpdateBroadcaster.class.getName());
    private static final String MESSAGE = "{\"type\":\"DATA_CHANGED\"}";
    private static final long SEND_TIMEOUT_MILLIS = 5000;

    private final Set<Session> sessions = ConcurrentHashMap.newKeySet();

    public void addSession(Session session) {
        session.getAsyncRemote().setSendTimeout(SEND_TIMEOUT_MILLIS);
        sessions.add(session);
    }

    public void removeSession(Session session) {
        sessions.remove(session);
    }

    public void onDataChanged(
            @Observes(during = TransactionPhase.AFTER_SUCCESS) DataChangedEvent event) {
        for (Session session : sessions) {
            try {
                if (!session.isOpen()) {
                    sessions.remove(session);
                    continue;
                }

                session.getAsyncRemote().sendText(MESSAGE, result -> {
                    if (!result.isOK()) {
                        discardSession(session, result.getException());
                    }
                });
            } catch (RuntimeException exception) {
                discardSession(session, exception);
            }
        }
    }

    private void discardSession(Session session, Throwable cause) {
        sessions.remove(session);
        LOGGER.log(Level.WARNING, "Не удалось отправить WebSocket-уведомление", cause);
        try {
            session.close();
        } catch (IOException | RuntimeException exception) {
            LOGGER.log(Level.FINE, "Не удалось закрыть WebSocket-подключение", exception);
        }
    }
}
