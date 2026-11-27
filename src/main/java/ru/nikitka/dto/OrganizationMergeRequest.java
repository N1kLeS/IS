package ru.nikitka.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import ru.nikitka.entity.Address;
import ru.nikitka.entity.Coordinates;
import ru.nikitka.entity.OrganizationType;

public class OrganizationMergeRequest {

    @NotNull(message = "Укажите первую исходную организацию")
    @Positive(message = "ID первой организации должен быть больше нуля")
    private Integer firstOrganizationId;

    @NotNull(message = "Укажите вторую исходную организацию")
    @Positive(message = "ID второй организации должен быть больше нуля")
    private Integer secondOrganizationId;

    @NotBlank(message = "Название организации не может быть пустым")
    private String name;

    @Valid
    private Coordinates coordinates;

    @Positive(message = "ID координат должен быть больше нуля")
    private Integer coordinatesId;

    @Valid
    private Address officialAddress;

    @Positive(message = "ID официального адреса должен быть больше нуля")
    private Integer officialAddressId;

    @NotNull(message = "Годовой оборот не может быть пустым")
    @Positive(message = "Годовой оборот должен быть больше нуля")
    private Integer annualTurnover;

    @Positive(message = "Рейтинг должен быть больше нуля")
    private Long rating;

    @NotNull(message = "Полное название не может быть пустым")
    @Size(max = 1154, message = "Полное название не должно быть длиннее 1154 символов")
    private String fullName;

    @NotNull(message = "Тип организации не может быть пустым")
    private OrganizationType type;

    @Valid
    private Address postalAddress;

    @Positive(message = "ID почтового адреса должен быть больше нуля")
    private Integer postalAddressId;

    public OrganizationMergeRequest() {
    }

    public Integer getFirstOrganizationId() {
        return firstOrganizationId;
    }

    public void setFirstOrganizationId(Integer firstOrganizationId) {
        this.firstOrganizationId = firstOrganizationId;
    }

    public Integer getSecondOrganizationId() {
        return secondOrganizationId;
    }

    public void setSecondOrganizationId(Integer secondOrganizationId) {
        this.secondOrganizationId = secondOrganizationId;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public Coordinates getCoordinates() {
        return coordinates;
    }

    public void setCoordinates(Coordinates coordinates) {
        this.coordinates = coordinates;
    }

    public Integer getCoordinatesId() {
        return coordinatesId;
    }

    public void setCoordinatesId(Integer coordinatesId) {
        this.coordinatesId = coordinatesId;
    }

    public Address getOfficialAddress() {
        return officialAddress;
    }

    public void setOfficialAddress(Address officialAddress) {
        this.officialAddress = officialAddress;
    }

    public Integer getOfficialAddressId() {
        return officialAddressId;
    }

    public void setOfficialAddressId(Integer officialAddressId) {
        this.officialAddressId = officialAddressId;
    }

    public Integer getAnnualTurnover() {
        return annualTurnover;
    }

    public void setAnnualTurnover(Integer annualTurnover) {
        this.annualTurnover = annualTurnover;
    }

    public Long getRating() {
        return rating;
    }

    public void setRating(Long rating) {
        this.rating = rating;
    }

    public String getFullName() {
        return fullName;
    }

    public void setFullName(String fullName) {
        this.fullName = fullName;
    }

    public OrganizationType getType() {
        return type;
    }

    public void setType(OrganizationType type) {
        this.type = type;
    }

    public Address getPostalAddress() {
        return postalAddress;
    }

    public void setPostalAddress(Address postalAddress) {
        this.postalAddress = postalAddress;
    }

    public Integer getPostalAddressId() {
        return postalAddressId;
    }

    public void setPostalAddressId(Integer postalAddressId) {
        this.postalAddressId = postalAddressId;
    }
}
