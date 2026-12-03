package com.secondhand.purchase.repository;

import com.secondhand.purchase.entity.Appointment;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface AppointmentRepository extends JpaRepository<Appointment, Integer> {
    List<Appointment> findAllByOrderByAppointmentIdDesc();
    List<Appointment> findAllByOrderByDateAscStartTimeAsc();
}
