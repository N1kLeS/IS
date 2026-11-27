package ru.nikitka.websocket;

import jakarta.enterprise.context.Dependent;
import jakarta.inject.Inject;
import jakarta.websocket.OnClose;
import jakarta.websocket.OnError;
import jakarta.websocket.OnOpen;
import jakarta.websocket.Session;
import jakarta.websocket.server.ServerEndpoint;

import java.io.IOException;
import java.util.logging.Level;
import java.util.logging.Logger;

@Dependent
@ServerEndpoint("/ws/updates")
public class DataWebSocketEndpoint {

    private static final Logger LOGGER = Logger.getLogger(DataWebSocketEndpoint.class.getName());

    @Inject
    private DataUpdateBroadcaster broadcaster;

    @OnOpen
    public void onOpen(Session session) {
        broadcaster.addSession(session);
    }

    @OnClose
    public void onClose(Session session) {
        broadcaster.removeSession(session);
    }

    @OnError
    public void onError(Session session, Throwable error) {
        LOGGER.log(Level.WARNING, "Ошибка WebSocket-подключения", error);
        if (session == null) {
            return;
        }

        broadcaster.removeSession(session);
        try {
            session.close();
        } catch (IOException | RuntimeException exception) {
            LOGGER.log(Level.FINE, "Не удалось закрыть WebSocket-подключение после ошибки", exception);
        }
    }
}
