package com.citucss.jbphoto.Repository;

import com.citucss.jbphoto.Entity.ArtworkFile;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface ArtworkFileRepository extends JpaRepository<ArtworkFile, Integer> {
    // The first file uploaded for an order (the lowest id)
    Optional<ArtworkFile> findFirstByPrintOrderPrintOrderIdOrderByFileIdAsc(Integer printOrderId);
}
