package de.dienstplan_pro.backend.dienstplaneintrag;

import org.springframework.stereotype.Service;
import java.time.Duration;
import java.time.LocalTime;

@Service
public class DienstplanEintragService {

    /**
     * Berechnet die tägliche Arbeitszeit in Stunden (dezimal, z.B. 7.5 für 7 Stunden 30 Minuten).
     */
    public double berechneTagesArbeitszeit(DienstplanEintrag eintrag) {
        // Sonderfall: Wenn es ein Schultag für Azubis ist, nehmen wir direkt den manuellen Wert
        if (eintrag.isSchultag()) {
            return eintrag.getSchulstunden();
        }

        double gesamtStunden = 0.0;

        // Block 1 berechnen (falls eingetragen)
        if (eintrag.getStart1() != null && eintrag.getEnd1() != null) {
            gesamtStunden += berechneDifferenzInStunden(eintrag.getStart1(), eintrag.getEnd1());
        }

        // Block 2 berechnen (falls eingetragen)
        if (eintrag.getStart2() != null && eintrag.getEnd2() != null) {
            gesamtStunden += berechneDifferenzInStunden(eintrag.getStart2(), eintrag.getEnd2());
        }

        return gesamtStunden;
    }

    /**
     * Prüft, ob ein einzelner Arbeitsblock (ohne Unterbrechung) länger als 6 Stunden ist.
     * Gibt true zurück, wenn eine Warnung in der UI angezeigt werden muss.
     */
    public boolean hatSechsStundenVerstoss(DienstplanEintrag eintrag) {
        // Schultage sind von dieser spezifischen Pausenregelung in unserer Logik erstmal ausgenommen
        if (eintrag.isSchultag()) {
            return false;
        }

        if (eintrag.getStart1() != null && eintrag.getEnd1() != null) {
            if (berechneDifferenzInStunden(eintrag.getStart1(), eintrag.getEnd1()) > 6.0) {
                return true;
            }
        }

        if (eintrag.getStart2() != null && eintrag.getEnd2() != null) {
            if (berechneDifferenzInStunden(eintrag.getStart2(), eintrag.getEnd2()) > 6.0) {
                return true;
            }
        }

        return false;
    }

    // Hilfsmethode zur sauberen Berechnung der Stunden als Dezimalzahl (z.B. 1,5 Stunden)
    private double berechneDifferenzInStunden(LocalTime start, LocalTime ende) {
        Duration duration = Duration.between(start, ende);

        /* Falls jemand über Mitternacht arbeitet (z.B. 22:00 bis 06:00)
        BEMERKUNG: erstmal ausgeblendet weil unnötig
        if (duration.isNegative()) {
            duration = duration.plusDays(1);
        }
        */

        return duration.toMinutes() / 60.0;
    }
}