package de.dienstplan_pro.backend.mitarbeiter;

import de.dienstplan_pro.backend.dienstplaneintrag.DienstplanUpdateRequest;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/mitarbeiter")
public class MitarbeiterController {

    private final MitarbeiterService mitarbeiterService;

    public MitarbeiterController(MitarbeiterService mitarbeiterService) {
        this.mitarbeiterService = mitarbeiterService;
    }

    @GetMapping
    public List<MitarbeiterDto> holeAlleMitarbeiter() {
        return mitarbeiterService.holeAlleMitarbeiterDto();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public MitarbeiterDto erstelleMitarbeiter(@RequestBody MitarbeiterRequest request) {
        return mitarbeiterService.erstelleMitarbeiter(request);
    }

    @PutMapping("/{id}")
    public MitarbeiterDto aktualisiereMitarbeiter(@PathVariable Long id, @RequestBody MitarbeiterRequest request) {
        return mitarbeiterService.aktualisiereMitarbeiter(id, request);
    }

    @PutMapping("/{id}/dienstplan")
    public MitarbeiterDto aktualisiereDienstplan(@PathVariable Long id, @RequestBody DienstplanUpdateRequest request) {
        return mitarbeiterService.aktualisiereDienstplan(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void loescheMitarbeiter(@PathVariable Long id) {
        mitarbeiterService.loescheMitarbeiter(id);
    }
}
