package ru.nikitka.service;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.enterprise.event.Event;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import ru.nikitka.entity.Address;
import ru.nikitka.exception.AddressNotFoundException;
import ru.nikitka.repository.AddressRepository;
import ru.nikitka.repository.OrganizationRepository;
import ru.nikitka.websocket.DataChangedEvent;

import java.util.List;

@ApplicationScoped
public class AddressService {

    private final AddressRepository addressRepository;
    private final OrganizationRepository organizationRepository;
    private final Event<DataChangedEvent> dataChangedEvents;

    protected AddressService() {
        this.addressRepository = null;
        this.organizationRepository = null;
        this.dataChangedEvents = null;
    }

    @Inject
    public AddressService(AddressRepository addressRepository, OrganizationRepository organizationRepository,
                          Event<DataChangedEvent> dataChangedEvents) {
        this.addressRepository = addressRepository;
        this.organizationRepository = organizationRepository;
        this.dataChangedEvents = dataChangedEvents;
    }

    public List<Address> findAll(int offset, int limit) {
        if (offset < 0) {
            throw new IllegalArgumentException("Смещение не может быть отрицательным");
        }
        if (limit <= 0) {
            throw new IllegalArgumentException("Размер страницы должен быть больше нуля");
        }

        return addressRepository.findAll(offset, limit);
    }

    @Transactional
    public void delete(Integer id) {
        if (id == null || id <= 0) {
            throw new IllegalArgumentException("Идентификатор адреса должен быть больше нуля");
        }

        Address address = addressRepository.findById(id);
        if (address == null) {
            throw new AddressNotFoundException(id);
        }

        if (organizationRepository.existsByAddressId(id)) {
            throw new IllegalArgumentException("Адрес используется организацией и не может быть удалён");
        }

        addressRepository.delete(address);
        dataChangedEvents.fire(new DataChangedEvent());
    }
}
