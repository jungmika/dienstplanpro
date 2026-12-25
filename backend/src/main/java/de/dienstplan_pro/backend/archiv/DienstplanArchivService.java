package de.dienstplan_pro.backend.archiv;

import de.dienstplan_pro.backend.dienstplaneintrag.DienstplanEintrag;
import de.dienstplan_pro.backend.dienstplaneintrag.DienstplanEintragDto;
import de.dienstplan_pro.backend.gruppe.Gruppe;
import de.dienstplan_pro.backend.gruppe.GruppeDto;
import de.dienstplan_pro.backend.gruppe.GruppeRepository;
import de.dienstplan_pro.backend.gruppe.GruppeService;
import de.dienstplan_pro.backend.mitarbeiter.Mitarbeiter;
import de.dienstplan_pro.backend.mitarbeiter.MitarbeiterDto;
import de.dienstplan_pro.backend.mitarbeiter.MitarbeiterRepository;
import de.dienstplan_pro.backend.mitarbeiter.MitarbeiterService;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.ObjectMapper;

import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class DienstplanArchivService {

    private static final DateTimeFormatter TIME_FORMATTER = DateTimeFormatter.ofPattern("HH:mm");
    private static final DateTimeFormatter BACKUP_FORMATTER = DateTimeFormatter.ofPattern("dd.MM.yyyy HH:mm");

    private final DienstplanArchivRepository archivRepository;
    private final GruppeService gruppeService;
    private final GruppeRepository gruppeRepository;
    private final MitarbeiterService mitarbeiterService;
    private final MitarbeiterRepository mitarbeiterRepository;
    private final ObjectMapper objectMapper;

    public DienstplanArchivService(DienstplanArchivRepository archivRepository,
                                   GruppeService gruppeService,
                                   GruppeRepository gruppeRepository,
                                   MitarbeiterService mitarbeiterService,
                                   MitarbeiterRepository mitarbeiterRepository,
                                   ObjectMapper objectMapper) {
        this.archivRepository = archivRepository;
        this.gruppeService = gruppeService;
        this.gruppeRepository = gruppeRepository;
        this.mitarbeiterService = mitarbeiterService;
        this.mitarbeiterRepository = mitarbeiterRepository;
        this.objectMapper = objectMapper;
    }

    @Transactional(readOnly = true)
    public List<ArchivSummaryDto> listeAlle() {
        return archivRepository.findAllByOrderByErstelltAmDesc().stream()
                .map(this::toSummary)
                .toList();
    }

    @Transactional(readOnly = true)
    public ArchivDetailDto holeDetail(Long id) {
        DienstplanArchiv archiv = findOrThrow(id);
        ArchivSnapshotData data = readSnapshot(archiv.getDatenJson());
        return new ArchivDetailDto(
                archiv.getId(),
                archiv.getName(),
                archiv.getErstelltAm(),
                data.gruppen() != null ? data.gruppen() : List.of(),
                data.mitarbeiter() != null ? data.mitarbeiter() : List.of()
        );
    }

    @Transactional
    public ArchivSummaryDto archiviereAktuellenStand(String name) {
        String validName = validateName(name);
        ArchivSnapshotData snapshot = new ArchivSnapshotData(
                gruppeService.holeAlleGruppenDto(),
                mitarbeiterService.holeAlleMitarbeiterDto()
        );

        DienstplanArchiv archiv = new DienstplanArchiv();
        archiv.setName(validName);
        archiv.setErstelltAm(LocalDateTime.now());
        archiv.setDatenJson(writeSnapshot(snapshot));

        DienstplanArchiv saved = archivRepository.save(archiv);
        return new ArchivSummaryDto(
                saved.getId(),
                saved.getName(),
                saved.getErstelltAm(),
                snapshot.mitarbeiter().size()
        );
    }

    @Transactional
    public ArchivSummaryDto umbenennen(Long id, String name) {
        String validName = validateName(name);
        DienstplanArchiv archiv = findOrThrow(id);
        archiv.setName(validName);
        return toSummary(archivRepository.save(archiv));
    }

    @Transactional
    public void loeschen(Long id) {
        if (!archivRepository.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Archiv-Eintrag nicht gefunden: " + id);
        }
        archivRepository.deleteById(id);
    }

    @Transactional
    public ArchivSnapshotData wiederherstellen(Long id, ArchivRestoreRequest req) {
        DienstplanArchiv archiv = findOrThrow(id);
        ArchivSnapshotData snapshot = readSnapshot(archiv.getDatenJson());

        boolean backupCurrent = req == null || req.backupCurrent();
        if (backupCurrent) {
            String backupName = (req != null && req.backupName() != null && !req.backupName().isBlank())
                    ? req.backupName().trim()
                    : "Sicherung vor Wiederherstellung (" + BACKUP_FORMATTER.format(LocalDateTime.now()) + ")";
            archiviereAktuellenStand(backupName);
        }

        // Gruppen aktualisieren oder fehlende Gruppen neu anlegen
        Map<String, Gruppe> gruppenByName = new HashMap<>();
        for (Gruppe existing : gruppeRepository.findAll()) {
            gruppenByName.put(existing.getBezeichnung(), existing);
        }

        if (snapshot.gruppen() != null) {
            for (GruppeDto gDto : snapshot.gruppen()) {
                Gruppe g = gruppenByName.get(gDto.bezeichnung());
                if (g == null) {
                    g = new Gruppe();
                    g.setBezeichnung(gDto.bezeichnung());
                }
                g.setLand(gDto.land());
                g.setKibizStunden(gDto.kibizHours() + (gDto.kibizMinutes() / 60.0));
                Gruppe saved = gruppeRepository.save(g);
                gruppenByName.put(saved.getBezeichnung(), saved);
            }
        }

        // Bestehende Mitarbeiter inkl. Einträgen ersetzen
        mitarbeiterRepository.deleteAll();
        mitarbeiterRepository.flush();

        if (snapshot.mitarbeiter() != null) {
            for (MitarbeiterDto mDto : snapshot.mitarbeiter()) {
                Gruppe gruppe = mDto.gruppeName() != null ? gruppenByName.get(mDto.gruppeName()) : null;
                if (gruppe == null && mDto.gruppeName() != null && !mDto.gruppeName().isBlank()) {
                    Gruppe neu = new Gruppe();
                    neu.setBezeichnung(mDto.gruppeName());
                    neu.setKibizStunden(0.0);
                    gruppe = gruppeRepository.save(neu);
                    gruppenByName.put(gruppe.getBezeichnung(), gruppe);
                }

                Mitarbeiter m = new Mitarbeiter();
                m.setName(mDto.name());
                m.setArbeitsstunden(mDto.weeklyHours() + (mDto.weeklyMinutes() / 60.0));
                m.setAzubi(mDto.isAzubi());
                m.setGruppe(gruppe);

                if (mDto.eintraege() != null) {
                    for (DienstplanEintragDto eDto : mDto.eintraege()) {
                        if (eDto.wochentag() == null) {
                            continue;
                        }
                        DienstplanEintrag e = new DienstplanEintrag();
                        e.setMitarbeiter(m);
                        e.setWochentag(eDto.wochentag());
                        e.setAzubiPlan(eDto.azubiPlan());
                        e.setStart1(parseTime(eDto.start1()));
                        e.setEnd1(parseTime(eDto.end1()));
                        e.setStart2(parseTime(eDto.start2()));
                        e.setEnd2(parseTime(eDto.end2()));
                        e.setSchultag(eDto.schule());
                        e.setSchulstunden(eDto.schule() ? (eDto.schuleHours() + eDto.schuleMinutes() / 60.0) : 0.0);
                        m.getEintraege().add(e);
                    }
                }

                mitarbeiterRepository.save(m);
            }
        }

        return new ArchivSnapshotData(
                gruppeService.holeAlleGruppenDto(),
                mitarbeiterService.holeAlleMitarbeiterDto()
        );
    }

    private DienstplanArchiv findOrThrow(Long id) {
        return archivRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Archiv-Eintrag nicht gefunden: " + id));
    }

    private String validateName(String name) {
        if (name == null || name.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Name für den Archiv-Eintrag darf nicht leer sein.");
        }
        return name.trim();
    }

    private ArchivSummaryDto toSummary(DienstplanArchiv archiv) {
        ArchivSnapshotData data = readSnapshot(archiv.getDatenJson());
        int count = data.mitarbeiter() != null ? data.mitarbeiter().size() : 0;
        return new ArchivSummaryDto(archiv.getId(), archiv.getName(), archiv.getErstelltAm(), count);
    }

    private String writeSnapshot(ArchivSnapshotData snapshot) {
        try {
            return objectMapper.writeValueAsString(snapshot);
        } catch (Exception ex) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Snapshot konnte nicht serialisiert werden.", ex);
        }
    }

    private ArchivSnapshotData readSnapshot(String json) {
        try {
            return objectMapper.readValue(json, ArchivSnapshotData.class);
        } catch (Exception ex) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Snapshot konnte nicht gelesen werden.", ex);
        }
    }

    private static LocalTime parseTime(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        String trimmed = value.trim();
        if (trimmed.length() > 5) {
            trimmed = trimmed.substring(0, 5);
        }
        return LocalTime.parse(trimmed, TIME_FORMATTER);
    }
}
