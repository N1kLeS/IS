package ru.nikitka.exception;

public class CoordinatesNotFoundException extends RuntimeException {

    public CoordinatesNotFoundException(Integer id) {
        super("Координаты с идентификатором " + id + " не найдены");
    }
}
