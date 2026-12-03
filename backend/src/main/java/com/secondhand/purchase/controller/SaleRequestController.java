package com.secondhand.purchase.controller;

import com.secondhand.purchase.dto.EstimatePriceInputDTO;
import com.secondhand.purchase.dto.SaleRequestCreateDTO;
import com.secondhand.purchase.entity.ProductDetail;
import com.secondhand.purchase.entity.SaleRequest;
import com.secondhand.purchase.service.SaleRequestService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class SaleRequestController {

    private final SaleRequestService saleRequestService;

    @PostMapping("/member/sale-requests")
    public ResponseEntity<SaleRequest> createSaleRequest(@RequestBody SaleRequestCreateDTO dto) {
        return ResponseEntity.ok(saleRequestService.createSaleRequest(dto));
    }

    @GetMapping("/member/sale-requests/{memberId}")
    public ResponseEntity<List<SaleRequest>> getMemberSaleRequests(@PathVariable Integer memberId) {
        return ResponseEntity.ok(saleRequestService.getMemberSaleRequests(memberId));
    }

    @GetMapping("/sale-requests/{id}")
    public ResponseEntity<SaleRequest> getSaleRequestById(@PathVariable Integer id) {
        return ResponseEntity.ok(saleRequestService.getSaleRequestById(id));
    }

    @GetMapping("/sale-requests/{id}/details")
    public ResponseEntity<List<ProductDetail>> getSaleRequestDetails(@PathVariable Integer id) {
        return ResponseEntity.ok(saleRequestService.getProductDetails(id));
    }

    @GetMapping("/admin/sale-requests/all-details")
    public ResponseEntity<List<ProductDetail>> getAllProductDetails() {
        return ResponseEntity.ok(saleRequestService.getAllProductDetails());
    }

    @GetMapping("/admin/sale-requests")
    public ResponseEntity<List<SaleRequest>> getAllSaleRequests() {
        return ResponseEntity.ok(saleRequestService.getAllSaleRequests());
    }

    @PostMapping("/admin/estimate-price")
    public ResponseEntity<SaleRequest> addEstimatePrice(@RequestBody EstimatePriceInputDTO dto) {
        return ResponseEntity.ok(saleRequestService.addEstimatePrice(dto));
    }

    @PutMapping({"/member/sale-requests/cancel/{id}", "/sale-requests/cancel/{id}"})
    public ResponseEntity<SaleRequest> cancelSaleRequest(
            @PathVariable Integer id,
            @RequestParam(required = false) String reason) {
        return ResponseEntity.ok(saleRequestService.cancelSaleRequest(id, reason));
    }
}
