package ru.nikitka.repository;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import ru.nikitka.entity.Coordinates;

import java.util.List;

@ApplicationScoped
public class CoordinatesRepository {

    @PersistenceContext(unitName = "organizationPU")
    private EntityManager entityManager;

    public Coordinates findById(Integer id) {
        return entityManager.find(Coordinates.class, id);
    }

    public List<Coordinates> findAll(int offset, int limit) {
        return entityManager.createQuery(
                        "SELECT c FROM Coordinates c ORDER BY c.id", Coordinates.class)
                .setFirstResult(offset)
                .setMaxResults(limit)
                .getResultList();
    }

    public void delete(Coordinates coordinates) {
        entityManager.remove(coordinates);
    }
}
