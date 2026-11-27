BEGIN;

SET LOCAL lock_timeout = '5s';

LOCK TABLE organizations, addresses, coordinates IN ACCESS EXCLUSIVE MODE;

ALTER TABLE organizations
    ALTER COLUMN name TYPE TEXT,
    ALTER COLUMN creation_date SET DEFAULT CURRENT_DATE,
    ADD CONSTRAINT organizations_id_positive CHECK (id > 0),
    ADD CONSTRAINT organizations_name_not_blank CHECK (name ~ '[^[:space:]]'),
    ADD CONSTRAINT organizations_annual_turnover_positive CHECK (annual_turnover > 0),
    ADD CONSTRAINT organizations_employees_count_positive
        CHECK (employees_count IS NULL OR employees_count > 0),
    ADD CONSTRAINT organizations_rating_positive
        CHECK (rating IS NULL OR rating > 0),
    ADD CONSTRAINT organizations_type_allowed
        CHECK (type IN ('COMMERCIAL', 'PUBLIC', 'TRUST', 'OPEN_JOINT_STOCK_COMPANY'));

ALTER TABLE addresses
    ADD CONSTRAINT addresses_id_positive CHECK (id > 0);

ALTER TABLE coordinates
    ADD CONSTRAINT coordinates_id_positive CHECK (id > 0);

COMMIT;
