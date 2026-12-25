package de.dienstplan_pro.backend.gruppe;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.Comparator;
import java.util.List;

@Service
public class GruppeService {

    private static final List<String> GRUPPEN_REIHENFOLGE = List.of(
            "Wichtel",
            "Zwerge",
            "Riesenhöhle",
            "Riesenwald",
            "Leitung",
            "Raum- und Hauspflege"
    );

    private final GruppeRepository gruppeRepository;

    public GruppeService(GruppeRepository gruppeRepository) {
        this.gruppeRepository = gruppeRepository;
    }

    public List<Gruppe> holeAlleGruppen() {
        return gruppeRepository.findAll().stream()
                .sorted(Comparator
                        .comparingInt((Gruppe g) -> {
                            int idx = GRUPPEN_REIHENFOLGE.indexOf(g.getBezeichnung());
                            return idx >= 0 ? idx : GRUPPEN_REIHENFOLGE.size();
                        })
                        .thenComparing(g -> g.getBezeichnung() != null ? g.getBezeichnung() : ""))
                .toList();
    }

    public List<GruppeDto> holeAlleGruppenDto() {
        return holeAlleGruppen().stream()
                .map(this::toDto)
                .toList();
    }

    @Transactional
    public GruppeDto aktualisiereKibiz(Long id, GruppeKibizRequest req) {
        if (req == null || req.kibizHours() < 0 || req.kibizMinutes() < 0 || req.kibizMinutes() >= 60) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Ungültige KiBiZ-Stunden.");
        }
        Gruppe g = gruppeRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Gruppe nicht gefunden: " + id));
        g.setKibizStunden(req.kibizHours() + (req.kibizMinutes() / 60.0));
        return toDto(gruppeRepository.save(g));
    }

    public Gruppe speichereGruppe(Gruppe gruppe) {
        return gruppeRepository.save(gruppe);
    }

    public Gruppe holeGruppe(Long id) {
        return gruppeRepository.findById(id).orElse(null);
    }

    public GruppeDto toDto(Gruppe g) {
        int totalMin = (int) Math.round(g.getKibizStunden() * 60);
        return new GruppeDto(
                g.getId(),
                g.getBezeichnung(),
                g.getLand(),
                totalMin / 60,
                totalMin % 60
        );
    }
}
