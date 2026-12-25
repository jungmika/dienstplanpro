package de.dienstplan_pro.backend.dienstplaneintrag;

import com.fasterxml.jackson.annotation.JsonIgnore;
import de.dienstplan_pro.backend.mitarbeiter.Mitarbeiter;
import jakarta.persistence.*;

import java.time.DayOfWeek;
import java.time.LocalTime;

@Entity
public class DienstplanEintrag {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // Ein Java Enum ist hier viel sicherer als ein String!
    @Enumerated(EnumType.STRING)
    private DayOfWeek wochentag; // java.time.DayOfWeek (MONDAY, TUESDAY...)

    private LocalTime start1; // java.time.LocalTime
    private LocalTime end1;
    private LocalTime start2;
    private LocalTime end2;

    // --- Die Azubi-Logik ---
    private Boolean azubiPlan = false;
    private boolean isSchultag;
    private double schulstunden; // Falls isSchultag == true, speichern wir hier die Stunden

    @ManyToOne
    @JoinColumn(name = "mitarbeiter_id")
    @JsonIgnore
    private Mitarbeiter mitarbeiter;

    // Getter & Setter
    public Long getId() {
        return id;
    }
    public void setId(Long id) {
        this.id = id;
    }

    public boolean isAzubiPlan() {
        return Boolean.TRUE.equals(azubiPlan);
    }
    public void setAzubiPlan(boolean azubiPlan) {
        this.azubiPlan = azubiPlan;
    }
    public DayOfWeek getWochentag() {
        return wochentag;
    }
    public void setWochentag(DayOfWeek wochentag) {
        this.wochentag = wochentag;
    }

    public LocalTime getStart1() {
        return start1;
    }
    public void setStart1(LocalTime start1) {
        this.start1 = start1;
    }

    public LocalTime getEnd1() {
        return end1;
    }
    public void setEnd1(LocalTime end1) {
        this.end1 = end1;
    }

    public LocalTime getStart2() {
        return start2;

    }
    public void setStart2(LocalTime start2) {
        this.start2 = start2;
    }

    public LocalTime getEnd2() {return end2;}
    public void setEnd2(LocalTime end2) {this.end2 = end2;}

    public boolean isSchultag() {
        return isSchultag;
    }
    public void setSchultag(boolean schultag) {
        isSchultag = schultag;
    }
    public double getSchulstunden() {
        return schulstunden;
    }
    public void setSchulstunden(double schulstunden) {
        this.schulstunden = schulstunden;
    }
    public Mitarbeiter getMitarbeiter() {
        return mitarbeiter;
    }
    public void setMitarbeiter(Mitarbeiter mitarbeiter) {
        this.mitarbeiter = mitarbeiter;
    }
}