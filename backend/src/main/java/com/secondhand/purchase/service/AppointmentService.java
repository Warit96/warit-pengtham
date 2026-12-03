package com.secondhand.purchase.service;

import com.secondhand.purchase.dto.AppointmentConfirmDTO;
import com.secondhand.purchase.entity.Appointment;
import com.secondhand.purchase.entity.Notification;
import com.secondhand.purchase.entity.Receipt;
import com.secondhand.purchase.entity.SaleRequest;
import com.secondhand.purchase.repository.AppointmentRepository;
import com.secondhand.purchase.repository.NotificationRepository;
import com.secondhand.purchase.repository.ReceiptRepository;
import com.secondhand.purchase.repository.SaleRequestRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
@SuppressWarnings("null")
public class AppointmentService {

    private final AppointmentRepository appointmentRepository;
    private final SaleRequestRepository saleRequestRepository;
    private final ReceiptRepository receiptRepository;
    private final NotificationRepository notificationRepository;

    public Appointment confirmPickupDate(AppointmentConfirmDTO dto) {
        SaleRequest request = saleRequestRepository.findById(dto.getRequestId())
                .orElseThrow(() -> new RuntimeException("ไม่พบคำขอขายสินค้า ID: " + dto.getRequestId()));

        LocalTime newStart = dto.getStartTime() != null ? dto.getStartTime() : LocalTime.of(10, 0);
        LocalTime newEnd = dto.getEndTime() != null ? dto.getEndTime() : LocalTime.of(12, 0);

        if (!newStart.isBefore(newEnd)) {
            throw new RuntimeException("เวลาเริ่มต้นต้องน้อยกว่าเวลาสิ้นสุด");
        }

        // ตรวจสอบว่าเวลานัดหมายทับซ้อนกับนัดหมายอื่นในวันเดียวกันหรือไม่
        List<Appointment> existingList = appointmentRepository.findAll();
        for (Appointment existing : existingList) {
            if (existing.getDate() != null && existing.getDate().equals(dto.getDate())) {
                if (!"CANCELLED".equalsIgnoreCase(existing.getStatus())) {
                    if (existing.getStartTime() != null && existing.getEndTime() != null) {
                        if (newStart.isBefore(existing.getEndTime()) && existing.getStartTime().isBefore(newEnd)) {
                            throw new RuntimeException("เวลาที่เลือกซ้ำซ้อนกับนัดหมายอื่นในวันเดียวกัน ("
                                    + existing.getStartTime() + " - " + existing.getEndTime() + " น.) กรุณาเลือกช่วงเวลาอื่น");
                        }
                    }
                }
            }
        }

        Appointment appointment = Appointment.builder()
                .date(dto.getDate())
                .startTime(newStart)
                .endTime(newEnd)
                .location(dto.getLocation())
                .latitude(dto.getLatitude())
                .longitude(dto.getLongitude())
                .status("CONFIRMED")
                .build();

        Appointment savedAppointment = appointmentRepository.save(appointment);

        request.setAppointment(savedAppointment);
        request.setStatus("APPOINTMENT_SCHEDULED");
        saleRequestRepository.save(request);

        // Notify Admin
        notificationRepository.save(Notification.builder()
                .message("สมาชิกลงวันและเวลานัดหมายเข้ารับสินค้าสำหรับคำขอ #" + request.getRequestId() + " (วันที่ " + dto.getDate() + ")")
                .type("admin")
                .saleRequest(request)
                .build());

        return savedAppointment;
    }

