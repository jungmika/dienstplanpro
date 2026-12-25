package de.dienstplan_pro.backend.mitarbeiter;

public record MitarbeiterRequest(
        String name,
        int weeklyHours,
        int weeklyMinutes,
        Long gruppeId,
        String gruppeName,
        boolean isAzubi
) {}
