package com.civicfix.backend.controller;

import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.context.annotation.Profile;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@Profile("render")
public class CloudHealthController {
    private volatile boolean ready = false;

    @EventListener(ApplicationReadyEvent.class)
    public void ready() {
        ready = true;
    }

    @GetMapping("/healthz")
    public ResponseEntity<String> health() {
        return ready ? ResponseEntity.ok("ready")
                : ResponseEntity.status(503).body("starting");
    }
}
