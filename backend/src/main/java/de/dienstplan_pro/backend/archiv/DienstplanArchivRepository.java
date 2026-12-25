package de.dienstplan_pro.backend.archiv;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface DienstplanArchivRepository extends JpaRepository<DienstplanArchiv, Long> {
    List<DienstplanArchiv> findAllByOrderByErstelltAmDesc();
}
