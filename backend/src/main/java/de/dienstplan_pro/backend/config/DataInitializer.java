package de.dienstplan_pro.backend.config;

import de.dienstplan_pro.backend.dienstplaneintrag.DienstplanEintrag;
import de.dienstplan_pro.backend.dienstplaneintrag.DienstplanEintragRepository;
import de.dienstplan_pro.backend.gruppe.Gruppe;
import de.dienstplan_pro.backend.gruppe.GruppeRepository;
import de.dienstplan_pro.backend.mitarbeiter.Mitarbeiter;
import de.dienstplan_pro.backend.mitarbeiter.MitarbeiterRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.time.DayOfWeek;
import java.time.LocalTime;
import java.util.List;

@Component
public class DataInitializer implements CommandLineRunner {

    private final GruppeRepository gruppeRepository;
    private final MitarbeiterRepository mitarbeiterRepository;
    private final DienstplanEintragRepository dienstplanEintragRepository;

    public DataInitializer(GruppeRepository gruppeRepository,
                           MitarbeiterRepository mitarbeiterRepository,
                           DienstplanEintragRepository dienstplanEintragRepository) {
        this.gruppeRepository = gruppeRepository;
        this.mitarbeiterRepository = mitarbeiterRepository;
        this.dienstplanEintragRepository = dienstplanEintragRepository;
    }

    @Override
    public void run(String... args) {
        // Alte Schreibweise "Risenhöhle" bei bestehenden Datenbanken normalisieren
        gruppeRepository.findByBezeichnung("Risenhöhle").ifPresent(g -> {
            g.setBezeichnung("Riesenhöhle");
            gruppeRepository.save(g);
        });

        if (gruppeRepository.count() == 0) {
            System.out.println("Leere Datenbank erkannt. Generiere Testdaten...");

            Gruppe wichtel = neueGruppe("Wichtel", "Zwergenland");
            Gruppe zwerge = neueGruppe("Zwerge", "Zwergenland");
            Gruppe riesenhoehle = neueGruppe("Riesenhöhle", "Riesenland");
            Gruppe riesenwald = neueGruppe("Riesenwald", "Riesenland");
            Gruppe leitung = neueGruppe("Leitung", null);
            Gruppe raumpflege = neueGruppe("Raum- und Hauspflege", null);

            gruppeRepository.saveAll(List.of(wichtel, zwerge, riesenhoehle, riesenwald, leitung, raumpflege));

            Mitarbeiter anna = neuerMitarbeiter("Anna Müller", 38.5, false, wichtel);
            Mitarbeiter tom = neuerMitarbeiter("Tom Schmidt", 40.0, false, leitung);
            Mitarbeiter lisa = neuerMitarbeiter("Lisa (Azubi)", 20.0, true, zwerge);

            mitarbeiterRepository.saveAll(List.of(anna, tom, lisa));

            DienstplanEintrag montagAnna = new DienstplanEintrag();
            montagAnna.setMitarbeiter(anna);
            montagAnna.setWochentag(DayOfWeek.MONDAY);
            montagAnna.setAzubiPlan(false);
            montagAnna.setStart1(LocalTime.of(8, 0));
            montagAnna.setEnd1(LocalTime.of(12, 30));
            montagAnna.setStart2(LocalTime.of(14, 0));
            montagAnna.setEnd2(LocalTime.of(17, 0));
            montagAnna.setSchultag(false);

            DienstplanEintrag dienstagLisa = new DienstplanEintrag();
            dienstagLisa.setMitarbeiter(lisa);
            dienstagLisa.setWochentag(DayOfWeek.TUESDAY);
            dienstagLisa.setAzubiPlan(true);
            dienstagLisa.setSchultag(true);
            dienstagLisa.setSchulstunden(8.0);

            dienstplanEintragRepository.saveAll(List.of(montagAnna, dienstagLisa));

            System.out.println("Testdaten erfolgreich generiert!");
        } else {
            // Land-Zuordnung bei bereits bestehenden Gruppen nachpflegen
            for (Gruppe g : gruppeRepository.findAll()) {
                if (g.getLand() == null) {
                    String expectedLand = switch (g.getBezeichnung()) {
                        case "Wichtel", "Zwerge" -> "Zwergenland";
                        case "Riesenhöhle", "Riesenwald" -> "Riesenland";
                        default -> null;
                    };
                    if (expectedLand != null) {
                        g.setLand(expectedLand);
                        gruppeRepository.save(g);
                    }
                }
            }
        }
    }

    private Gruppe neueGruppe(String bezeichnung, String land) {
        Gruppe g = new Gruppe();
        g.setBezeichnung(bezeichnung);
        g.setLand(land);
        g.setKibizStunden(0.0);
        return g;
    }

    private Mitarbeiter neuerMitarbeiter(String name, double stunden, boolean isAzubi, Gruppe gruppe) {
        Mitarbeiter m = new Mitarbeiter();
        m.setName(name);
        m.setArbeitsstunden(stunden);
        m.setAzubi(isAzubi);
        m.setGruppe(gruppe);
        return m;
    }
}
