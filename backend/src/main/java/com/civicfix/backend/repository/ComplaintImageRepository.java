package com.civicfix.backend.repository;

import com.civicfix.backend.entity.ComplaintImage;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ComplaintImageRepository extends JpaRepository<ComplaintImage, Long> {

    List<ComplaintImage> findByComplaintId(Long complaintId);

    List<ComplaintImage> findByComplaintIdAndImageType(
            Long complaintId, String imageType);
}