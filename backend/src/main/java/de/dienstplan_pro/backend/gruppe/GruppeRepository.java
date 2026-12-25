package de.dienstplan_pro.backend.gruppe;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface GruppeRepository extends JpaRepository<Gruppe, Long> {
    Optional<Gruppe> findByBezeichnung(String bezeichnung);
}