
package com.civicfix.backend.controller;

import com.civicfix.backend.dto.*;
import com.civicfix.backend.service.CategoryService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/categories")
public class CategoryController {

    private final CategoryService categoryService;

    public CategoryController(CategoryService categoryService) {
        this.categoryService = categoryService;
    }

    @PostMapping
    public ResponseEntity<ApiResponse<CategoryResponse>> createCategory(
            @Valid @RequestBody CategoryRequest request) {

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(new ApiResponse<>(
                        true,
                        "Category created successfully",
                        categoryService.createCategory(request)
                ));
    }

    @GetMapping
    public ApiResponse<List<CategoryResponse>> getAllCategories() {

        return new ApiResponse<>(
                true,
                "Categories retrieved successfully",
                categoryService.getAllCategories()
        );
    }

    @GetMapping("/active")
    public ApiResponse<List<CategoryResponse>> getActiveCategories() {

        return new ApiResponse<>(
                true,
                "Active categories retrieved successfully",
                categoryService.getActiveCategories()
        );
    }

    @PatchMapping("/{id}/deactivate")
    public ApiResponse<Void> deactivateCategory(
            @PathVariable("id") Long id) {

        categoryService.deactivateCategory(id);

        return new ApiResponse<>(
                true,
                "Category deactivated successfully",
                null
        );
    }
}
