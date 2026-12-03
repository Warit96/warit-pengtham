package com.secondhand.purchase.repository;

import com.secondhand.purchase.entity.SaleRequest;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface SaleRequestRepository extends JpaRepository<SaleRequest, Integer> {
    List<SaleRequest> findByMemberMemberIdOrderByRequestIdDesc(Integer memberId);
    List<SaleRequest> findAllByOrderByRequestIdDesc();
    Optional<SaleRequest> findByAppointmentAppointmentId(Integer appointmentId);
}
