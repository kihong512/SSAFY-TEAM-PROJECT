package com.ragohaltte.backend.trade.service;

import com.ragohaltte.backend.asset.entity.Asset;
import com.ragohaltte.backend.asset.repository.AssetRepository;
import com.ragohaltte.backend.asset.service.AssetService;
import com.ragohaltte.backend.common.security.CustomUserDetails;
import com.ragohaltte.backend.holding.entity.Holding;
import com.ragohaltte.backend.holding.repository.HoldingRepository;
import com.ragohaltte.backend.trade.dto.TradeRequest;
import com.ragohaltte.backend.trade.dto.TradeResponse;
import com.ragohaltte.backend.user.entity.User;
import com.ragohaltte.backend.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.Optional;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class TradeService {

    private final UserRepository userRepository;
    private final AssetRepository assetRepository;
    private final HoldingRepository holdingRepository;
    private final AssetService assetService;

    public TradeResponse buyStock(CustomUserDetails userDetails, TradeRequest request) {
        User user = userRepository.findById(userDetails.getId())
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        
        Asset asset = assetRepository.findById(request.getAssetId())
                .orElseThrow(() -> new IllegalArgumentException("Asset not found"));

        BigDecimal currentPrice = assetService.getCurrentPriceValue(asset.getId());
        if (currentPrice.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Invalid asset price");
        }

        BigDecimal totalCost = currentPrice.multiply(BigDecimal.valueOf(request.getQuantity()));

        if (user.getTotalBalance().compareTo(totalCost) < 0) {
            throw new IllegalArgumentException("Insufficient balance");
        }

        // 1. Update User Balance
        user.updateBalance(user.getTotalBalance().subtract(totalCost));
        userRepository.save(user);

        // 2. Update/Create Holding
        Optional<Holding> holdingOpt = holdingRepository.findByUserAndAsset(user, asset);
        Holding holding;
        if (holdingOpt.isPresent()) {
            holding = holdingOpt.get();
            // Average Price Calculation: (OldTotal + NewTotal) / NewQuantity
            BigDecimal oldTotal = holding.getAveragePrice().multiply(holding.getQuantity());
            BigDecimal newTotal = oldTotal.add(totalCost);
            BigDecimal newQuantity = holding.getQuantity().add(BigDecimal.valueOf(request.getQuantity()));
            
            holding.updateQuantity(newQuantity);
            holding.updateAveragePrice(newTotal.divide(newQuantity, 2, java.math.RoundingMode.HALF_UP));
        } else {
            holding = Holding.builder()
                    .user(user)
                    .userId(user.getId()) // Composite Key: Must set explicitly
                    .asset(asset)
                    .assetId(asset.getId()) // Composite Key: Must set explicitly
                    .quantity(BigDecimal.valueOf(request.getQuantity()))
                    .averagePrice(currentPrice)
                    .build();
        }
        holdingRepository.save(holding);

        return TradeResponse.builder()
                .assetId(asset.getId())
                .assetName(asset.getName())
                .quantity(request.getQuantity())
                .price(currentPrice)
                .totalAmount(totalCost)
                .balanceAfter(user.getTotalBalance())
                .message("매수 성공")
                .build();
    }

    public TradeResponse sellStock(CustomUserDetails userDetails, TradeRequest request) {
        User user = userRepository.findById(userDetails.getId())
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        
        Asset asset = assetRepository.findById(request.getAssetId())
                .orElseThrow(() -> new IllegalArgumentException("Asset not found"));

        Holding holding = holdingRepository.findByUserAndAsset(user, asset)
                .orElseThrow(() -> new IllegalArgumentException("You do not own this stock"));

        if (holding.getQuantity().compareTo(BigDecimal.valueOf(request.getQuantity())) < 0) {
            throw new IllegalArgumentException("Insufficient stock quantity");
        }

        BigDecimal currentPrice = assetService.getCurrentPriceValue(asset.getId());
        BigDecimal totalEarned = currentPrice.multiply(BigDecimal.valueOf(request.getQuantity()));

        // 1. Update User Balance
        user.updateBalance(user.getTotalBalance().add(totalEarned));
        userRepository.save(user);

        // 2. Update Holding
        BigDecimal newQuantity = holding.getQuantity().subtract(BigDecimal.valueOf(request.getQuantity()));
        if (newQuantity.compareTo(BigDecimal.ZERO) == 0) {
            holdingRepository.delete(holding);
        } else {
            holding.updateQuantity(newQuantity);
            holdingRepository.save(holding);
        }

        return TradeResponse.builder()
                .assetId(asset.getId())
                .assetName(asset.getName())
                .quantity(request.getQuantity())
                .price(currentPrice)
                .totalAmount(totalEarned)
                .balanceAfter(user.getTotalBalance())
                .message("매도 성공")
                .build();
    }
}
