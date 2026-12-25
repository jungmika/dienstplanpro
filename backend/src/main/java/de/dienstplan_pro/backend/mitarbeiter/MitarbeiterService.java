package de.dienstplan_pro.backend.mitarbeiter;

import de.dienstplan_pro.backend.dienstplaneintrag.DienstplanEintrag;
import de.dienstplan_pro.backend.dienstplaneintrag.DienstplanEintragDto;
import de.dienstplan_pro.backend.dienstplaneintrag.DienstplanEintragService;
import de.dienstplan_pro.backend.dienstplaneintrag.DienstplanUpdateRequest;
import de.dienstplan_pro.backend.gruppe.Gruppe;
import de.dienstplan_pro.backend.gruppe.GruppeRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.List;

@Service
public class MitarbeiterService {

    private static final DateTimeFormatter TIME_FORMATTER = DateTimeFormatter.ofPattern("HH:mm");

    private final MitarbeiterRepository mitarbeiterRepository;
    private final GruppeRepository gruppeRepository;
    private final DienstplanEintragService dienstplanEintragService;

    public MitarbeiterService(MitarbeiterRepository mitarbeiterRepository,
                              GruppeRepository gruppeRepository,
                              DienstplanEintragService dienstplanEintragService) {
        this.mitarbeiterRepository = mitarbeiterRepository;
        this.gruppeRepository = gruppeRepository;
        this.dienstplanEintragService = dienstplanEintragService;
    }

    public List<Mitarbeiter> holeAlleMitarbeiter() {
        return mitarbeiterRepository.findAllByOrderByGruppeBezeichnungAsc();
    }

    @Transactional(readOnly = true)
    public List<MitarbeiterDto> holeAlleMitarbeiterDto() {
        return mitarbeiterRepository.findAllByOrderByGruppeBezeichnungAsc().stream()
                .map(this::toDto)
                .toList();
    }

    @Transactional
    public MitarbeiterDto erstelleMitarbeiter(MitarbeiterRequest req) {
        validateName(req);
        Gruppe gruppe = resolveGruppe(req.gruppeId(), req.gruppeName());

        Mitarbeiter m = new Mitarbeiter();
        m.setName(req.name().trim());
        m.setArbeitsstunden(toDecimalHours(req.weeklyHours(), req.weeklyMinutes()));
        m.setGruppe(gruppe);
        m.setAzubi(req.isAzubi());

        return toDto(mitarbeiterRepository.save(m));
    }

    @Transactional
    public MitarbeiterDto aktualisiereMitarbeiter(Long id, MitarbeiterRequest req) {
        validateName(req);
        Mitarbeiter m = findMitarbeiterOrThrow(id);
        Gruppe gruppe = resolveGruppe(req.gruppeId(), req.gruppeName());

        m.setName(req.name().trim());
        m.setArbeitsstunden(toDecimalHours(req.weeklyHours(), req.weeklyMinutes()));
        m.setGruppe(gruppe);
        m.setAzubi(req.isAzubi());

        return toDto(mitarbeiterRepository.save(m));
    }

    @Transactional
    public MitarbeiterDto aktualisiereDienstplan(Long id, DienstplanUpdateRequest req) {
        Mitarbeiter m = findMitarbeiterOrThrow(id);

        // Bestehende Collection direkt mutieren (wichtig für orphanRemoval = true)
        m.getEintraege().removeIf(e -> e.isAzubiPlan() == req.azubiPlan());

        if (req.eintraege() != null) {
            for (DienstplanEintragDto dto : req.eintraege()) {
                if (dto.wochentag() == null) {
                    continue;
                }
                DienstplanEintrag eintrag = new DienstplanEintrag();
                eintrag.setMitarbeiter(m);
                eintrag.setWochentag(dto.wochentag());
                eintrag.setAzubiPlan(req.azubiPlan());
                eintrag.setStart1(parseTime(dto.start1()));
                eintrag.setEnd1(parseTime(dto.end1()));
                eintrag.setStart2(parseTime(dto.start2()));
                eintrag.setEnd2(parseTime(dto.end2()));
                eintrag.setSchultag(dto.schule());
                eintrag.setSchulstunden(dto.schule() ? toDecimalHours(dto.schuleHours(), dto.schuleMinutes()) : 0.0);
                m.getEintraege().add(eintrag);
            }
        }

        return toDto(mitarbeiterRepository.save(m));
    }

