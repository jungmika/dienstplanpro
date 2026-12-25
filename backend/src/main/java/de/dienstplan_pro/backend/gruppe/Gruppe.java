package de.dienstplan_pro.backend.gruppe;

import de.dienstplan_pro.backend.mitarbeiter.Mitarbeiter;
import jakarta.persistence.*;

import java.util.List;

@Entity
public class Gruppe {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String bezeichnung;

    private String land;

    private Double kibizStunden;

    @OneToMany(mappedBy = "gruppe")
    private List<Mitarbeiter> mitarbeiter;

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getBezeichnung() {
        return bezeichnung;
    }

    public void setBezeichnung(String bezeichnung) {
        this.bezeichnung = bezeichnung;
    }

    public String getLand() {
        return land;
    }

    public void setLand(String land) {
        this.land = land;
    }

    public double getKibizStunden() {
        return kibizStunden != null ? kibizStunden : 0.0;
    }

    public void setKibizStunden(Double kibizStunden) {
        this.kibizStunden = kibizStunden;
    }

    public List<Mitarbeiter> getMitarbeiter() {
        return mitarbeiter;
    }
}
