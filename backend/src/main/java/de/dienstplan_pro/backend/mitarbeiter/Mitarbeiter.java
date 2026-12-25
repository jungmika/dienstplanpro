package de.dienstplan_pro.backend.mitarbeiter;

import de.dienstplan_pro.backend.dienstplaneintrag.DienstplanEintrag;
import de.dienstplan_pro.backend.gruppe.Gruppe;
import jakarta.persistence.*;
import com.fasterxml.jackson.annotation.JsonIgnore;

import java.util.ArrayList;
import java.util.List;

@Entity
public class Mitarbeiter {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String name;
    private double arbeitsstunden; // Deine Wochenstunden
    private boolean isAzubi; // Die neue Checkbox aus der UI

    @ManyToOne
    @JoinColumn(name = "gruppe_id")
    @JsonIgnore
    private Gruppe gruppe;

    @OneToMany(mappedBy = "mitarbeiter", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<DienstplanEintrag> eintraege = new ArrayList<>();

    // Getter & Setter
    public Long getId()
    {
        return id;
    }
    public void setId(Long id)
    {
        this.id = id;
    }

    public String getName()
    {
        return name;
    }
    public void setName(String name)
    {
        this.name = name;
    }

    public boolean isAzubi() {
        return isAzubi;
    }
    public void setAzubi(boolean isAzubi)
    {
        this.isAzubi = isAzubi;
    }

    public List<DienstplanEintrag> getEintraege() {
        return eintraege;
    }
    public double getArbeitsstunden() {
        return arbeitsstunden;
    }
    public void setArbeitsstunden(double arbeitsstunden) {
        this.arbeitsstunden = arbeitsstunden;
    }
    public Gruppe getGruppe() {
        return gruppe;
    }
    public void setGruppe(Gruppe gruppe) {
        this.gruppe = gruppe;
    }
}