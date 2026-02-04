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
    private final com.ragohaltte.backend.trade.repository.TradeRepository tradeRepository;

    public TradeResponse buyStock(CustomUserDetails userDetails, TradeRequest request) {
        User user = userRepository.findById(userDetails.getId())
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        
        Asset asset = assetRepository.findById(request.getAssetId())
                .orElseThrow(() -> new IllegalArgumentException("Asset not found"));

        if (request.getQuantity() <= 0) {
            throw new IllegalArgumentException("Quantity must be greater than 0");
        }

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

        // 3. Save Trade History
        com.ragohaltte.backend.trade.entity.Trade trade = com.ragohaltte.backend.trade.entity.Trade.builder()
                .user(user)
                .asset(asset)
                .type(com.ragohaltte.backend.trade.enums.TradeType.BUY)
                .price(currentPrice)
                .quantity(BigDecimal.valueOf(request.getQuantity()))
                .fee(BigDecimal.ZERO)
                .balanceAfter(user.getTotalBalance())
                .build();
        tradeRepository.save(trade);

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
        if (request.getQuantity() <= 0) {
            throw new IllegalArgumentException("Quantity must be greater than 0");
        }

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

        // 3. Save Trade History
        com.ragohaltte.backend.trade.entity.Trade trade = com.ragohaltte.backend.trade.entity.Trade.builder()
                .user(user)
                .asset(asset)
                .type(com.ragohaltte.backend.trade.enums.TradeType.SELL)
                .price(currentPrice)
                .quantity(BigDecimal.valueOf(request.getQuantity()))
                .fee(BigDecimal.ZERO)
                .balanceAfter(user.getTotalBalance())
                .build();
        tradeRepository.save(trade);

        return TradeResponse.builder()
                .assetId(asset.getId())
                .assetName(asset.getName())
                .quantity(request.getQuantity())
                .price(currentPrice)
                .totalAmount(totalEarned)
                .balanceAfter(user.getTotalBalance())
                .message("매도 성공")
                .message("매도 성공")
                .build();
    }

    /**
     * 주식 선물 (잔액 차감 없음)
     */
    public void giftStock(User user, Asset asset, int quantity) {
        if (quantity <= 0) return;

        BigDecimal currentPrice = assetService.getCurrentPriceValue(asset.getId());
        BigDecimal marketValue = currentPrice.multiply(BigDecimal.valueOf(quantity));

        // 1. Update/Create Holding
        Optional<Holding> holdingOpt = holdingRepository.findByUserAndAsset(user, asset);
        Holding holding;
        if (holdingOpt.isPresent()) {
            holding = holdingOpt.get();
            // Average Price Calculation: Mix with current price?
            // Usually gifts are considered 0 cost, lowering average price significantly.
            // But for simplicity/valuation, let's treat it as if acquired at Current Price (0 cost for user, but value is added)
            // Or strictly 0 cost:
            // (OldTotalCost + 0) / NewQuantity
            BigDecimal oldTotalCost = holding.getAveragePrice().multiply(holding.getQuantity());
            // Cost is 0 for the user
            BigDecimal newQuantity = holding.getQuantity().add(BigDecimal.valueOf(quantity));
            
            // New Avg Price = OldTotalCost / NewQuantity
            // This lowers the average price, which is correct for a gift/bonus.
            holding.updateQuantity(newQuantity);
            holding.updateAveragePrice(oldTotalCost.divide(newQuantity, 2, java.math.RoundingMode.HALF_UP));
        } else {
            holding = Holding.builder()
                    .user(user)
                    .userId(user.getId())
                    .asset(asset)
                    .assetId(asset.getId())
                    .quantity(BigDecimal.valueOf(quantity))
                    .averagePrice(BigDecimal.ZERO) // Acquired for free
                    .build();
        }
        holdingRepository.save(holding);

        // 2. Save Trade History (Type: REWARD)
        com.ragohaltte.backend.trade.entity.Trade trade = com.ragohaltte.backend.trade.entity.Trade.builder()
                .user(user)
                .asset(asset)
                .type(com.ragohaltte.backend.trade.enums.TradeType.REWARD)
                .price(currentPrice) // Record the market value at time of gift
                .quantity(BigDecimal.valueOf(quantity))
                .fee(BigDecimal.ZERO)
                .balanceAfter(user.getTotalBalance())
                .build();
        tradeRepository.save(trade);
    }

    /**
     * 거래 내역 조회
     */
    @Transactional(readOnly = true)
    public java.util.List<com.ragohaltte.backend.trade.dto.TradeHistoryResponse> getMyTradeHistory(
            CustomUserDetails userDetails,
            int limit) {
        User user = userRepository.findById(userDetails.getId())
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        org.springframework.data.domain.Pageable pageable = 
            org.springframework.data.domain.PageRequest.of(0, limit);
        org.springframework.data.domain.Page<com.ragohaltte.backend.trade.entity.Trade> trades = 
            tradeRepository.findByUserOrderByCreatedAtDesc(user, pageable);

        return trades.stream()
                .map(com.ragohaltte.backend.trade.dto.TradeHistoryResponse::from)
                .collect(java.util.stream.Collectors.toList());
    }
}
