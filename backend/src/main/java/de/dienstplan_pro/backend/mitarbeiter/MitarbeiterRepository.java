package de.dienstplan_pro.backend.mitarbeiter;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface MitarbeiterRepository extends JpaRepository<Mitarbeiter, Long> {

    // Spring Data "Magie": Wenn du die Methode so nennst,
    // schreibt Spring die SQL-Query automatisch!
    // Holt alle Mitarbeiter, sortiert nach der Gruppen-Bezeichnung.
    List<Mitarbeiter> findAllByOrderByGruppeBezeichnungAsc();
}