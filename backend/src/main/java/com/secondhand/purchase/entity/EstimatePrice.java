package com.secondhand.purchase.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "estimateprice")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class EstimatePrice {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "price_id")
    private Integer priceId;

    @Column(name = "estimated_price")
    private Double estimatedPrice;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "admin_id")
    private AdminUser admin;
}
