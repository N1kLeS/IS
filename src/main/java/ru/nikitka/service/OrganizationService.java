package ru.nikitka.service;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.enterprise.event.Event;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import jakarta.validation.Valid;
import ru.nikitka.dto.OrganizationCreateRequest;
import ru.nikitka.dto.OrganizationMergeRequest;
import ru.nikitka.dto.OrganizationUpdateRequest;
import ru.nikitka.entity.Address;
import ru.nikitka.entity.Coordinates;
import ru.nikitka.entity.Organization;
import ru.nikitka.exception.AddressNotFoundException;
import ru.nikitka.exception.OrganizationNotFoundException;
import ru.nikitka.repository.AddressRepository;
import ru.nikitka.repository.CoordinatesRepository;
import ru.nikitka.repository.OrganizationRepository;
import ru.nikitka.websocket.DataChangedEvent;

import java.util.List;

@ApplicationScoped
public class OrganizationService {

    private final OrganizationRepository organizationRepository;
    private final AddressRepository addressRepository;
    private final CoordinatesRepository coordinatesRepository;
    private final Event<DataChangedEvent> dataChangedEvents;

    protected OrganizationService() {
        this.organizationRepository = null;
        this.addressRepository = null;
        this.coordinatesRepository = null;
        this.dataChangedEvents = null;
    }

    @Inject
    public OrganizationService(OrganizationRepository organizationRepository, AddressRepository addressRepository,
                               CoordinatesRepository coordinatesRepository, Event<DataChangedEvent> dataChangedEvents) {
        this.organizationRepository = organizationRepository;
        this.addressRepository = addressRepository;
        this.coordinatesRepository = coordinatesRepository;
        this.dataChangedEvents = dataChangedEvents;
    }

    public Organization findById(Integer id) {
        if (id == null || id <= 0) {
            throw new IllegalArgumentException("Идентификатор организации должен быть больше нуля");
        }

        Organization organization = organizationRepository.findById(id);
        if (organization == null) {
            throw new OrganizationNotFoundException(id);
        }

        return organization;
    }

    public List<Organization> findAll(int offset, int limit) {
        return findAll(offset, limit, null, null);
    }

    public List<Organization> findAll(int offset, int limit, String nameFilter) {
        return findAll(offset, limit, nameFilter, null);
    }

    public List<Organization> findAll(int offset, int limit, String nameFilter, String fullNameFilter) {
        return findAll(offset, limit, nameFilter, fullNameFilter, "id", true);
    }

    public List<Organization> findAll(int offset, int limit, String nameFilter, String fullNameFilter,
                                      String sortBy, boolean ascending) {
        if (offset < 0) {
            throw new IllegalArgumentException("Смещение не может быть отрицательным");
        }
        if (limit <= 0) {
            throw new IllegalArgumentException("Размер страницы должен быть больше нуля");
        }

        return organizationRepository.findAll(offset, limit, nameFilter, fullNameFilter, sortBy, ascending);
    }

    public Organization findWithMinPostalAddress() {
        Organization result = null;
        for (Organization candidate : organizationRepository.findAllWithPostalAddress()) {
            if (result == null || candidate.getPostalAddress().compareTo(result.getPostalAddress()) < 0) {
                result = candidate;
            }
        }

        return result;
    }

    public long count() {
        return count(null, null);
    }

    public long count(String nameFilter) {
        return count(nameFilter, null);
    }

    public long count(String nameFilter, String fullNameFilter) {
        return organizationRepository.count(nameFilter, fullNameFilter);
    }

    public long countByPostalAddressId(Integer postalAddressId) {
        if (postalAddressId == null || postalAddressId <= 0) {
            throw new IllegalArgumentException("Идентификатор почтового адреса должен быть больше нуля");
        }

        if (addressRepository.findById(postalAddressId) == null) {
            throw new AddressNotFoundException(postalAddressId);
        }

        return organizationRepository.countByPostalAddressId(postalAddressId);
    }

    public long countWithPostalAddressLessThan(Integer postalAddressId) {
        if (postalAddressId == null || postalAddressId <= 0) {
            throw new IllegalArgumentException("Идентификатор почтового адреса должен быть больше нуля");
        }

        Address address = addressRepository.findById(postalAddressId);
        if (address == null) {
            throw new AddressNotFoundException(postalAddressId);
        }

        long count = 0;
        for (Organization organization : organizationRepository.findAllWithPostalAddress()) {
            if (organization.getPostalAddress().compareTo(address) < 0) {
                count++;
            }
        }

        return count;
    }

    @Transactional
    public Organization create(@Valid OrganizationCreateRequest request) {
        if (request == null) {
            throw new IllegalArgumentException("Данные организации не могут быть пустыми");
        }

        Coordinates coordinates = resolveCoordinates(request.getCoordinatesId(), request.getCoordinates());
        Address officialAddress = resolveAddress(request.getOfficialAddressId(), request.getOfficialAddress(),
                "Официальный адрес");
        Address postalAddress = resolveAddress(request.getPostalAddressId(), request.getPostalAddress(),
                "Почтовый адрес");

        Organization organization = new Organization();
        organization.setName(request.getName());
        organization.setCoordinates(coordinates);
        organization.setOfficialAddress(officialAddress);
        organization.setAnnualTurnover(request.getAnnualTurnover());
        organization.setEmployeesCount(request.getEmployeesCount());
        organization.setRating(request.getRating());
        organization.setFullName(request.getFullName());
        organization.setType(request.getType());
        organization.setPostalAddress(postalAddress);

        Organization created = organizationRepository.save(organization);
        dataChangedEvents.fire(new DataChangedEvent());
        return created;
    }

