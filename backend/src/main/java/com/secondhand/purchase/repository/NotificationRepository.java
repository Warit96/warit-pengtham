package com.secondhand.purchase.repository;

import com.secondhand.purchase.entity.Notification;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface NotificationRepository extends JpaRepository<Notification, Integer> {
    List<Notification> findByTypeOrderByNotificationIdDesc(String type);
}
