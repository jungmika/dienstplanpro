package de.dienstplan_pro.backend.mitarbeiter;

import de.dienstplan_pro.backend.dienstplaneintrag.DienstplanEintragDto;
import java.util.List;

public record MitarbeiterDto(
        Long id,
        String name,
        int weeklyHours,
        int weeklyMinutes,
        Long gruppeId,
        String gruppeName,
        boolean isAzubi,
        List<DienstplanEintragDto> eintraege
) {}
