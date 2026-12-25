package de.dienstplan_pro.backend.archiv;

import java.time.LocalDateTime;

public record ArchivSummaryDto(
        Long id,
        String name,
        LocalDateTime erstelltAm,
        int mitarbeiterAnzahl
) {}
