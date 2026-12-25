package de.dienstplan_pro.backend;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
class BackendApplicationTests {

    @Autowired
    private WebApplicationContext webApplicationContext;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(webApplicationContext).build();
    }

    @Test
    void gruppenLiefertAlleSechsGruppenMitLandUndKibiz() throws Exception {
        mockMvc.perform(get("/api/gruppen"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(6)))
                .andExpect(jsonPath("$[0].bezeichnung").value("Wichtel"))
                .andExpect(jsonPath("$[0].land").value("Zwergenland"))
                .andExpect(jsonPath("$[0].kibizHours").isNumber())
                .andExpect(jsonPath("$[1].bezeichnung").value("Zwerge"))
                .andExpect(jsonPath("$[1].land").value("Zwergenland"))
                .andExpect(jsonPath("$[2].bezeichnung").value("Riesenhöhle"))
                .andExpect(jsonPath("$[2].land").value("Riesenland"))
                .andExpect(jsonPath("$[3].bezeichnung").value("Riesenwald"))
                .andExpect(jsonPath("$[3].land").value("Riesenland"))
                .andExpect(jsonPath("$[4].bezeichnung").value("Leitung"))
                .andExpect(jsonPath("$[4].land").value(nullValue()))
                .andExpect(jsonPath("$[5].bezeichnung").value("Raum- und Hauspflege"))
                .andExpect(jsonPath("$[5].land").value(nullValue()));
    }

    @Test
    void kibizStundenKoennenAktualisiertWerden() throws Exception {
        MvcResult listResult = mockMvc.perform(get("/api/gruppen"))
                .andExpect(status().isOk())
                .andReturn();
        Number wichtelId = JsonPath.read(listResult.getResponse().getContentAsString(), "$[0].id");

        mockMvc.perform(put("/api/gruppen/" + wichtelId.longValue() + "/kibiz")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "kibizHours": 120,
                                  "kibizMinutes": 30
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.kibizHours").value(120))
                .andExpect(jsonPath("$.kibizMinutes").value(30));

        // Wert wieder zurücksetzen, um andere Tests nicht zu beeinflussen
        mockMvc.perform(put("/api/gruppen/" + wichtelId.longValue() + "/kibiz")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "kibizHours": 0,
                                  "kibizMinutes": 0
                                }
                                """))
                .andExpect(status().isOk());
    }

    @Test
    void mitarbeiterSeedDatenEnthaltenGruppeUndEintraege() throws Exception {
        mockMvc.perform(get("/api/mitarbeiter"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(greaterThanOrEqualTo(3))))
                .andExpect(jsonPath("$[?(@.name == 'Anna Müller')].gruppeName", contains("Wichtel")))
                .andExpect(jsonPath("$[?(@.name == 'Anna Müller')].eintraege[0].azubiPlan", contains(false)))
                .andExpect(jsonPath("$[?(@.name == 'Lisa (Azubi)')].isAzubi", contains(true)))
                .andExpect(jsonPath("$[?(@.name == 'Lisa (Azubi)')].eintraege[0].azubiPlan", contains(true)))
                .andExpect(jsonPath("$[?(@.name == 'Lisa (Azubi)')].eintraege[0].schule", contains(true)));
    }

    @Test
    void mitarbeiterCrudUndGetrennteDienstplaeneFunktionieren() throws Exception {
        // 1. Anlegen
        MvcResult createResult = mockMvc.perform(post("/api/mitarbeiter")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Max Test",
                                  "weeklyHours": 35,
                                  "weeklyMinutes": 30,
                                  "gruppeName": "Riesenhöhle",
                                  "isAzubi": true
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.name").value("Max Test"))
                .andExpect(jsonPath("$.weeklyHours").value(35))
                .andExpect(jsonPath("$.weeklyMinutes").value(30))
                .andExpect(jsonPath("$.gruppeName").value("Riesenhöhle"))
                .andExpect(jsonPath("$.isAzubi").value(true))
                .andReturn();

        Number createdId = JsonPath.read(createResult.getResponse().getContentAsString(), "$.id");
        long id = createdId.longValue();

        // 2. Mitarbeiterdaten aktualisieren
        mockMvc.perform(put("/api/mitarbeiter/" + id)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Max Aktualisiert",
                                  "weeklyHours": 38,
                                  "weeklyMinutes": 15,
                                  "gruppeName": "Riesenwald",
                                  "isAzubi": true
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Max Aktualisiert"))
                .andExpect(jsonPath("$.weeklyHours").value(38))
                .andExpect(jsonPath("$.weeklyMinutes").value(15))
                .andExpect(jsonPath("$.gruppeName").value("Riesenwald"))
                .andExpect(jsonPath("$.isAzubi").value(true));

        // 3. Regulären Dienstplan speichern
        mockMvc.perform(put("/api/mitarbeiter/" + id + "/dienstplan")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "azubiPlan": false,
                                  "eintraege": [
                                    {
                                      "wochentag": "MONDAY",
                                      "azubiPlan": false,
                                      "start1": "08:00",
                                      "end1": "12:00",
                                      "start2": "13:00",
                                      "end2": "17:00",
                                      "schule": false,
                                      "schuleHours": 0,
                                      "schuleMinutes": 0
                                    }
                                  ]
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.eintraege", hasSize(1)))
                .andExpect(jsonPath("$.eintraege[0].azubiPlan").value(false))
                .andExpect(jsonPath("$.eintraege[0].wochentag").value("MONDAY"))
                .andExpect(jsonPath("$.eintraege[0].start1").value("08:00"))
                .andExpect(jsonPath("$.eintraege[0].end2").value("17:00"));

        // 4. Azubi-Dienstplan speichern -> regulärer Plan muss erhalten bleiben!
        mockMvc.perform(put("/api/mitarbeiter/" + id + "/dienstplan")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "azubiPlan": true,
                                  "eintraege": [
                                    {
                                      "wochentag": "WEDNESDAY",
                                      "azubiPlan": true,
                                      "start1": "",
                                      "end1": "",
                                      "start2": "",
                                      "end2": "",
                                      "schule": true,
                                      "schuleHours": 7,
                                      "schuleMinutes": 30
                                    }
                                  ]
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.eintraege", hasSize(2)))
                .andExpect(jsonPath("$.eintraege[?(@.azubiPlan == false)].wochentag", contains("MONDAY")))
                .andExpect(jsonPath("$.eintraege[?(@.azubiPlan == true)].wochentag", contains("WEDNESDAY")))
                .andExpect(jsonPath("$.eintraege[?(@.azubiPlan == true)].schule", contains(true)))
                .andExpect(jsonPath("$.eintraege[?(@.azubiPlan == true)].schuleHours", contains(7)))
                .andExpect(jsonPath("$.eintraege[?(@.azubiPlan == true)].schuleMinutes", contains(30)));

        // 5. Löschen
        mockMvc.perform(delete("/api/mitarbeiter/" + id))
                .andExpect(status().isNoContent());

        // 6. Nicht mehr vorhanden
        mockMvc.perform(get("/api/mitarbeiter"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.id == " + id + ")]", hasSize(0)));
    }

    @Test
    void archivSichernAnsehenUmbenennenWiederherstellenMitBackup() throws Exception {
        // 1. Aktuellen Stand archivieren
        MvcResult createArchive = mockMvc.perform(post("/api/archiv")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "name": "Sommerplan 2026" }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.name").value("Sommerplan 2026"))
                .andExpect(jsonPath("$.mitarbeiterAnzahl").value(3))
                .andReturn();

        long archiveId = ((Number) JsonPath.read(createArchive.getResponse().getContentAsString(), "$.id")).longValue();

        // 2. Liste & Detail prüfen
        mockMvc.perform(get("/api/archiv"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.id == " + archiveId + ")].name", contains("Sommerplan 2026")));

        mockMvc.perform(get("/api/archiv/" + archiveId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Sommerplan 2026"))
                .andExpect(jsonPath("$.gruppen", hasSize(6)))
                .andExpect(jsonPath("$.mitarbeiter", hasSize(3)));

        // 3. Umbenennen
        mockMvc.perform(put("/api/archiv/" + archiveId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "name": "Sommerplan 2026 v2" }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Sommerplan 2026 v2"));

        // 4. Aktuellen Stand verändern (neuen Mitarbeiter anlegen)
        mockMvc.perform(post("/api/mitarbeiter")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Temp Mitarbeiter",
                                  "weeklyHours": 20,
                                  "weeklyMinutes": 0,
                                  "gruppeName": "Wichtel",
                                  "isAzubi": false
                                }
                                """))
                .andExpect(status().isCreated());

        // 5. Wiederherstellen mit automatischer Sicherung des aktuellen Stands
        mockMvc.perform(post("/api/archiv/" + archiveId + "/restore")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "backupCurrent": true, "backupName": "Vor Restore Sicherung" }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.mitarbeiter", hasSize(3)))
                .andExpect(jsonPath("$.mitarbeiter[?(@.name == 'Temp Mitarbeiter')]", hasSize(0)));

        // Prüfen, dass die automatische Sicherung im Archiv liegt und den Temp-Mitarbeiter enthält
        MvcResult archiveList = mockMvc.perform(get("/api/archiv"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.name == 'Vor Restore Sicherung')].mitarbeiterAnzahl", contains(4)))
                .andReturn();

        java.util.List<Number> backupIds = JsonPath.read(
                archiveList.getResponse().getContentAsString(),
                "$[?(@.name == 'Vor Restore Sicherung')].id"
        );
        Number backupIdNum = backupIds.getFirst();

        // 6. Aufräumen
        mockMvc.perform(delete("/api/archiv/" + archiveId))
                .andExpect(status().isNoContent());
        mockMvc.perform(delete("/api/archiv/" + backupIdNum.longValue()))
                .andExpect(status().isNoContent());
    }
}
