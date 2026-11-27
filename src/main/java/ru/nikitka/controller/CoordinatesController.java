package ru.nikitka.controller;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.ws.rs.DELETE;
import jakarta.ws.rs.DefaultValue;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.QueryParam;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import ru.nikitka.entity.Coordinates;
import ru.nikitka.service.CoordinatesService;

import java.util.List;

@ApplicationScoped
@Path("/coordinates")
@Produces(MediaType.APPLICATION_JSON)
public class CoordinatesController {

    private final CoordinatesService coordinatesService;

    protected CoordinatesController() {
        this.coordinatesService = null;
    }

    @Inject
    public CoordinatesController(CoordinatesService coordinatesService) {
        this.coordinatesService = coordinatesService;
    }

    @GET
    public List<Coordinates> findAll(
            @QueryParam("offset") @DefaultValue("0") int offset,
            @QueryParam("limit") @DefaultValue("10") int limit) {
        return coordinatesService.findAll(offset, limit);
    }

    @DELETE
    @Path("/{id}")
    public Response delete(@PathParam("id") Integer id) {
        coordinatesService.delete(id);
        return Response.noContent().build();
    }
}
