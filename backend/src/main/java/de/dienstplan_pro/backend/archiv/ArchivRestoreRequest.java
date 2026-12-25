package de.dienstplan_pro.backend.archiv;

public record ArchivRestoreRequest(boolean backupCurrent, String backupName) {}
