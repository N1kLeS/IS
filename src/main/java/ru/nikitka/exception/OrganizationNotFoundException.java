package ru.nikitka.exception;

public class OrganizationNotFoundException extends RuntimeException {

    public OrganizationNotFoundException(Integer id) {
        super("Организация с идентификатором " + id + " не найдена");
    }
}
