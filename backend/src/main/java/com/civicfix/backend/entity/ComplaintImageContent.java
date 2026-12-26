package com.civicfix.backend.entity;

import jakarta.persistence.*;

/** Image payloads are separate from metadata so complaint lists never load blobs. */
@Entity
@Table(name = "complaint_image_content")
public class ComplaintImageContent {
    @Id
    @Column(name = "image_id")
    private Long imageId;

    @Lob
    @Column(name = "image_data", nullable = false, columnDefinition = "MEDIUMBLOB")
    private byte[] data;

    protected ComplaintImageContent() {}

    public ComplaintImageContent(Long imageId, byte[] data) {
        this.imageId = imageId;
        this.data = data;
    }

    public byte[] getData() {
        return data;
    }
}
