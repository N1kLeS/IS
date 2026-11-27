package ru.nikitka.controller;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Pattern;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.DELETE;
import jakarta.ws.rs.DefaultValue;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.PUT;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.QueryParam;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.core.UriInfo;
import ru.nikitka.dto.OrganizationCreateRequest;
import ru.nikitka.dto.OrganizationMergeRequest;
import ru.nikitka.dto.OrganizationUpdateRequest;
import ru.nikitka.entity.Organization;
import ru.nikitka.service.OrganizationService;

import java.util.List;
import java.util.Map;

@ApplicationScoped
@Path("/organizations")
@Produces(MediaType.APPLICATION_JSON)
public class OrganizationController {

    private final OrganizationService organizationService;

    protected OrganizationController() {
        this.organizationService = null;
    }

    @Inject
    public OrganizationController(OrganizationService organizationService) {
        this.organizationService = organizationService;
    }

    @GET
    @Path("/{id}")
    public Organization findById(@PathParam("id") Integer id) {
        return organizationService.findById(id);
    }

    @GET
    @Path("/min-postal-address")
    public Response findWithMinPostalAddress() {
        Organization organization = organizationService.findWithMinPostalAddress();
        if (organization == null) {
            return Response.noContent().build();
        }

        return Response.ok(organization).build();
    }

    @GET
    public List<Organization> findAll(
            @QueryParam("offset") @DefaultValue("0") int offset,
            @QueryParam("limit") @DefaultValue("10") int limit,
            @QueryParam("name") String nameFilter,
            @QueryParam("fullName") String fullNameFilter,
            @QueryParam("sortBy") @DefaultValue("id") String sortBy,
            @QueryParam("ascending") @DefaultValue("true")
            @Pattern(regexp = "(?i:true|false)", message = "Параметр ascending должен быть true или false")
            String ascending) {
        return organizationService.findAll(offset, limit, nameFilter, fullNameFilter,
                sortBy, Boolean.parseBoolean(ascending));
    }

    @GET
    @Path("/count")
    public Map<String, Long> count(
            @QueryParam("name") String nameFilter,
            @QueryParam("fullName") String fullNameFilter) {
        return Map.of("count", organizationService.count(nameFilter, fullNameFilter));
    }

    @GET
    @Path("/count-by-postal-address")
    public Map<String, Long> countByPostalAddressId(@QueryParam("postalAddressId") Integer postalAddressId) {
        return Map.of("count", organizationService.countByPostalAddressId(postalAddressId));
    }

    @GET
    @Path("/count-with-postal-address-less-than")
    public Map<String, Long> countWithPostalAddressLessThan(
            @QueryParam("postalAddressId") Integer postalAddressId) {
        return Map.of("count", organizationService.countWithPostalAddressLessThan(postalAddressId));
    }

    @POST
    @Consumes(MediaType.APPLICATION_JSON)
    public Response create(@Valid OrganizationCreateRequest request, @Context UriInfo uriInfo) {
        Organization organization = organizationService.create(request);

        return Response.created(uriInfo.getAbsolutePathBuilder()
                        .path(organization.getId().toString())
                        .build())
                .entity(organization)
                .build();
    }

    @POST
    @Path("/merge")
    @Consumes(MediaType.APPLICATION_JSON)
    public Response merge(@Valid OrganizationMergeRequest request, @Context UriInfo uriInfo) {
        Organization organization = organizationService.merge(request);

        return Response.created(uriInfo.getBaseUriBuilder()
                        .path(OrganizationController.class)
                        .path(organization.getId().toString())
                        .build())
                .entity(organization)
                .build();
    }

    @PUT
    @Path("/{id}")
    @Consumes(MediaType.APPLICATION_JSON)
    public Organization update(@PathParam("id") Integer id, @Valid OrganizationUpdateRequest request) {
        return organizationService.update(id, request);
    }

    @DELETE
    @Path("/{id}")
    public Response delete(@PathParam("id") Integer id) {
        organizationService.delete(id);
        return Response.noContent().build();
    }

    @POST
    @Path("/{id}/dismiss-all-employees")
    public Organization dismissAllEmployees(@PathParam("id") Integer id) {
        return organizationService.dismissAllEmployees(id);
    }
}
