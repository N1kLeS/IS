package ru.nikitka.repository;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;
import jakarta.persistence.PersistenceContext;
import jakarta.persistence.TypedQuery;
import ru.nikitka.entity.Organization;

import java.util.List;
import java.util.Locale;

@ApplicationScoped
public class OrganizationRepository {

    @PersistenceContext(unitName = "organizationPU")
    private EntityManager entityManager;

    public Organization findById(Integer id) {
        return entityManager.find(Organization.class, id);
    }

    public Organization findByIdForUpdate(Integer id) {
        return entityManager.find(Organization.class, id, LockModeType.PESSIMISTIC_WRITE);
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
        TypedQuery<Organization> query = entityManager.createQuery(
                "SELECT o FROM Organization o"
                        + createFilterClause(nameFilter, fullNameFilter)
                        + createOrderByClause(sortBy, ascending), Organization.class);

        if (nameFilter != null && !nameFilter.isEmpty()) {
            query.setParameter("namePattern", createNamePattern(nameFilter));
        }
        if (fullNameFilter != null && !fullNameFilter.isEmpty()) {
            query.setParameter("fullNamePattern", createNamePattern(fullNameFilter));
        }

        return query.setFirstResult(offset)
                .setMaxResults(limit)
                .getResultList();
    }

    public List<Organization> findAllWithPostalAddress() {
        return entityManager.createQuery(
                        "SELECT o FROM Organization o WHERE o.postalAddress IS NOT NULL ORDER BY o.id",
                        Organization.class)
                .getResultList();
    }

    public long count() {
        return count(null, null);
    }

    public long count(String nameFilter) {
        return count(nameFilter, null);
    }

    public long count(String nameFilter, String fullNameFilter) {
        TypedQuery<Long> query = entityManager.createQuery(
                "SELECT COUNT(o) FROM Organization o"
                        + createFilterClause(nameFilter, fullNameFilter), Long.class);

        if (nameFilter != null && !nameFilter.isEmpty()) {
            query.setParameter("namePattern", createNamePattern(nameFilter));
        }
        if (fullNameFilter != null && !fullNameFilter.isEmpty()) {
            query.setParameter("fullNamePattern", createNamePattern(fullNameFilter));
        }

        return query.getSingleResult();
    }

    public long countByPostalAddressId(Integer postalAddressId) {
        return entityManager.createQuery(
                        "SELECT COUNT(o) FROM Organization o WHERE o.postalAddress.id = :postalAddressId", Long.class)
                .setParameter("postalAddressId", postalAddressId)
                .getSingleResult();
    }

    public boolean existsByAddressId(Integer addressId) {
        return entityManager.createQuery(
                        "SELECT COUNT(o) FROM Organization o "
                                + "LEFT JOIN o.officialAddress official "
                                + "LEFT JOIN o.postalAddress postal "
                                + "WHERE official.id = :addressId OR postal.id = :addressId", Long.class)
                .setParameter("addressId", addressId)
                .getSingleResult() > 0;
    }

    public boolean existsByCoordinatesId(Integer coordinatesId) {
        return entityManager.createQuery(
                        "SELECT COUNT(o) FROM Organization o WHERE o.coordinates.id = :coordinatesId", Long.class)
                .setParameter("coordinatesId", coordinatesId)
                .getSingleResult() > 0;
    }

    public Organization save(Organization organization) {
        entityManager.persist(organization);
        return organization;
    }

    public void delete(Organization organization) {
        entityManager.remove(organization);
    }

    private String createFilterClause(String nameFilter, String fullNameFilter) {
        String clause = "";
        if (nameFilter != null && !nameFilter.isEmpty()) {
            clause = " WHERE LOWER(o.name) LIKE :namePattern ESCAPE '!'";
        }
        if (fullNameFilter != null && !fullNameFilter.isEmpty()) {
            clause += (clause.isEmpty() ? " WHERE " : " AND ")
                    + "LOWER(o.fullName) LIKE :fullNamePattern ESCAPE '!'";
        }
        return clause;
    }

    private String createOrderByClause(String sortBy, boolean ascending) {
        String field = sortBy == null || sortBy.isEmpty() ? "id" : sortBy;
        String property = switch (field) {
            case "id" -> "o.id";
            case "name" -> "o.name";
            case "fullName" -> "o.fullName";
            default -> throw new IllegalArgumentException(
                    "Сортировка доступна только по полям id, name и fullName");
        };

        String clause = " ORDER BY " + property + (ascending ? " ASC" : " DESC");
        return field.equals("id") ? clause : clause + ", o.id ASC";
    }

    private String createNamePattern(String nameFilter) {
        return "%" + nameFilter.toLowerCase(Locale.ROOT)
                .replace("!", "!!")
                .replace("%", "!%")
                .replace("_", "!_") + "%";
    }
}
