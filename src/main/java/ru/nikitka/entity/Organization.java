package ru.nikitka.entity;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

@Entity
@Table(name = "organizations")
public class Organization {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @NotBlank(message = "Название организации не может быть пустым")
    @Column(nullable = false, columnDefinition = "TEXT")
    private String name;

    @Valid
    @NotNull(message = "Координаты не могут быть пустыми")
    @ManyToOne(optional = false, cascade = CascadeType.PERSIST)
    @JoinColumn(name = "coordinates_id", nullable = false)
    private Coordinates coordinates;

    @NotNull
    @Column(name = "creation_date", nullable = false, updatable = false)
    private LocalDate creationDate;

    @Valid
    @ManyToOne(cascade = CascadeType.PERSIST)
    @JoinColumn(name = "official_address_id")
    private Address officialAddress;

    @NotNull(message = "Годовой оборот не может быть пустым")
    @Positive(message = "Годовой оборот должен быть больше нуля")
    @Column(name = "annual_turnover", nullable = false)
    private Integer annualTurnover;

    @Positive(message = "Количество сотрудников должно быть больше нуля")
    @Column(name = "employees_count")
    private Long employeesCount;

    @Positive(message = "Рейтинг должен быть больше нуля")
    private Long rating;

    @NotNull(message = "Полное название не может быть пустым")
    @Size(max = 1154, message = "Полное название не должно быть длиннее 1154 символов")
    @Column(name = "full_name", nullable = false, length = 1154)
    private String fullName;

    @NotNull(message = "Тип организации не может быть пустым")
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private OrganizationType type;

    @Valid
    @ManyToOne(cascade = CascadeType.PERSIST)
    @JoinColumn(name = "postal_address_id")
    private Address postalAddress;

    public Organization() {
    }

    @PrePersist
    public void initializeCreationDate() {
        if (creationDate == null) {
            creationDate = LocalDate.now();
        }
    }

    public Integer getId() {
        return id;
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

    public LocalDate getCreationDate() {
        return creationDate;
    }

    public Address getOfficialAddress() {
        return officialAddress;
    }

    public void setOfficialAddress(Address officialAddress) {
        this.officialAddress = officialAddress;
    }

    public Integer getAnnualTurnover() {
        return annualTurnover;
    }

    public void setAnnualTurnover(Integer annualTurnover) {
        this.annualTurnover = annualTurnover;
    }

    public Long getEmployeesCount() {
        return employeesCount;
    }

    public void setEmployeesCount(Long employeesCount) {
        this.employeesCount = employeesCount;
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
}
