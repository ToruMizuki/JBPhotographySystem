package com.citucss.jbphoto.Entity;

import jakarta.persistence.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "artwork_files")
public class ArtworkFile {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "file_id")
    private Integer fileId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "print_order_id", nullable = false)
    private PrintOrder printOrder;

    // Name the client uploaded the file under (display only)
    @Column(name = "file_name", nullable = false)
    private String fileName;

    // Name the file is stored under inside the upload folder (random, never client-controlled)
    @Column(name = "file_path", nullable = false)
    private String filePath;

    // MIME type, for example image/png
    @Column(name = "file_type", nullable = false, length = 50)
    private String fileType;

    @Column(name = "file_size_kb", nullable = false)
    private Integer fileSizeKb;

    @Column(name = "uploaded_at", nullable = false, updatable = false)
    private LocalDateTime uploadedAt;

    @PrePersist
    void onCreate() { uploadedAt = LocalDateTime.now(); }

    public ArtworkFile() {}

    public Integer getFileId() { return fileId; }
    public void setFileId(Integer fileId) { this.fileId = fileId; }
    public PrintOrder getPrintOrder() { return printOrder; }
    public void setPrintOrder(PrintOrder printOrder) { this.printOrder = printOrder; }
    public String getFileName() { return fileName; }
    public void setFileName(String fileName) { this.fileName = fileName; }
    public String getFilePath() { return filePath; }
    public void setFilePath(String filePath) { this.filePath = filePath; }
    public String getFileType() { return fileType; }
    public void setFileType(String fileType) { this.fileType = fileType; }
    public Integer getFileSizeKb() { return fileSizeKb; }
    public void setFileSizeKb(Integer fileSizeKb) { this.fileSizeKb = fileSizeKb; }
    public LocalDateTime getUploadedAt() { return uploadedAt; }
}
