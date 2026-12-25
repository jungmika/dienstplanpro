package de.dienstplan_pro.backend.gruppe;

public record GruppeDto(
        Long id,
        String bezeichnung,
        String land,
        int kibizHours,
        int kibizMinutes
) {}
