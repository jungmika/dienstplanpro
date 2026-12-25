package de.dienstplan_pro.backend.archiv;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
public class DienstplanArchiv {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String name;

    private LocalDateTime erstelltAm;

    @Lob
    @Column(columnDefinition = "CLOB")
    private String datenJson;

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public LocalDateTime getErstelltAm() {
        return erstelltAm;
    }

    public void setErstelltAm(LocalDateTime erstelltAm) {
        this.erstelltAm = erstelltAm;
    }

    public String getDatenJson() {
        return datenJson;
    }

    public void setDatenJson(String datenJson) {
        this.datenJson = datenJson;
    }
}
