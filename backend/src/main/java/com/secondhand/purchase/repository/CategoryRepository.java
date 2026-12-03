package com.secondhand.purchase.repository;

import com.secondhand.purchase.entity.Category;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface CategoryRepository extends JpaRepository<Category, Integer> {
    List<Category> findByCategoryNameContainingIgnoreCase(String keyword);
    Optional<Category> findByCategoryNameIgnoreCase(String categoryName);
}
