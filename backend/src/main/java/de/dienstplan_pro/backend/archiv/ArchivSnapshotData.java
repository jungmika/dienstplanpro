package de.dienstplan_pro.backend.archiv;

import de.dienstplan_pro.backend.gruppe.GruppeDto;
import de.dienstplan_pro.backend.mitarbeiter.MitarbeiterDto;

import java.util.List;

public record ArchivSnapshotData(
        List<GruppeDto> gruppen,
        List<MitarbeiterDto> mitarbeiter
) {}
