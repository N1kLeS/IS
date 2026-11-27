package ru.nikitka.repository;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import ru.nikitka.entity.Address;

import java.util.List;

@ApplicationScoped
public class AddressRepository {

    @PersistenceContext(unitName = "organizationPU")
    private EntityManager entityManager;

    public Address findById(Integer id) {
        return entityManager.find(Address.class, id);
    }

    public List<Address> findAll(int offset, int limit) {
        return entityManager.createQuery(
                        "SELECT a FROM Address a ORDER BY a.id", Address.class)
                .setFirstResult(offset)
                .setMaxResults(limit)
                .getResultList();
    }

    public void delete(Address address) {
        entityManager.remove(address);
    }
}