    public Mitarbeiter speichereMitarbeiter(Mitarbeiter mitarbeiter) {
        return mitarbeiterRepository.save(mitarbeiter);
    }

    @Transactional
    public void loescheMitarbeiter(Long id) {
        if (!mitarbeiterRepository.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Mitarbeiter nicht gefunden: " + id);
        }
        mitarbeiterRepository.deleteById(id);
    }

    public double berechneGeplanteWochenstunden(Mitarbeiter mitarbeiter) {
        if (mitarbeiter.getEintraege() == null) {
            return 0.0;
        }

        double summe = 0.0;
        for (DienstplanEintrag eintrag : mitarbeiter.getEintraege()) {
            summe += dienstplanEintragService.berechneTagesArbeitszeit(eintrag);
        }
        return summe;
    }

    public double berechneStundenDifferenz(Mitarbeiter mitarbeiter) {
        double geplant = berechneGeplanteWochenstunden(mitarbeiter);
        return geplant - mitarbeiter.getArbeitsstunden();
    }

    public boolean istDienstplanValide(Mitarbeiter mitarbeiter) {
        return Math.abs(berechneStundenDifferenz(mitarbeiter)) < 0.01;
    }

    private Mitarbeiter findMitarbeiterOrThrow(Long id) {
        return mitarbeiterRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Mitarbeiter nicht gefunden: " + id));
    }

    private void validateName(MitarbeiterRequest req) {
        if (req == null || req.name() == null || req.name().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Name darf nicht leer sein.");
        }
        if (req.weeklyHours() < 0 || req.weeklyMinutes() < 0 || req.weeklyMinutes() >= 60) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Ungültige Wochenstunden.");
        }
    }

    private Gruppe resolveGruppe(Long gruppeId, String gruppeName) {
        if (gruppeId != null) {
            return gruppeRepository.findById(gruppeId)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Gruppe nicht gefunden: " + gruppeId));
        }
        if (gruppeName != null && !gruppeName.isBlank()) {
            return gruppeRepository.findByBezeichnung(gruppeName.trim())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Gruppe nicht gefunden: " + gruppeName));
        }
        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Gruppe muss angegeben werden.");
    }

    private MitarbeiterDto toDto(Mitarbeiter m) {
        int totalMin = (int) Math.round(m.getArbeitsstunden() * 60);
        int weeklyHours = totalMin / 60;
        int weeklyMinutes = totalMin % 60;

        Long gruppeId = m.getGruppe() != null ? m.getGruppe().getId() : null;
        String gruppeName = m.getGruppe() != null ? m.getGruppe().getBezeichnung() : null;

        List<DienstplanEintragDto> eintraege = m.getEintraege().stream()
                .map(this::toEintragDto)
                .toList();

        return new MitarbeiterDto(
                m.getId(),
                m.getName(),
                weeklyHours,
                weeklyMinutes,
                gruppeId,
                gruppeName,
                m.isAzubi(),
                eintraege
        );
    }

    private DienstplanEintragDto toEintragDto(DienstplanEintrag e) {
        int schulTotalMin = e.isSchultag() ? (int) Math.round(e.getSchulstunden() * 60) : 0;
        return new DienstplanEintragDto(
                e.getId(),
                e.getWochentag(),
                e.isAzubiPlan(),
                formatTime(e.getStart1()),
                formatTime(e.getEnd1()),
                formatTime(e.getStart2()),
                formatTime(e.getEnd2()),
                e.isSchultag(),
                schulTotalMin / 60,
                schulTotalMin % 60
        );
    }

    private static double toDecimalHours(int hours, int minutes) {
        return hours + (minutes / 60.0);
    }

    private static String formatTime(LocalTime time) {
        return time != null ? time.format(TIME_FORMATTER) : "";
    }

    private static LocalTime parseTime(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        String trimmed = value.trim();
        if (trimmed.length() > 5) {
            trimmed = trimmed.substring(0, 5);
        }
        try {
            return LocalTime.parse(trimmed, TIME_FORMATTER);
        } catch (Exception ex) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Ungültiges Zeitformat: " + value);
        }
    }
}
