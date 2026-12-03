package com.secondhand.purchase.controller;

import com.secondhand.purchase.dto.AppointmentConfirmDTO;
import com.secondhand.purchase.entity.Appointment;
import com.secondhand.purchase.entity.Receipt;
import com.secondhand.purchase.service.AppointmentService;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class AppointmentController {

    private final AppointmentService appointmentService;

    @PostMapping("/member/appointment/confirm")
    public ResponseEntity<Appointment> confirmPickupDate(@RequestBody AppointmentConfirmDTO dto) {
        return ResponseEntity.ok(appointmentService.confirmPickupDate(dto));
    }

    @PutMapping("/member/appointment/change/{id}")
    public ResponseEntity<Appointment> changePickupDate(@PathVariable Integer id, @RequestBody ChangeDateRequest req) {
        return ResponseEntity.ok(appointmentService.changePickupDate(id, req.getDate(), req.getStartTime(), req.getEndTime()));
    }

    @PutMapping({"/appointment/cancel/{id}", "/member/appointment/cancel/{id}"})
    public ResponseEntity<Appointment> cancelPickup(@PathVariable Integer id) {
        return ResponseEntity.ok(appointmentService.cancelPickup(id));
    }

    @PutMapping({"/appointment/cancel/request/{requestId}", "/member/appointment/cancel/request/{requestId}"})
    public ResponseEntity<Appointment> cancelPickupByRequestId(@PathVariable Integer requestId) {
        return ResponseEntity.ok(appointmentService.cancelPickupByRequestId(requestId));
    }

    @GetMapping("/admin/appointments")
    public ResponseEntity<List<Appointment>> getAllAppointments() {
        return ResponseEntity.ok(appointmentService.getAllAppointments());
    }

    @PostMapping("/admin/appointments/{id}/final-price")
    public ResponseEntity<Receipt> createFinalReceipt(@PathVariable Integer id, @RequestBody FinalPriceRequest req) {
        return ResponseEntity.ok(appointmentService.createFinalReceipt(id, req.getFinalPrice()));
    }

    @Data
    public static class ChangeDateRequest {
        private LocalDate date;
        private LocalTime startTime;
        private LocalTime endTime;
    }

    @Data
    public static class FinalPriceRequest {
        private Double finalPrice;
    }
}
