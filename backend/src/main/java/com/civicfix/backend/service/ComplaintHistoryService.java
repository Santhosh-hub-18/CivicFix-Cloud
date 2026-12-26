
package com.civicfix.backend.service;

import com.civicfix.backend.dto.ComplaintHistoryResponse;
import com.civicfix.backend.entity.Complaint;
import com.civicfix.backend.entity.ComplaintHistory;
import com.civicfix.backend.entity.User;
import com.civicfix.backend.repository.ComplaintHistoryRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class ComplaintHistoryService {

    private final ComplaintHistoryRepository historyRepository;

    public ComplaintHistoryService(
            ComplaintHistoryRepository historyRepository) {

        this.historyRepository = historyRepository;
    }

    @Transactional
    public void recordHistory(
            Complaint complaint,
            User changedBy,
            String oldStatus,
            String newStatus,
            String remarks) {

        ComplaintHistory history = new ComplaintHistory();

        history.setComplaint(complaint);
        history.setChangedBy(changedBy);
        history.setOldStatus(oldStatus);
        history.setNewStatus(newStatus);
        history.setRemarks(remarks);

        historyRepository.save(history);
    }

    @Transactional(readOnly = true)
    public List<ComplaintHistoryResponse> getHistory(
            Long complaintId) {

        return historyRepository
                .findByComplaintIdOrderByChangedAtAsc(complaintId)
                .stream()
                .map(history -> new ComplaintHistoryResponse(
                        history.getId(),
                        history.getComplaint().getId(),
                        history.getOldStatus(),
                        history.getNewStatus(),
                        history.getRemarks(),
                        history.getChangedAt()
                ))
                .toList();
    }
}
