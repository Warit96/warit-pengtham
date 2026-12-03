package com.secondhand.purchase.repository;

import com.secondhand.purchase.entity.Receipt;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface ReceiptRepository extends JpaRepository<Receipt, Integer> {
    Optional<Receipt> findByAppointmentAppointmentId(Integer appointmentId);
}
