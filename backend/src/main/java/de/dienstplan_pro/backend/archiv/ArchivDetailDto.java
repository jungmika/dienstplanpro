package de.dienstplan_pro.backend.archiv;

import de.dienstplan_pro.backend.gruppe.GruppeDto;
import de.dienstplan_pro.backend.mitarbeiter.MitarbeiterDto;

import java.time.LocalDateTime;
import java.util.List;

public record ArchivDetailDto(
        Long id,
        String name,
        LocalDateTime erstelltAm,
        List<GruppeDto> gruppen,
        List<MitarbeiterDto> mitarbeiter
) {}
