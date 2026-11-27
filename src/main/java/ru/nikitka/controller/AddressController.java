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
import ru.nikitka.entity.Address;
import ru.nikitka.service.AddressService;

import java.util.List;

@ApplicationScoped
@Path("/addresses")
@Produces(MediaType.APPLICATION_JSON)
public class AddressController {

    private final AddressService addressService;

    protected AddressController() {
        this.addressService = null;
    }

    @Inject
    public AddressController(AddressService addressService) {
        this.addressService = addressService;
    }

    @GET
    public List<Address> findAll(
            @QueryParam("offset") @DefaultValue("0") int offset,
            @QueryParam("limit") @DefaultValue("10") int limit) {
        return addressService.findAll(offset, limit);
    }

    @DELETE
    @Path("/{id}")
    public Response delete(@PathParam("id") Integer id) {
        addressService.delete(id);
        return Response.noContent().build();
    }
}
