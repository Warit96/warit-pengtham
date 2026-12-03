package com.secondhand.purchase.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDate;

@Entity
@Table(name = "receipt")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Receipt {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "receipt_id")
    private Integer receiptId;

    @Column(name = "final_price")
    private Double finalPrice;

    @Column(name = "receipt_date")
    private LocalDate receiptDate;

    @Column(name = "status", length = 50)
    private String status; // e.g. "PAID", "CANCELLED"

    @OneToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "appointment_id")
    private Appointment appointment;
}
