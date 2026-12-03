package com.secondhand.purchase.service;

import com.secondhand.purchase.dto.EstimatePriceInputDTO;
import com.secondhand.purchase.dto.ProductDetailInputDTO;
import com.secondhand.purchase.dto.SaleRequestCreateDTO;
import com.secondhand.purchase.entity.*;
import com.secondhand.purchase.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDate;
import java.util.List;
import java.util.Objects;

@Service
@RequiredArgsConstructor
@SuppressWarnings("null")
public class SaleRequestService {

    private final SaleRequestRepository saleRequestRepository;
    private final ProductDetailRepository productDetailRepository;
    private final MemberRepository memberRepository;
    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;
    private final EstimatePriceRepository estimatePriceRepository;
    private final AdminUserRepository adminUserRepository;
    private final NotificationRepository notificationRepository;
    private final AppointmentRepository appointmentRepository;

    @Transactional
    public SaleRequest createSaleRequest(SaleRequestCreateDTO dto) {
        Member member = memberRepository.findById(Objects.requireNonNull(dto.getMemberId(), "memberId must not be null"))
                .orElseThrow(() -> new RuntimeException("ไม่พบข้อมูลสมาชิก ID: " + dto.getMemberId()));

        SaleRequest saleRequest = SaleRequest.builder()
                .member(member)
                .requestDate(LocalDate.now())
                .status("PENDING_EVALUATION")
                .build();

        SaleRequest savedRequest = saleRequestRepository.save(saleRequest);

        for (ProductDetailInputDTO item : dto.getItems()) {
            Product product = null;
            if (item.getProductId() != null) {
                product = productRepository.findById(item.getProductId()).orElse(null);
            }
            if (product == null && item.getCustomProductName() != null && !item.getCustomProductName().trim().isEmpty()) {
                Category cat = categoryRepository.findById(item.getCategoryId()).orElse(null);
                product = productRepository.save(Product.builder()
                        .productName(item.getCustomProductName())
                        .category(cat)
                        .build());
            }

            ProductDetail detail = ProductDetail.builder()
                    .saleRequest(savedRequest)
                    .product(product)
                    .quantity(item.getQuantity())
                    .picture(item.getPicture())
                    .itemDescription(item.getItemDescription())
                    .status("PENDING_EVALUATION")
                    .build();

            productDetailRepository.save(detail);
        }

        // Send Notification to Admin
        notificationRepository.save(Notification.builder()
                .message("มีการลงขายสินค้าใหม่จากสมาชิก " + member.getFirstName() + " " + member.getLastName() + " (คำขอ #" + savedRequest.getRequestId() + ")")
                .type("admin")
                .saleRequest(savedRequest)
                .build());

        return savedRequest;
    }

    public List<SaleRequest> getMemberSaleRequests(Integer memberId) {
        return saleRequestRepository.findByMemberMemberIdOrderByRequestIdDesc(memberId);
    }

    public List<SaleRequest> getAllSaleRequests() {
        return saleRequestRepository.findAllByOrderByRequestIdDesc();
    }

    public SaleRequest getSaleRequestById(Integer requestId) {
        return saleRequestRepository.findById(requestId)
                .orElseThrow(() -> new RuntimeException("ไม่พบคำขอขายสินค้า ID: " + requestId));
    }

    public List<ProductDetail> getProductDetails(Integer requestId) {
        return productDetailRepository.findBySaleRequestRequestId(requestId);
    }

    public List<ProductDetail> getAllProductDetails() {
        return productDetailRepository.findAll();
    }

    @Transactional
    public SaleRequest addEstimatePrice(EstimatePriceInputDTO dto) {
        SaleRequest request = getSaleRequestById(dto.getRequestId());
        AdminUser admin = adminUserRepository.findById(dto.getAdminId())
                .orElse(adminUserRepository.findAll().stream().findFirst().orElse(null));

        List<ProductDetail> details = productDetailRepository.findBySaleRequestRequestId(dto.getRequestId());
        double totalEstimated = 0.0;

        for (ProductDetail detail : details) {
            Double priceVal = dto.getItemPrices().get(detail.getProductDetailId());
            if (priceVal != null) {
                EstimatePrice estPrice = EstimatePrice.builder()
                        .estimatedPrice(priceVal)
                        .admin(admin)
                        .build();
                EstimatePrice savedEst = estimatePriceRepository.save(estPrice);
                detail.setEstimatePrice(savedEst);
                detail.setStatus("ESTIMATED");
                productDetailRepository.save(detail);

                totalEstimated += (priceVal * (detail.getQuantity() != null ? detail.getQuantity() : 1));
            }
        }

        request.setStatus("ESTIMATED");
        SaleRequest saved = saleRequestRepository.save(request);

        // Notify Member
        notificationRepository.save(Notification.builder()
                .message("คำขอขายสินค้า #" + request.getRequestId() + " ได้รับการประเมินราคาเรียบร้อยแล้ว (ราคารวมประเมิน: ฿" + String.format("%,.2f", totalEstimated) + ")")
                .type("member")
                .saleRequest(saved)
                .build());

        return saved;
    }

    @Transactional
    public SaleRequest cancelSaleRequest(Integer requestId, String reason) {
        SaleRequest request = getSaleRequestById(requestId);
        request.setStatus("CANCELLED");

        // sync สถานะ Appointment ให้ตรงกัน ถ้า SaleRequest มี Appointment ผูกอยู่
        if (request.getAppointment() != null) {
            request.getAppointment().setStatus("CANCELLED");
            appointmentRepository.save(request.getAppointment());
        }

        SaleRequest saved = saleRequestRepository.save(request);

        String note = (reason != null && !reason.trim().isEmpty()) ? " (" + reason + ")" : " (ไม่พอใจราคาประเมิน)";
        notificationRepository.save(Notification.builder()
                .message("คำขอขายสินค้า #" + request.getRequestId() + " ถูกยกเลิกโดยสมาชิก" + note)
                .type("admin")
                .saleRequest(saved)
                .build());

        return saved;
    }
}
