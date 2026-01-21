package com.ragohaltte.backend.asset.repository;

import com.ragohaltte.backend.asset.entity.Asset;
import com.ragohaltte.backend.asset.enums.AssetType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AssetRepository extends JpaRepository<Asset, Long> {
    List<Asset> findAllByAssetType(AssetType assetType);
    List<Asset> findAllBySector(String sector);
    List<Asset> findByListingDateAfter(java.time.LocalDate date);
}
