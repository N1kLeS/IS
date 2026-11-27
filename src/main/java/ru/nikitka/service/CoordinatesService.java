package ru.nikitka.service;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.enterprise.event.Event;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import ru.nikitka.entity.Coordinates;
import ru.nikitka.exception.CoordinatesNotFoundException;
import ru.nikitka.repository.CoordinatesRepository;
import ru.nikitka.repository.OrganizationRepository;
import ru.nikitka.websocket.DataChangedEvent;

import java.util.List;

@ApplicationScoped
public class CoordinatesService {

    private final CoordinatesRepository coordinatesRepository;
    private final OrganizationRepository organizationRepository;
    private final Event<DataChangedEvent> dataChangedEvents;

    protected CoordinatesService() {
        this.coordinatesRepository = null;
        this.organizationRepository = null;
        this.dataChangedEvents = null;
    }

    @Inject
    public CoordinatesService(CoordinatesRepository coordinatesRepository, OrganizationRepository organizationRepository,
                              Event<DataChangedEvent> dataChangedEvents) {
        this.coordinatesRepository = coordinatesRepository;
        this.organizationRepository = organizationRepository;
        this.dataChangedEvents = dataChangedEvents;
    }

    public List<Coordinates> findAll(int offset, int limit) {
        if (offset < 0) {
            throw new IllegalArgumentException("Смещение не может быть отрицательным");
        }
        if (limit <= 0) {
            throw new IllegalArgumentException("Размер страницы должен быть больше нуля");
        }

        return coordinatesRepository.findAll(offset, limit);
    }

    @Transactional
    public void delete(Integer id) {
        if (id == null || id <= 0) {
            throw new IllegalArgumentException("Идентификатор координат должен быть больше нуля");
        }

        Coordinates coordinates = coordinatesRepository.findById(id);
        if (coordinates == null) {
            throw new CoordinatesNotFoundException(id);
        }

        if (organizationRepository.existsByCoordinatesId(id)) {
            throw new IllegalArgumentException("Координаты используются организацией и не могут быть удалены");
        }

        coordinatesRepository.delete(coordinates);
        dataChangedEvents.fire(new DataChangedEvent());
    }
}