    @Transactional
    public Appointment changePickupDate(Integer appointmentId, LocalDate date, LocalTime startTime, LocalTime endTime) {
        Appointment appointment = appointmentRepository.findById(appointmentId)
                .orElseThrow(() -> new RuntimeException("ไม่พบนัดหมาย ID: " + appointmentId));

        LocalTime newStart = startTime != null ? startTime : appointment.getStartTime();
        LocalTime newEnd = endTime != null ? endTime : appointment.getEndTime();

        if (newStart != null && newEnd != null && !newStart.isBefore(newEnd)) {
            throw new RuntimeException("เวลาเริ่มต้นต้องน้อยกว่าเวลาสิ้นสุด");
        }

        // ตรวจสอบว่าเวลานัดหมายทับซ้อนกับนัดหมายอื่นในวันเดียวกันหรือไม่
        List<Appointment> existingList = appointmentRepository.findAll();
        for (Appointment existing : existingList) {
            if (!existing.getAppointmentId().equals(appointmentId)) {
                if (existing.getDate() != null && existing.getDate().equals(date)) {
                    if (!"CANCELLED".equalsIgnoreCase(existing.getStatus())) {
                        if (existing.getStartTime() != null && existing.getEndTime() != null && newStart != null && newEnd != null) {
                            if (newStart.isBefore(existing.getEndTime()) && existing.getStartTime().isBefore(newEnd)) {
                                throw new RuntimeException("เวลาที่เลือกซ้ำซ้อนกับนัดหมายอื่นในวันเดียวกัน ("
                                        + existing.getStartTime() + " - " + existing.getEndTime() + " น.) กรุณาเลือกช่วงเวลาอื่น");
                            }
                        }
                    }
                }
            }
        }

        appointment.setDate(date);
        if (startTime != null) appointment.setStartTime(startTime);
        if (endTime != null) appointment.setEndTime(endTime);
        appointment.setStatus("CONFIRMED");

        Appointment savedAppointment = appointmentRepository.save(appointment);

        // Notify Admin (Issue #15)
        SaleRequest request = saleRequestRepository.findByAppointmentAppointmentId(appointmentId).orElse(null);
        if (request != null) {
            notificationRepository.save(Notification.builder()
                    .message("สมาชิกขอเลื่อนวันนัดหมายเข้ารับสินค้าสำหรับคำขอ #" + request.getRequestId() + " เป็นวันที่ " + date + " เวลา " + (startTime != null ? startTime : appointment.getStartTime()) + " น.")
                    .type("admin")
                    .saleRequest(request)
                    .build());
        }

        return savedAppointment;
    }

    @Transactional
    public Appointment cancelPickup(Integer appointmentId) {
        Appointment appointment = appointmentRepository.findById(appointmentId)
                .orElseThrow(() -> new RuntimeException("ไม่พบนัดหมาย ID: " + appointmentId));

        appointment.setStatus("CANCELLED");
        Appointment savedAppointment = appointmentRepository.save(appointment);

        SaleRequest request = saleRequestRepository.findByAppointmentAppointmentId(appointmentId).orElse(null);
        if (request != null) {
            request.setStatus("CANCELLED");
            saleRequestRepository.save(request);

            notificationRepository.save(Notification.builder()
                    .message("การนัดหมายเข้ารับสินค้าสำหรับคำขอ #" + request.getRequestId() + " ถูกยกเลิกแล้ว")
                    .type("admin")
                    .saleRequest(request)
                    .build());
        }

        return savedAppointment;
    }

    @Transactional
    public Appointment cancelPickupByRequestId(Integer requestId) {
        SaleRequest request = saleRequestRepository.findById(requestId)
                .orElseThrow(() -> new RuntimeException("ไม่พบคำขอขาย ID: " + requestId));

        request.setStatus("CANCELLED");
        saleRequestRepository.save(request);

        Appointment appointment = request.getAppointment();
        if (appointment != null) {
            appointment.setStatus("CANCELLED");
            appointmentRepository.save(appointment);
        }

        notificationRepository.save(Notification.builder()
                .message("การนัดหมายเข้ารับสินค้าสำหรับคำขอ #" + request.getRequestId() + " ถูกยกเลิกแล้ว")
                .type("admin")
                .saleRequest(request)
                .build());

        return appointment;
    }

    public List<Appointment> getAllAppointments() {
        return appointmentRepository.findAllByOrderByDateAscStartTimeAsc();
    }

    @Transactional
    public Receipt createFinalReceipt(Integer appointmentId, Double finalPrice) {
        Appointment appointment = appointmentRepository.findById(appointmentId)
                .orElseThrow(() -> new RuntimeException("ไม่พบนัดหมาย ID: " + appointmentId));

        appointment.setStatus("COMPLETED");
        appointmentRepository.save(appointment);

        Optional<Receipt> existing = receiptRepository.findByAppointmentAppointmentId(appointmentId);
        Receipt receipt;
        if (existing.isPresent()) {
            receipt = existing.get();
            receipt.setFinalPrice(finalPrice);
            receipt.setReceiptDate(LocalDate.now());
            receipt.setStatus("PAID");
        } else {
            receipt = Receipt.builder()
                    .appointment(appointment)
                    .finalPrice(finalPrice)
                    .receiptDate(LocalDate.now())
                    .status("PAID")
                    .build();
        }

        return receiptRepository.save(receipt);
    }

    public Receipt getReceiptByAppointmentId(Integer appointmentId) {
        return receiptRepository.findByAppointmentAppointmentId(appointmentId)
                .orElseThrow(() -> new RuntimeException("ไม่พบใบเสร็จสำหรับนัดหมาย ID: " + appointmentId));
    }
}
