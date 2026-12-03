package com.secondhand.purchase.repository;

import com.secondhand.purchase.entity.EstimatePrice;
import org.springframework.data.jpa.repository.JpaRepository;

public interface EstimatePriceRepository extends JpaRepository<EstimatePrice, Integer> {
}