    @Transactional
    public Organization merge(@Valid OrganizationMergeRequest request) {
        if (request == null) {
            throw new IllegalArgumentException("Данные объединения не могут быть пустыми");
        }

        Integer firstId = request.getFirstOrganizationId();
        Integer secondId = request.getSecondOrganizationId();
        if (firstId == null || firstId <= 0 || secondId == null || secondId <= 0) {
            throw new IllegalArgumentException("Идентификаторы исходных организаций должны быть больше нуля");
        }
        if (firstId.equals(secondId)) {
            throw new IllegalArgumentException("Для объединения выберите две разные организации");
        }

        Coordinates coordinates = resolveCoordinates(request.getCoordinatesId(), request.getCoordinates());
        Address officialAddress = resolveAddress(request.getOfficialAddressId(), request.getOfficialAddress(),
                "Официальный адрес");
        Address postalAddress = resolveAddress(request.getPostalAddressId(), request.getPostalAddress(),
                "Почтовый адрес");
        if (officialAddress == null && postalAddress == null) {
            throw new IllegalArgumentException("Укажите хотя бы один адрес новой организации");
        }

        int lowerId = Math.min(firstId, secondId);
        int higherId = Math.max(firstId, secondId);
        Organization first = organizationRepository.findByIdForUpdate(lowerId);
        if (first == null) {
            throw new OrganizationNotFoundException(lowerId);
        }
        Organization second = organizationRepository.findByIdForUpdate(higherId);
        if (second == null) {
            throw new OrganizationNotFoundException(higherId);
        }

        long firstEmployees = first.getEmployeesCount() == null ? 0 : first.getEmployeesCount();
        long secondEmployees = second.getEmployeesCount() == null ? 0 : second.getEmployeesCount();
        long totalEmployees;
        try {
            totalEmployees = Math.addExact(firstEmployees, secondEmployees);
        } catch (ArithmeticException exception) {
            throw new IllegalArgumentException("Суммарное количество сотрудников превышает допустимое значение",
                    exception);
        }

        Organization organization = new Organization();
        organization.setName(request.getName());
        organization.setCoordinates(coordinates);
        organization.setOfficialAddress(officialAddress);
        organization.setAnnualTurnover(request.getAnnualTurnover());
        organization.setEmployeesCount(totalEmployees == 0 ? null : totalEmployees);
        organization.setRating(request.getRating());
        organization.setFullName(request.getFullName());
        organization.setType(request.getType());
        organization.setPostalAddress(postalAddress);

        Organization merged = organizationRepository.save(organization);
        first.setEmployeesCount(null);
        second.setEmployeesCount(null);
        dataChangedEvents.fire(new DataChangedEvent());
        return merged;
    }

    @Transactional
    public Organization update(Integer id, @Valid OrganizationUpdateRequest request) {
        if (request == null) {
            throw new IllegalArgumentException("Данные организации не могут быть пустыми");
        }

        Organization organization = findById(id);
        Coordinates coordinates = resolveCoordinates(request.getCoordinatesId(), request.getCoordinates());
        Address officialAddress = resolveAddress(request.getOfficialAddressId(), request.getOfficialAddress(),
                "Официальный адрес");
        Address postalAddress = resolveAddress(request.getPostalAddressId(), request.getPostalAddress(),
                "Почтовый адрес");

        organization.setName(request.getName());
        organization.setCoordinates(coordinates);
        organization.setOfficialAddress(officialAddress);
        organization.setAnnualTurnover(request.getAnnualTurnover());
        organization.setEmployeesCount(request.getEmployeesCount());
        organization.setRating(request.getRating());
        organization.setFullName(request.getFullName());
        organization.setType(request.getType());
        organization.setPostalAddress(postalAddress);

        dataChangedEvents.fire(new DataChangedEvent());
        return organization;
    }

    @Transactional
    public void delete(Integer id) {
        Organization organization = findById(id);
        organizationRepository.delete(organization);
        dataChangedEvents.fire(new DataChangedEvent());
    }

    @Transactional
    public Organization dismissAllEmployees(Integer id) {
        Organization organization = findById(id);
        organization.setEmployeesCount(null);
        dataChangedEvents.fire(new DataChangedEvent());
        return organization;
    }

    private Coordinates resolveCoordinates(Integer id, Coordinates newCoordinates) {
        if (id != null && newCoordinates != null) {
            throw new IllegalArgumentException("Укажите либо ID координат, либо новую пару координат");
        }
        if (id == null) {
            if (newCoordinates == null) {
                throw new IllegalArgumentException("Укажите координаты или ID существующих координат");
            }
            return newCoordinates;
        }

        Coordinates coordinates = coordinatesRepository.findById(id);
        if (coordinates == null) {
            throw new IllegalArgumentException("Координаты с ID " + id + " не найдены");
        }

        return coordinates;
    }

    private Address resolveAddress(Integer id, Address newAddress, String label) {
        if (id != null && newAddress != null) {
            throw new IllegalArgumentException(label + ": укажите либо ID, либо данные нового адреса");
        }
        if (id == null) {
            return newAddress;
        }

        Address address = addressRepository.findById(id);
        if (address == null) {
            throw new IllegalArgumentException(label + " с ID " + id + " не найден");
        }

        return address;
    }
}
