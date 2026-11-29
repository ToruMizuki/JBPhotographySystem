package com.citucss.jbphoto.Entity;

import com.citucss.jbphoto.Enums.PrintOrderStatus;
import jakarta.persistence.*;

import java.math.BigDecimal;

@Entity
@Table(name = "print_orders")
public class PrintOrder {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "print_order_id")
    private Integer printOrderId;

    // Shared parent row: holds client name, contact number, handled_by and created_at
    @OneToOne(optional = false)
    @JoinColumn(name = "service_id", nullable = false, unique = true)
    private ServiceRecord service;

    @Column(name = "reference_code", nullable = false, unique = true, length = 20)
    private String referenceCode;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "material_id", nullable = false)
    private PrintMaterial material;

    // Null for mug orders
    @Column(name = "width_ft", precision = 6, scale = 2)
    private BigDecimal widthFt;

    @Column(name = "height_ft", precision = 6, scale = 2)
    private BigDecimal heightFt;

    @Column(nullable = false)
    private Integer quantity;

    // Snapshot of the material's rate (per sq ft or per piece) at the time of ordering
    @Column(name = "unit_price", nullable = false, precision = 10, scale = 2)
    private BigDecimal unitPrice;

    @Column(name = "total_price", nullable = false, precision = 10, scale = 2)
    private BigDecimal totalPrice;

    @Column(name = "special_instructions", columnDefinition = "TEXT")
    private String specialInstructions;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private PrintOrderStatus status = PrintOrderStatus.RECEIVED;

    public PrintOrder() {}

    public Integer getPrintOrderId() { return printOrderId; }
    public void setPrintOrderId(Integer printOrderId) { this.printOrderId = printOrderId; }
    public ServiceRecord getService() { return service; }
    public void setService(ServiceRecord service) { this.service = service; }
    public String getReferenceCode() { return referenceCode; }
    public void setReferenceCode(String referenceCode) { this.referenceCode = referenceCode; }
    public PrintMaterial getMaterial() { return material; }
    public void setMaterial(PrintMaterial material) { this.material = material; }
    public BigDecimal getWidthFt() { return widthFt; }
    public void setWidthFt(BigDecimal widthFt) { this.widthFt = widthFt; }
    public BigDecimal getHeightFt() { return heightFt; }
    public void setHeightFt(BigDecimal heightFt) { this.heightFt = heightFt; }
    public Integer getQuantity() { return quantity; }
    public void setQuantity(Integer quantity) { this.quantity = quantity; }
    public BigDecimal getUnitPrice() { return unitPrice; }
    public void setUnitPrice(BigDecimal unitPrice) { this.unitPrice = unitPrice; }
    public BigDecimal getTotalPrice() { return totalPrice; }
    public void setTotalPrice(BigDecimal totalPrice) { this.totalPrice = totalPrice; }
    public String getSpecialInstructions() { return specialInstructions; }
    public void setSpecialInstructions(String specialInstructions) { this.specialInstructions = specialInstructions; }
    public PrintOrderStatus getStatus() { return status; }
    public void setStatus(PrintOrderStatus status) { this.status = status; }
}
