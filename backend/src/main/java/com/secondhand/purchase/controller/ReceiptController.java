package com.secondhand.purchase.controller;

import com.secondhand.purchase.entity.Receipt;
import com.secondhand.purchase.service.AppointmentService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/receipts")
@RequiredArgsConstructor
public class ReceiptController {

    private final AppointmentService appointmentService;

    @GetMapping("/appointment/{appointmentId}")
    public ResponseEntity<Receipt> getReceiptByAppointmentId(@PathVariable Integer appointmentId) {
        return ResponseEntity.ok(appointmentService.getReceiptByAppointmentId(appointmentId));
    }
}
