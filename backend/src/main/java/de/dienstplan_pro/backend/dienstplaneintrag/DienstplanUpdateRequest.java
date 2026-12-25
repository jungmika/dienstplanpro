package de.dienstplan_pro.backend.dienstplaneintrag;

import java.util.List;

public record DienstplanUpdateRequest(
        boolean azubiPlan,
        List<DienstplanEintragDto> eintraege
) {}
