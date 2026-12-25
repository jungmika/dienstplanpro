package de.dienstplan_pro.backend.gruppe;

import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/gruppen")
public class GruppeController {

    private final GruppeService gruppeService;

    public GruppeController(GruppeService gruppeService) {
        this.gruppeService = gruppeService;
    }

    @GetMapping
    public List<GruppeDto> holeAlleGruppen() {
        return gruppeService.holeAlleGruppenDto();
    }

    @PutMapping("/{id}/kibiz")
    public GruppeDto aktualisiereKibiz(@PathVariable Long id, @RequestBody GruppeKibizRequest request) {
        return gruppeService.aktualisiereKibiz(id, request);
    }
}
