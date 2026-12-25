package de.dienstplan_pro.backend.dienstplaneintrag;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface DienstplanEintragRepository extends JpaRepository<DienstplanEintrag, Long> {

    // Holt alle Dienstplaneinträge für einen spezifischen Mitarbeiter
    List<DienstplanEintrag> findByMitarbeiterId(Long mitarbeiterId);
}