package ru.nikitka.exception;

public class AddressNotFoundException extends RuntimeException {

    public AddressNotFoundException(Integer id) {
        super("Адрес с идентификатором " + id + " не найден");
    }
}
