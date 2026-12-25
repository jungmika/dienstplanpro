package de.dienstplan_pro.backend.dienstplaneintrag;

import java.time.DayOfWeek;

public record DienstplanEintragDto(
        Long id,
        DayOfWeek wochentag,
        boolean azubiPlan,
        String start1,
        String end1,
        String start2,
        String end2,
        boolean schule,
        int schuleHours,
        int schuleMinutes
) {}
