package ru.nikitka.exception;

import jakarta.validation.ConstraintViolation;
import jakarta.validation.ConstraintViolationException;
import jakarta.validation.ElementKind;
import jakarta.validation.Path;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.ext.ExceptionMapper;
import jakarta.ws.rs.ext.Provider;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.StringJoiner;
import java.util.TreeMap;

@Provider
public class ConstraintViolationExceptionMapper
        implements ExceptionMapper<ConstraintViolationException> {

    @Override
    public Response toResponse(ConstraintViolationException exception) {
        Map<String, List<String>> errors = new TreeMap<>();

        for (ConstraintViolation<?> violation : exception.getConstraintViolations()) {
            StringJoiner field = new StringJoiner(".");

            for (Path.Node node : violation.getPropertyPath()) {
                if (node.getKind() == ElementKind.RETURN_VALUE) {
                    return Response.status(Response.Status.INTERNAL_SERVER_ERROR)
                            .type(MediaType.APPLICATION_JSON)
                            .entity(Map.of("message", "Ошибка проверки ответа сервера"))
                            .build();
                }
                if (node.getKind() == ElementKind.PROPERTY) {
                    field.add(node.getName());
                }
            }

            String fieldName = field.length() == 0 ? "request" : field.toString();
            errors.computeIfAbsent(fieldName, key -> new ArrayList<>())
                    .add(violation.getMessage());
        }

        return Response.status(Response.Status.BAD_REQUEST)
                .type(MediaType.APPLICATION_JSON)
                .entity(Map.of("message", "Ошибка проверки данных", "errors", errors))
                .build();
    }
}
