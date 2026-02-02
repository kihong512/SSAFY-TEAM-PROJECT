package com.ragohaltte.backend.holding.repository;

import com.ragohaltte.backend.holding.entity.Holding;
import com.ragohaltte.backend.holding.entity.HoldingId;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

import com.ragohaltte.backend.user.entity.User;

@Repository
public interface HoldingRepository extends JpaRepository<Holding, HoldingId> {
    
    // Find specific holding
    Optional<Holding> findByUserIdAndAssetId(Long userId, Long assetId);

    // Find all holdings of a user
    List<Holding> findAllByUserId(Long userId);

    Optional<Holding> findByUserAndAsset(User user, com.ragohaltte.backend.asset.entity.Asset asset);

    // Find all holdings by User entity
    List<Holding> findByUser(User user);
    
    // For chunk processing: get holdings for multiple users at once
    List<Holding> findByUserIdIn(List<Long> userIds);
}
