package de.dienstplan_pro.backend.archiv;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/archiv")
public class DienstplanArchivController {

    private final DienstplanArchivService archivService;

    public DienstplanArchivController(DienstplanArchivService archivService) {
        this.archivService = archivService;
    }

    @GetMapping
    public List<ArchivSummaryDto> listeAlle() {
        return archivService.listeAlle();
    }

    @GetMapping("/{id}")
    public ArchivDetailDto holeDetail(@PathVariable Long id) {
        return archivService.holeDetail(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ArchivSummaryDto erstellen(@RequestBody ArchivCreateRequest request) {
        return archivService.archiviereAktuellenStand(request != null ? request.name() : null);
    }

    @PutMapping("/{id}")
    public ArchivSummaryDto umbenennen(@PathVariable Long id, @RequestBody ArchivCreateRequest request) {
        return archivService.umbenennen(id, request != null ? request.name() : null);
    }

    @PostMapping("/{id}/restore")
    public ArchivSnapshotData wiederherstellen(@PathVariable Long id,
                                               @RequestBody(required = false) ArchivRestoreRequest request) {
        return archivService.wiederherstellen(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void loeschen(@PathVariable Long id) {
        archivService.loeschen(id);
    }
}
